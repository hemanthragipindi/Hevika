import uuid
from datetime import datetime, timezone
from sqlalchemy import select
from app.db.unit_of_work import UnitOfWork
from app.modules.kyc.schemas import KycVerificationRequest, KycRecordResponse
from app.modules.kyc.model import KycRecord, KycVerificationAttempt, KycVerificationHistory, KycVerificationProvider

class KycService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow
        
    async def get_user_kyc_records(self, user_id: uuid.UUID) -> list[KycRecordResponse]:
        async with self.uow as uow:
            stmt = select(KycRecord).where(KycRecord.user_id == user_id)
            result = await uow.session.execute(stmt)
            records = result.scalars().all()
            return [KycRecordResponse.model_validate(r) for r in records]
        
    async def submit_for_verification(self, user_id: uuid.UUID, request: KycVerificationRequest) -> KycRecordResponse:
        async with self.uow as uow:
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
                    status="PENDING",
                    document_id=request.document_id,
                    version=1
                )
                uow.session.add(record)
                await uow.session.flush()
                
            previous_status = record.status
            
            # Find or create a mock provider
            provider_stmt = select(KycVerificationProvider).where(KycVerificationProvider.code == "MOCK_PROVIDER")
            provider_res = await uow.session.execute(provider_stmt)
            provider = provider_res.scalars().first()
            if not provider:
                provider = KycVerificationProvider(
                    id=uuid.uuid4(),
                    code="MOCK_PROVIDER",
                    name="Mock KYC Provider",
                    is_active=True
                )
                uow.session.add(provider)
                await uow.session.flush()
                
            # Create attempt (we can leave this for history tracking, or skip it. Let's just create a basic submission attempt)
            attempt = KycVerificationAttempt(
                id=uuid.uuid4(),
                kyc_record_id=record.id,
                provider_id=provider.id,
                reference_id=f"submission_{uuid.uuid4()}",
                status="SUBMITTED",
                raw_request={"action": "submit_for_review"},
                raw_response={"status": "UNDER_REVIEW"},
            )
            uow.session.add(attempt)
            
            # Update record to UNDER_REVIEW
            record.status = "UNDER_REVIEW"
            # we do not set verified_at yet
            
            # Add history
            history = KycVerificationHistory(
                id=uuid.uuid4(),
                kyc_record_id=record.id,
                previous_status=previous_status,
                new_status="UNDER_REVIEW",
                changed_by=user_id,
                reason="Submitted for Review"
            )
            uow.session.add(history)
            
            await uow.commit()
            await uow.session.refresh(record)
            await uow.session.refresh(record, ["attempts"])
            return KycRecordResponse.model_validate(record)
