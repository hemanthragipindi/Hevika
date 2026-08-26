import uuid
from typing import Optional, List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.repository import BaseRepository
from app.modules.lenders.model import Lender, LenderUser

class LenderRepository(BaseRepository[Lender]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=Lender, session=session)
        
    async def get_by_code(self, code: str) -> Optional[Lender]:
        stmt = select(Lender).where(Lender.code == code)
        result = await self.session.execute(stmt)
        return result.scalars().first()

class LenderUserRepository(BaseRepository[LenderUser]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=LenderUser, session=session)

    async def get_by_user_and_lender(self, user_id: uuid.UUID, lender_id: uuid.UUID) -> Optional[LenderUser]:
        stmt = select(LenderUser).where(
            LenderUser.user_id == user_id,
            LenderUser.lender_id == lender_id
        )
        result = await self.session.execute(stmt)
        return result.scalars().first()
