import uuid
from typing import List, Dict, Any
from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.db.unit_of_work import UnitOfWork
from app.modules.auth.model import User
from app.modules.users.model import UserProfile
from app.modules.kyc.model import KycRecord, KycVerificationHistory
from app.modules.admin.schemas import (
    KycApplicationSummaryResponse,
    KycApplicationDetailResponse,
    KycDocumentDecisionRequest,
    KycApplicationDecisionRequest
)

class AdminKycService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def list_pending_applications(self) -> List[KycApplicationSummaryResponse]:
        async with self.uow as uow:
            stmt = select(UserProfile).join(User).where(UserProfile.kyc_status == "UNDER_REVIEW").options(selectinload(UserProfile.user))
            result = await uow.session.execute(stmt)
            profiles = result.scalars().all()

            response = []
            for profile in profiles:
                response.append(KycApplicationSummaryResponse(
                    user_id=profile.user_id,
                    email=profile.user.email,
                    first_name=profile.first_name,
                    last_name=profile.last_name,
                    kyc_status=profile.kyc_status,
                    submitted_at=profile.updated_at # Approximate
                ))
            return response

    async def get_application_details(self, user_id: uuid.UUID) -> KycApplicationDetailResponse:
        async with self.uow as uow:
            # Get Profile
            stmt = select(UserProfile).join(User).where(UserProfile.user_id == user_id).options(selectinload(UserProfile.user))
            result = await uow.session.execute(stmt)
            profile = result.scalars().first()
            if not profile:
                raise Exception("Profile not found")

            # Get Documents
            stmt_docs = select(KycRecord).where(KycRecord.user_id == user_id)
            result_docs = await uow.session.execute(stmt_docs)
            records = result_docs.scalars().all()

            return KycApplicationDetailResponse(
                user_id=profile.user_id,
                email=profile.user.email,
                first_name=profile.first_name,
                last_name=profile.last_name,
                dob=profile.dob,
                gender=profile.gender,
                kyc_status=profile.kyc_status,
                documents=records
            )

    async def decide_document(self, user_id: uuid.UUID, document_id: uuid.UUID, admin_id: uuid.UUID, request: KycDocumentDecisionRequest):
        async with self.uow as uow:
            stmt = select(KycRecord).where(KycRecord.id == document_id, KycRecord.user_id == user_id)
            result = await uow.session.execute(stmt)
            record = result.scalars().first()
            if not record:
                raise Exception("Document not found")

            previous_status = record.status
            new_status = request.decision
            record.status = new_status
            if new_status == "VERIFIED":
                record.verified_at = datetime.now(timezone.utc)

            # Audit History
            history = KycVerificationHistory(
                id=uuid.uuid4(),
                entity_type="DOCUMENT",
                kyc_record_id=record.id,
                previous_status=previous_status,
                new_status=new_status,
                changed_by=admin_id,
                reason=request.reason or f"Admin decision: {new_status}"
            )
            uow.session.add(history)
            await uow.commit()
            return {"success": True, "status": record.status}

    async def decide_application(self, user_id: uuid.UUID, admin_id: uuid.UUID, request: KycApplicationDecisionRequest):
        from app.core.exceptions import ValidationException
        from app.modules.credit.model import CreditAccount, CreditLimitHistory
        async with self.uow as uow:
            stmt = select(UserProfile).where(UserProfile.user_id == user_id)
            result = await uow.session.execute(stmt)
            profile = result.scalars().first()
            if not profile:
                raise Exception("Profile not found")

            if profile.kyc_status != "UNDER_REVIEW":
                raise ValidationException(f"Cannot decide application in status {profile.kyc_status}")

            new_status = request.decision

            if new_status == "APPROVED":
                if request.credit_limit is None or request.credit_limit <= 0:
                    raise ValidationException("A positive credit limit is required when approving an application.")

                # Independent Verification
                # 1. Personal details complete
                if not profile.first_name or not profile.last_name or not profile.dob:
                    raise ValidationException("Personal details are incomplete.")

                # 2. Check documents
                stmt_docs = select(KycRecord).where(KycRecord.user_id == user_id)
                result_docs = await uow.session.execute(stmt_docs)
                records = result_docs.scalars().all()

                # Basic rule: enforce all mandatory documents are present and verified.
                mandatory_docs = {"PAN", "AADHAAR", "ADDRESS_PROOF", "INCOME_PROOF"}
                uploaded_doc_types = set()

                if len(records) == 0:
                    raise ValidationException("No documents found for this application.")

                for doc in records:
                    uploaded_doc_types.add(doc.kyc_type)
                    if doc.status == "REJECTED":
                        raise ValidationException(f"Document {doc.kyc_type} is REJECTED. Cannot approve application.")
                    if doc.status != "VERIFIED":
                        raise ValidationException(f"Document {doc.kyc_type} is not VERIFIED (status: {doc.status}).")

                missing_docs = mandatory_docs - uploaded_doc_types
                if missing_docs:
                    raise ValidationException(f"Missing mandatory documents: {', '.join(missing_docs)}")

                # Create Credit Account atomically
                credit_account = CreditAccount(
                    user_id=user_id,
                    approved_limit=request.credit_limit,
                    approved_by=admin_id
                )
                uow.session.add(credit_account)
                await uow.session.flush() # flush to get the credit_account.id

                limit_history = CreditLimitHistory(
                    credit_account_id=credit_account.id,
                    new_limit=request.credit_limit,
                    changed_by=admin_id,
                    reason=request.reason or "Initial assignment upon KYC approval"
                )
                uow.session.add(limit_history)

            previous_status = profile.kyc_status
            profile.kyc_status = new_status
            
            # Application level decision audit trail
            history = KycVerificationHistory(
                id=uuid.uuid4(),
                entity_type="APPLICATION",
                kyc_record_id=None, # None indicates it's an application level decision
                previous_status=previous_status,
                new_status=new_status,
                changed_by=admin_id,
                reason=request.reason or f"Admin decision: {new_status}"
            )
            uow.session.add(history)
            
            # Send Notification
            from app.modules.notifications.service import NotificationService
            title = "KYC Approved" if new_status == "APPROVED" else "KYC Rejected"
            msg = "Your KYC has been approved and your credit account is active." if new_status == "APPROVED" else f"Your KYC was rejected. Reason: {request.reason}"
            NotificationService.create_notification(
                db=uow.session,
                user_id=user_id,
                type="KYC_DECISION",
                title=title,
                message=msg,
                metadata_data={"status": new_status, "reason": request.reason}
            )
            
            await uow.commit()
            return {"success": True, "status": profile.kyc_status}

    async def list_credit_accounts(self) -> List[Any]:
        from app.modules.credit.model import CreditAccount
        async with self.uow as uow:
            stmt = select(CreditAccount).options(selectinload(CreditAccount.user))
            result = await uow.session.execute(stmt)
            accounts = result.scalars().all()
            
            from app.modules.admin.schemas import CreditAccountSummaryResponse
            
            # Need to get profile for first/last name
            # For simplicity in this mock MVP, we'll fetch profiles
            stmt_profiles = select(UserProfile)
            res_profiles = await uow.session.execute(stmt_profiles)
            profiles = {p.user_id: p for p in res_profiles.scalars().all()}
            
            response = []
            for acc in accounts:
                profile = profiles.get(acc.user_id)
                response.append(CreditAccountSummaryResponse(
                    id=acc.id,
                    user_id=acc.user_id,
                    first_name=profile.first_name if profile else None,
                    last_name=profile.last_name if profile else None,
                    email=acc.user.email,
                    approved_limit=acc.approved_limit,
                    outstanding_exposure=acc.outstanding_exposure,
                    available_credit=acc.available_credit,
                    status=acc.status,
                    approved_at=acc.approved_at
                ))
            return response

    async def change_credit_limit(self, account_id: uuid.UUID, admin_id: uuid.UUID, new_limit: Decimal, reason: str):
        from app.modules.credit.model import CreditAccount, CreditLimitHistory
        async with self.uow as uow:
            stmt = select(CreditAccount).where(CreditAccount.id == account_id)
            result = await uow.session.execute(stmt)
            account = result.scalars().first()
            
            if not account:
                raise Exception("Credit account not found")
                
            previous_limit = account.approved_limit
            account.approved_limit = new_limit
            
            limit_history = CreditLimitHistory(
                credit_account_id=account.id,
                previous_limit=previous_limit,
                new_limit=new_limit,
                changed_by=admin_id,
                reason=reason
            )
            uow.session.add(limit_history)
            
            # Audit log
            from app.modules.audit.service import AuditService
            audit = AuditService(uow.session)
            await audit.log(
                action="CREDIT_LIMIT_CHANGED",
                entity_type="CreditAccount",
                entity_id=account.id,
                new_values={"new_limit": str(new_limit), "reason": reason}
            )
            
            # Notification
            from app.modules.notifications.service import NotificationService
            NotificationService.create_notification(
                db=uow.session,
                user_id=account.user_id,
                type="CREDIT_LIMIT_CHANGED",
                title="Credit Limit Updated",
                message=f"Your credit limit has been updated to ₹{new_limit}.",
                metadata_data={"new_limit": str(new_limit), "reason": reason}
            )
            
            await uow.commit()
            return {"success": True, "new_limit": new_limit}
