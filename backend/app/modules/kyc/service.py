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
                
            # Create attempt
            attempt = KycVerificationAttempt(
                id=uuid.uuid4(),
                kyc_record_id=record.id,
                provider_id=provider.id,
                reference_id=f"mock_{uuid.uuid4()}",
                status="VERIFIED",
                raw_request={"mock": True},
                raw_response={"status": "VERIFIED"},
            )
            uow.session.add(attempt)
            
            # Update record to VERIFIED (Mock behavior)
            record.status = "VERIFIED"
            record.verified_at = datetime.now(timezone.utc)
            
            # Add history
            history = KycVerificationHistory(
                id=uuid.uuid4(),
                kyc_record_id=record.id,
                previous_status=previous_status,
                new_status="VERIFIED",
                changed_by=user_id,
                reason="Mock Auto-Verification"
            )
            uow.session.add(history)
            
            await uow.commit()
            await uow.session.refresh(record)
            await uow.session.refresh(record, ["attempts"])
            return KycRecordResponse.model_validate(record)
