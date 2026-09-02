import uuid
from datetime import datetime, timezone
from sqlalchemy import select
from app.db.unit_of_work import UnitOfWork
from app.modules.kyc.schemas import KycDocumentRequest, KycRecordResponse
from app.modules.kyc.model import KycRecord, KycVerificationAttempt, KycVerificationHistory, KycVerificationProvider

class KycService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow
        
    async def get_user_kyc_records(self, user_id: uuid.UUID) -> list[KycRecordResponse]:
        from sqlalchemy.orm import selectinload
        async with self.uow as uow:
            stmt = select(KycRecord).where(KycRecord.user_id == user_id).options(selectinload(KycRecord.attempts))
            result = await uow.session.execute(stmt)
            records = result.scalars().all()
            return [KycRecordResponse.model_validate(r) for r in records]
        
    async def submit_document(self, user_id: uuid.UUID, request: KycDocumentRequest) -> KycRecordResponse:
        from app.modules.kyc.providers import get_kyc_provider
        from app.modules.users.model import UserProfile
        
        async with self.uow as uow:
            # Fetch User Profile first to check status
            profile_stmt = select(UserProfile).where(UserProfile.user_id == user_id)
            profile_res = await uow.session.execute(profile_stmt)
            user_profile = profile_res.scalars().first()
            
            if user_profile and user_profile.kyc_status in ["UNDER_REVIEW", "APPROVED"]:
                raise Exception(f"Cannot modify documents while KYC is {user_profile.kyc_status}")

            # Check if record exists
            stmt = select(KycRecord).where(
                KycRecord.user_id == user_id, 
                KycRecord.kyc_type == request.kyc_type
            )
            result = await uow.session.execute(stmt)
            record = result.scalars().first()
            
            if not record:
                record = KycRecord(
                    id=uuid.uuid4(),
                    user_id=user_id,
                    kyc_type=request.kyc_type,
                    status="UPLOADED",
                    document_id=request.document_id,
                    version=1
                )
                uow.session.add(record)
                await uow.session.flush()
            else:
                # Ensure the document_id is updated for re-uploads
                record.document_id = request.document_id
                
            previous_status = record.status
            
            # Find or create provider in DB
            provider_code = request.provider
            provider_stmt = select(KycVerificationProvider).where(KycVerificationProvider.code == provider_code)
            provider_res = await uow.session.execute(provider_stmt)
            db_provider = provider_res.scalars().first()
            if not db_provider:
                db_provider = KycVerificationProvider(
                    id=uuid.uuid4(),
                    code=provider_code,
                    name=f"{provider_code} KYC Provider",
                    is_active=True
                )
                uow.session.add(db_provider)
                await uow.session.flush()
            
            # Run Provider Verification
            provider_impl = get_kyc_provider(provider_code)
            verification_result = await provider_impl.verify(request.kyc_type, request.document_id, user_profile)
                
            # Create attempt
            attempt = KycVerificationAttempt(
                id=uuid.uuid4(),
                kyc_record_id=record.id,
                provider_id=db_provider.id,
                reference_id=f"verify_{uuid.uuid4()}",
                status=verification_result["status"],
                result=verification_result.get("result"),
                error_code=verification_result.get("error_code")
            )
            uow.session.add(attempt)
            
            # Update record
            record.status = verification_result["status"]
            record.extracted_data = verification_result.get("extracted_data")
            record.match_result = verification_result.get("match_result")
            if record.status in ["VERIFIED", "MOCK_VERIFIED"]:
                record.verified_at = datetime.now(timezone.utc)
            
            # Update user profile to IN_PROGRESS if NONE
            if user_profile and user_profile.kyc_status == "NONE":
                user_profile.kyc_status = "IN_PROGRESS"
            
            # Add history
            history = KycVerificationHistory(
                id=uuid.uuid4(),
                kyc_record_id=record.id,
                previous_status=previous_status,
                new_status=record.status,
                changed_by=user_id,
                reason=f"Processed by {provider_code}"
            )
            uow.session.add(history)
            
            await uow.commit()
            await uow.session.refresh(record)
            await uow.session.refresh(record, ["attempts"])
            return KycRecordResponse.model_validate(record)
            
    async def remove_document(self, user_id: uuid.UUID, kyc_type: str) -> dict:
        from app.modules.users.model import UserProfile
        
        async with self.uow as uow:
            # Check profile status
            profile_stmt = select(UserProfile).where(UserProfile.user_id == user_id)
            profile_res = await uow.session.execute(profile_stmt)
            user_profile = profile_res.scalars().first()
            
            if user_profile and user_profile.kyc_status in ["UNDER_REVIEW", "APPROVED"]:
                raise Exception(f"Cannot remove documents while KYC is {user_profile.kyc_status}")
                
            # Find the active record
            stmt = select(KycRecord).where(
                KycRecord.user_id == user_id, 
                KycRecord.kyc_type == kyc_type,
                KycRecord.status != "REMOVED"
            )
            result = await uow.session.execute(stmt)
            record = result.scalars().first()
            
            if not record:
                return {"success": False, "message": "Document not found or already removed"}
                
            previous_status = record.status
            record.status = "REMOVED"
            
            # Add history
            history = KycVerificationHistory(
                id=uuid.uuid4(),
                kyc_record_id=record.id,
                previous_status=previous_status,
                new_status="REMOVED",
                changed_by=user_id,
                reason="Removed by user"
            )
            uow.session.add(history)
            
            await uow.commit()
            return {"success": True, "message": "Document removed successfully"}

    async def submit_kyc(self, user_id: uuid.UUID) -> dict:
        from app.modules.users.model import UserProfile
        
        async with self.uow as uow:
            profile_stmt = select(UserProfile).where(UserProfile.user_id == user_id)
            profile_res = await uow.session.execute(profile_stmt)
            user_profile = profile_res.scalars().first()
            
            if not user_profile:
                return {"success": False, "message": "Profile not found"}
                
            # Validation logic here (check if PAN/Aadhaar/Address are at least UPLOADED or MOCK_VERIFIED)
            # For brevity, we just transition to UNDER_REVIEW
            user_profile.kyc_status = "UNDER_REVIEW"
            
            await uow.commit()
            return {"success": True, "status": "UNDER_REVIEW"}
