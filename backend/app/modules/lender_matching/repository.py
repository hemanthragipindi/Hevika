import uuid
from typing import List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.repository import BaseRepository
from app.modules.lender_matching.model import LenderMatch, LenderMatchStatusHistory, LoanOffer, LoanOfferStatusHistory

class LenderMatchRepository(BaseRepository[LenderMatch]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=LenderMatch, session=session)

    async def get_by_application_id(self, application_id: uuid.UUID) -> List[LenderMatch]:
        stmt = select(LenderMatch).where(LenderMatch.application_id == application_id)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

    async def get_by_lender_id(self, lender_id: uuid.UUID) -> List[LenderMatch]:
        stmt = select(LenderMatch).where(LenderMatch.lender_id == lender_id)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())


class LenderMatchStatusHistoryRepository(BaseRepository[LenderMatchStatusHistory]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=LenderMatchStatusHistory, session=session)


class LoanOfferRepository(BaseRepository[LoanOffer]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=LoanOffer, session=session)

    async def get_by_application_id(self, application_id: uuid.UUID) -> List[LoanOffer]:
        stmt = select(LoanOffer).where(LoanOffer.application_id == application_id)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())


class LoanOfferStatusHistoryRepository(BaseRepository[LoanOfferStatusHistory]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=LoanOfferStatusHistory, session=session)
