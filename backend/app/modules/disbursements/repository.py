import uuid
from typing import List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.repository import BaseRepository
from app.modules.disbursements.model import Disbursement

class DisbursementRepository(BaseRepository[Disbursement]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=Disbursement, session=session)

    async def get_by_offer_id(self, offer_id: uuid.UUID) -> Optional[Disbursement]:
        stmt = select(Disbursement).where(Disbursement.offer_id == offer_id)
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def get_by_transaction_reference(self, reference: str) -> Optional[Disbursement]:
        stmt = select(Disbursement).where(Disbursement.transaction_reference == reference)
        result = await self.session.execute(stmt)
        return result.scalars().first()
