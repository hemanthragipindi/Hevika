import uuid
from typing import Optional, List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.repository import BaseRepository
from app.modules.users.model import UserProfile, UserAddress, UserEmployment, UserBankAccount

class UserProfileRepository(BaseRepository[UserProfile]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=UserProfile, session=session)

    async def get_by_user_id(self, user_id: uuid.UUID) -> Optional[UserProfile]:
        stmt = select(UserProfile).where(UserProfile.user_id == user_id)
        result = await self.session.execute(stmt)
        return result.scalars().first()

class UserAddressRepository(BaseRepository[UserAddress]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=UserAddress, session=session)

    async def get_by_user_id(self, user_id: uuid.UUID) -> List[UserAddress]:
        stmt = select(UserAddress).where(UserAddress.user_id == user_id)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

class UserEmploymentRepository(BaseRepository[UserEmployment]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=UserEmployment, session=session)

    async def get_by_user_id(self, user_id: uuid.UUID) -> List[UserEmployment]:
        stmt = select(UserEmployment).where(UserEmployment.user_id == user_id)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

class UserBankAccountRepository(BaseRepository[UserBankAccount]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=UserBankAccount, session=session)

    async def get_by_user_id(self, user_id: uuid.UUID) -> List[UserBankAccount]:
        stmt = select(UserBankAccount).where(UserBankAccount.user_id == user_id)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())
