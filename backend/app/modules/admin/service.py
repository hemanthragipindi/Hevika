import uuid
from typing import List, Dict, Any
from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.modules.admin.model import AdminAuditLog
from app.core.middleware import request_id_var

def create_audit_record(admin_id, action, resource_type, resource_id, reason=None, metadata=None):
    return AdminAuditLog(
        admin_user_id=admin_id,
        action=action,
        resource_type=resource_type,
        resource_id=str(resource_id),
        request_id=request_id_var.get(None),
        reason=reason,
        metadata_=metadata
    )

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

    async def list_all_users(self) -> List[Any]:
        from app.modules.credit.model import CreditAccount
        from app.modules.admin.schemas import AdminUserSummaryResponse
        from sqlalchemy import exists
        async with self.uow as uow:
            has_credit_subquery = exists().where(CreditAccount.user_id == UserProfile.user_id).correlate(UserProfile)
            stmt = (
                select(UserProfile, has_credit_subquery.label("has_credit"))
                .join(User)
                .options(selectinload(UserProfile.user))
                .order_by(User.created_at.desc())
            )
            result = await uow.session.execute(stmt)
            rows = result.all()
            
            response = []
            for profile, has_credit in rows:
                response.append(AdminUserSummaryResponse(
                    user_id=profile.user_id,
                    email=profile.user.email,
                    first_name=profile.first_name,
                    last_name=profile.last_name,
                    kyc_status=profile.kyc_status,
                    has_credit=has_credit,
                    created_at=profile.user.created_at
                ))
            
            return response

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

            # 2. Get documents
            stmt_docs = select(KycRecord).where(
                KycRecord.user_id == user_id,
                KycRecord.status != "REMOVED"
            )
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
                if not request.term_ids:
                    raise ValidationException("At least one credit term must be assigned when approving an application.")

                # Independent Verification
                # 1. Personal details complete
                if not profile.first_name or not profile.last_name or not profile.dob:
                    raise ValidationException("Personal details are incomplete.")

                # 2. Check documents
                stmt_docs = select(KycRecord).where(
                    KycRecord.user_id == user_id,
                    KycRecord.status != "REMOVED"
                )
                result_docs = await uow.session.execute(stmt_docs)
                records = result_docs.scalars().all()

                # Basic rule: enforce all mandatory documents are present and verified.
                mandatory_docs = {"PAN", "AADHAAR", "SELFIE"}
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

                # Assign Credit Terms
                from app.modules.credit.model import CreditAccountTerm
                for term_id in request.term_ids:
                    acc_term = CreditAccountTerm(
                        credit_account_id=credit_account.id,
                        term_id=term_id
                    )
                    uow.session.add(acc_term)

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
            
            # Add Admin Audit Record
            uow.session.add(create_audit_record(
                admin_id=admin_id,
                action=f"KYC_{new_status}",
                resource_type="UserProfile",
                resource_id=user_id,
                reason=request.reason,
                metadata={"new_status": new_status, "credit_limit": str(request.credit_limit) if request.credit_limit else None}
            ))
            
            await uow.commit()
            return {"success": True, "status": profile.kyc_status}

    async def list_credit_accounts(self) -> List[Any]:
        from app.modules.credit.model import CreditAccount
        async with self.uow as uow:
            stmt = (
                select(CreditAccount, UserProfile)
                .outerjoin(UserProfile, CreditAccount.user_id == UserProfile.user_id)
                .options(selectinload(CreditAccount.user))
            )
            result = await uow.session.execute(stmt)
            rows = result.all()
            
            from app.modules.admin.schemas import CreditAccountSummaryResponse
            
            response = []
            for acc, profile in rows:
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
            uow.session.add(create_audit_record(
                admin_id=admin_id,
                action="CREDIT_LIMIT_CHANGED",
                resource_type="CreditAccount",
                resource_id=account.id,
                reason=reason,
                metadata={"new_limit": str(new_limit), "previous_limit": str(previous_limit)}
            ))
            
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

    async def list_all_transactions(self) -> List[Any]:
        from app.modules.credit.model import CreditWithdrawal, CreditLedgerEntry
        from app.modules.admin.schemas import AdminTransactionResponse
        
        async with self.uow as uow:
            # 1. Fetch withdrawals
            stmt_w = select(CreditWithdrawal).options(selectinload(CreditWithdrawal.account))
            res_w = await uow.session.execute(stmt_w)
            withdrawals = res_w.scalars().all()
            
            # 2. Fetch ledger entries
            stmt_l = select(CreditLedgerEntry).options(selectinload(CreditLedgerEntry.account))
            res_l = await uow.session.execute(stmt_l)
            ledger = res_l.scalars().all()
            
            # 3. Fetch only relevant profiles for name lookup
            user_ids = {w.account.user_id for w in withdrawals} | {l.account.user_id for l in ledger}
            profiles = {}
            if user_ids:
                stmt_profiles = select(UserProfile).where(UserProfile.user_id.in_(user_ids))
                res_profiles = await uow.session.execute(stmt_profiles)
                profiles = {p.user_id: p for p in res_profiles.scalars().all()}
            
            response = []
            
            for w in withdrawals:
                profile = profiles.get(w.account.user_id)
                name = f"{profile.first_name or ''} {profile.last_name or ''}".strip() if profile else "Unknown"
                response.append(AdminTransactionResponse(
                    id=w.id,
                    user_id=w.account.user_id,
                    user_name=name,
                    type="WITHDRAWAL",
                    amount=float(w.amount),
                    status=w.status,
                    created_at=w.created_at,
                    reference=w.reference_id
                ))
                
            for l in ledger:
                # To avoid duplicating withdrawals, we only show REPAYMENT here, 
                # or we can show DISBURSEMENT as well if we want.
                # Let's show only REPAYMENTS for ledger to keep the view clean (withdrawals represent the debits).
                if l.transaction_type == "REPAYMENT":
                    profile = profiles.get(l.account.user_id)
                    name = f"{profile.first_name or ''} {profile.last_name or ''}".strip() if profile else "Unknown"
                    response.append(AdminTransactionResponse(
                        id=l.id,
                        user_id=l.account.user_id,
                        user_name=name,
                        type="REPAYMENT",
                        amount=float(l.amount),
                        status="COMPLETED",
                        created_at=l.created_at,
                        reference=l.reference_id
                    ))
                    
            response.sort(key=lambda x: x.created_at, reverse=True)
            return response

    async def list_amount_options(self) -> List[Any]:
        from app.modules.credit.model import WithdrawalAmountOption
        async with self.uow as uow:
            stmt = select(WithdrawalAmountOption).order_by(WithdrawalAmountOption.amount)
            res = await uow.session.execute(stmt)
            return list(res.scalars().all())

    async def create_amount_option(self, admin_id: uuid.UUID, amount: Decimal) -> Any:
        from app.modules.credit.model import WithdrawalAmountOption
        async with self.uow as uow:
            opt = WithdrawalAmountOption(amount=amount)
            uow.session.add(opt)
            
            uow.session.add(create_audit_record(
                admin_id=admin_id,
                action="CREATE_AMOUNT_OPTION",
                resource_type="WithdrawalAmountOption",
                resource_id="new",
                metadata={"amount": str(amount)}
            ))
            
            await uow.commit()
            await uow.session.refresh(opt)
            return opt

    async def toggle_amount_option(self, admin_id: uuid.UUID, opt_id: uuid.UUID) -> Any:
        from app.modules.credit.model import WithdrawalAmountOption
        async with self.uow as uow:
            stmt = select(WithdrawalAmountOption).where(WithdrawalAmountOption.id == opt_id)
            res = await uow.session.execute(stmt)
            opt = res.scalars().first()
            if opt:
                opt.status = "INACTIVE" if opt.status == "ACTIVE" else "ACTIVE"
                uow.session.add(create_audit_record(
                    admin_id=admin_id,
                    action="TOGGLE_AMOUNT_OPTION",
                    resource_type="WithdrawalAmountOption",
                    resource_id=str(opt_id),
                    metadata={"new_status": opt.status}
                ))
                await uow.commit()
                await uow.session.refresh(opt)
            return opt

    async def list_credit_terms(self) -> List[Any]:
        from app.modules.credit.model import CreditTerm
        async with self.uow as uow:
            stmt = select(CreditTerm).order_by(CreditTerm.tenure_months, CreditTerm.interest_rate)
            res = await uow.session.execute(stmt)
            return list(res.scalars().all())

    async def create_credit_term(self, admin_id: uuid.UUID, tenure_months: int, interest_rate: Decimal) -> Any:
        from app.modules.credit.model import CreditTerm
        async with self.uow as uow:
            term = CreditTerm(tenure_months=tenure_months, interest_rate=interest_rate)
            uow.session.add(term)
            uow.session.add(create_audit_record(
                admin_id=admin_id,
                action="CREATE_CREDIT_TERM",
                resource_type="CreditTerm",
                resource_id="new",
                metadata={"tenure_months": tenure_months, "interest_rate": str(interest_rate)}
            ))
            await uow.commit()
            await uow.session.refresh(term)
            return term

    async def toggle_credit_term(self, admin_id: uuid.UUID, term_id: uuid.UUID) -> Any:
        from app.modules.credit.model import CreditTerm
        async with self.uow as uow:
            stmt = select(CreditTerm).where(CreditTerm.id == term_id)
            res = await uow.session.execute(stmt)
            term = res.scalars().first()
            if term:
                term.status = "INACTIVE" if term.status == "ACTIVE" else "ACTIVE"
                uow.session.add(create_audit_record(
                    admin_id=admin_id,
                    action="TOGGLE_CREDIT_TERM",
                    resource_type="CreditTerm",
                    resource_id=str(term_id),
                    metadata={"new_status": term.status}
                ))
                await uow.commit()
                await uow.session.refresh(term)
            return term

