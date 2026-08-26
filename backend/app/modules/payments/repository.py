import uuid
from typing import Optional, List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.modules.payments.model import PaymentIntent, PaymentAttempt

class PaymentIntentRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def get_by_id(self, intent_id: uuid.UUID) -> Optional[PaymentIntent]:
        from sqlalchemy.orm import selectinload
        stmt = select(PaymentIntent).options(selectinload(PaymentIntent.attempts)).where(PaymentIntent.id == intent_id)
        result = await self.session.execute(stmt)
        return result.scalars().first()

class PaymentAttemptRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def get_by_id(self, attempt_id: uuid.UUID) -> Optional[PaymentAttempt]:
        stmt = select(PaymentAttempt).where(PaymentAttempt.id == attempt_id)
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def get_by_idempotency_key(self, idempotency_key: str) -> Optional[PaymentAttempt]:
        stmt = select(PaymentAttempt).where(PaymentAttempt.idempotency_key == idempotency_key)
        result = await self.session.execute(stmt)
        return result.scalars().first()
