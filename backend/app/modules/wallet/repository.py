import uuid
from typing import Optional, List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.modules.wallet.model import Wallet, WalletTransaction

class WalletRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def get_by_user_id(self, user_id: uuid.UUID) -> Optional[Wallet]:
        stmt = select(Wallet).where(Wallet.user_id == user_id)
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def get_by_user_id_for_update(self, user_id: uuid.UUID) -> Optional[Wallet]:
        stmt = select(Wallet).where(Wallet.user_id == user_id).with_for_update()
        result = await self.session.execute(stmt)
        return result.scalars().first()

class WalletTransactionRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def get_by_id(self, tx_id: uuid.UUID) -> Optional[WalletTransaction]:
        stmt = select(WalletTransaction).where(WalletTransaction.id == tx_id)
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def get_by_idempotency_key(self, wallet_id: uuid.UUID, idempotency_key: str) -> Optional[WalletTransaction]:
        stmt = select(WalletTransaction).where(
            WalletTransaction.wallet_id == wallet_id,
            WalletTransaction.idempotency_key == idempotency_key
        )
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def get_by_wallet_id(self, wallet_id: uuid.UUID, limit: int = 50) -> List[WalletTransaction]:
        stmt = select(WalletTransaction).where(
            WalletTransaction.wallet_id == wallet_id
        ).order_by(WalletTransaction.created_at.desc()).limit(limit)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())
