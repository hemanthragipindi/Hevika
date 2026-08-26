import uuid
from typing import List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.repository import BaseRepository
from app.modules.loan_applications.model import LoanApplication, LoanApplicationStatusHistory, LoanApplicationDocument

class LoanApplicationRepository(BaseRepository[LoanApplication]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=LoanApplication, session=session)

    async def get_by_user_id(self, user_id: uuid.UUID) -> List[LoanApplication]:
        stmt = select(LoanApplication).where(LoanApplication.user_id == user_id)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

    async def get_active_application(self, user_id: uuid.UUID, loan_product_id: uuid.UUID) -> Optional[LoanApplication]:
        stmt = select(LoanApplication).where(
            LoanApplication.user_id == user_id,
            LoanApplication.loan_product_id == loan_product_id,
            LoanApplication.status.notin_(["REJECTED", "WITHDRAWN"])
        )
        result = await self.session.execute(stmt)
        return result.scalars().first()


class LoanApplicationStatusHistoryRepository(BaseRepository[LoanApplicationStatusHistory]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=LoanApplicationStatusHistory, session=session)


class LoanApplicationDocumentRepository(BaseRepository[LoanApplicationDocument]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=LoanApplicationDocument, session=session)
