import uuid
from typing import Optional, List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.repository import BaseRepository
from app.modules.loan_products.model import LoanProduct, LenderProduct, EligibilityRule

class LoanProductRepository(BaseRepository[LoanProduct]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=LoanProduct, session=session)

    async def get_by_code(self, code: str) -> Optional[LoanProduct]:
        stmt = select(LoanProduct).where(LoanProduct.code == code)
        result = await self.session.execute(stmt)
        return result.scalars().first()

class LenderProductRepository(BaseRepository[LenderProduct]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=LenderProduct, session=session)

    async def get_by_lender_and_product(self, lender_id: uuid.UUID, loan_product_id: uuid.UUID) -> Optional[LenderProduct]:
        stmt = select(LenderProduct).where(
            LenderProduct.lender_id == lender_id,
            LenderProduct.loan_product_id == loan_product_id
        )
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def get_by_lender(self, lender_id: uuid.UUID) -> List[LenderProduct]:
        stmt = select(LenderProduct).where(LenderProduct.lender_id == lender_id)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

class EligibilityRuleRepository(BaseRepository[EligibilityRule]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=EligibilityRule, session=session)

    async def get_by_code(self, code: str) -> Optional[EligibilityRule]:
        stmt = select(EligibilityRule).where(EligibilityRule.code == code)
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def get_by_product(self, loan_product_id: uuid.UUID) -> List[EligibilityRule]:
        stmt = select(EligibilityRule).where(EligibilityRule.loan_product_id == loan_product_id)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())
