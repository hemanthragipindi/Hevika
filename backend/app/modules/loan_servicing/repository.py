import uuid
from typing import List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.repository import BaseRepository
from app.modules.loan_servicing.model import LoanAccount, LoanAccountStatusHistory, RepaymentSchedule, Repayment

class LoanAccountRepository(BaseRepository[LoanAccount]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=LoanAccount, session=session)

    async def get_by_offer_id(self, offer_id: uuid.UUID) -> Optional[LoanAccount]:
        stmt = select(LoanAccount).where(LoanAccount.offer_id == offer_id)
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def get_by_user_id(self, user_id: uuid.UUID) -> List[LoanAccount]:
        stmt = select(LoanAccount).where(LoanAccount.user_id == user_id)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

    async def get_by_account_number(self, account_number: str) -> Optional[LoanAccount]:
        stmt = select(LoanAccount).where(LoanAccount.account_number == account_number)
        result = await self.session.execute(stmt)
        return result.scalars().first()


class LoanAccountStatusHistoryRepository(BaseRepository[LoanAccountStatusHistory]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=LoanAccountStatusHistory, session=session)


class RepaymentScheduleRepository(BaseRepository[RepaymentSchedule]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=RepaymentSchedule, session=session)

    async def get_by_loan_account_id(self, loan_account_id: uuid.UUID) -> List[RepaymentSchedule]:
        stmt = select(RepaymentSchedule).where(RepaymentSchedule.loan_account_id == loan_account_id).order_by(RepaymentSchedule.installment_number)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())


class RepaymentRepository(BaseRepository[Repayment]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=Repayment, session=session)

    async def get_by_transaction_reference(self, reference: str) -> Optional[Repayment]:
        stmt = select(Repayment).where(Repayment.transaction_reference == reference)
        result = await self.session.execute(stmt)
        return result.scalars().first()
