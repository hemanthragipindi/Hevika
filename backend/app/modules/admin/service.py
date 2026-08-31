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
                # Independent Verification
                # 1. Personal details complete
                if not profile.first_name or not profile.last_name or not profile.dob or not profile.address_text:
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
            
            await uow.commit()
            return {"success": True, "status": profile.kyc_status}