class AdminSettingsService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def get_payment_settings(self) -> Any:
        from app.modules.admin.model import PlatformPaymentSettings
        async with self.uow as uow:
            stmt = select(PlatformPaymentSettings).limit(1)
            res = await uow.session.execute(stmt)
            return res.scalars().first()

    async def update_payment_settings(self, admin_id: uuid.UUID, bank_details: str | None, upi_id: str | None, document_id: str | None, platform_commission_rate: Decimal | None) -> Any:
        from app.modules.admin.model import PlatformPaymentSettings
        from sqlalchemy import text
        async with self.uow as uow:
            stmt = select(PlatformPaymentSettings).limit(1)
            res = await uow.session.execute(stmt)
            settings = res.scalars().first()
            
            if not settings:
                settings = PlatformPaymentSettings(
                    bank_details=bank_details,
                    upi_id=upi_id,
                    upi_qr_document_id=document_id,
                    platform_commission_rate=platform_commission_rate if platform_commission_rate is not None else Decimal("2.00")
                )
                uow.session.add(settings)
            else:
                settings.bank_details = bank_details
                settings.upi_id = upi_id
                if platform_commission_rate is not None:
                    settings.platform_commission_rate = platform_commission_rate
                if document_id is not None:
                    settings.upi_qr_document_id = document_id
                settings.updated_at = text("now()")
            
            uow.session.add(create_audit_record(
                admin_id=admin_id,
                action="UPDATE_PAYMENT_SETTINGS",
                resource_type="PlatformPaymentSettings",
                resource_id="singleton",
                metadata={"bank_details": bank_details, "upi_id": upi_id, "document_updated": bool(document_id), "platform_commission_rate": str(platform_commission_rate) if platform_commission_rate else None}
            ))
            
            await uow.commit()
            await uow.session.refresh(settings)
            return settings
