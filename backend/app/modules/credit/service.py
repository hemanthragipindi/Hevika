import uuid
from sqlalchemy import select
from typing import Optional
from decimal import Decimal

from app.db.unit_of_work import UnitOfWork
from app.modules.credit.model import CreditAccount

class CreditService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def get_credit_account(self, user_id: uuid.UUID) -> Optional[CreditAccount]:
        """Fetch the active credit account for a user."""
        async with self.uow as uow:
            stmt = select(CreditAccount).where(
                CreditAccount.user_id == user_id,
                CreditAccount.status == "ACTIVE"
            )
            result = await uow.session.execute(stmt)
            return result.scalars().first()
            
    async def get_credit_account_for_update(self, user_id: uuid.UUID, uow: UnitOfWork) -> Optional[CreditAccount]:
        """Fetch the credit account inside an existing transaction, locked for update."""
        stmt = select(CreditAccount).where(
            CreditAccount.user_id == user_id,
            CreditAccount.status == "ACTIVE"
        ).with_for_update()
        result = await uow.session.execute(stmt)
        return result.scalars().first()
