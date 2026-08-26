import uuid
from typing import Optional, List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.repository import BaseRepository
from app.modules.kyc.model import KycVerificationProvider, KycRecord, KycVerificationAttempt, KycVerificationHistory

class KycVerificationProviderRepository(BaseRepository[KycVerificationProvider]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=KycVerificationProvider, session=session)
        
    async def get_by_code(self, code: str) -> Optional[KycVerificationProvider]:
        stmt = select(KycVerificationProvider).where(KycVerificationProvider.code == code)
        result = await self.session.execute(stmt)
        return result.scalars().first()

class KycRecordRepository(BaseRepository[KycRecord]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=KycRecord, session=session)
        
    async def get_by_user_and_type(self, user_id: uuid.UUID, kyc_type: str) -> Optional[KycRecord]:
        stmt = select(KycRecord).where(
            KycRecord.user_id == user_id,
            KycRecord.kyc_type == kyc_type
        )
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def get_by_user_id(self, user_id: uuid.UUID) -> List[KycRecord]:
        stmt = select(KycRecord).where(KycRecord.user_id == user_id)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

class KycVerificationAttemptRepository(BaseRepository[KycVerificationAttempt]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=KycVerificationAttempt, session=session)

class KycVerificationHistoryRepository(BaseRepository[KycVerificationHistory]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=KycVerificationHistory, session=session)
