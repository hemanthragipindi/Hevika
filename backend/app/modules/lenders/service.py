import uuid
from typing import List, Optional

from app.db.unit_of_work import UnitOfWork
from app.modules.lenders.model import Lender, LenderUser
from app.modules.lenders.schemas import LenderCreate, LenderUserCreate
from app.core.exceptions import NotFoundException, ValidationException

class LenderService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def get_all_lenders(self) -> List[Lender]:
        async with self.uow:
            from sqlalchemy import select
            stmt = select(Lender)
            result = await self.uow.session.execute(stmt)
            return list(result.scalars().all())

    async def get_public_lenders(self) -> List[Lender]:
        async with self.uow:
            from sqlalchemy import select
            stmt = select(Lender).where(Lender.status == "ACTIVE")
            result = await self.uow.session.execute(stmt)
            return list(result.scalars().all())

    async def get_lender(self, lender_id: uuid.UUID) -> Lender:
        async with self.uow:
            lender = await self.uow.lenders.get_by_id(lender_id)
            if not lender:
                raise NotFoundException("Lender not found")
            return lender

    async def create_lender(self, data: LenderCreate) -> Lender:
        async with self.uow:
            existing = await self.uow.lenders.get_by_code(data.code)
            if existing:
                raise ValidationException(f"Lender with code {data.code} already exists")

            lender = Lender(
                code=data.code,
                legal_name=data.legal_name,
                display_name=data.display_name,
                lender_type=data.lender_type,
                contact_email=data.contact_email,
                lender_metadata=data.lender_metadata,
                status="ACTIVE"
            )
            self.uow.lenders.add(lender)
            await self.uow.commit()
            return lender

    async def get_lender_users(self, lender_id: uuid.UUID) -> List[LenderUser]:
        async with self.uow:
            from sqlalchemy import select
            stmt = select(LenderUser).where(LenderUser.lender_id == lender_id)
            result = await self.uow.session.execute(stmt)
            return list(result.scalars().all())

    async def add_lender_user(self, lender_id: uuid.UUID, data: LenderUserCreate) -> LenderUser:
        if lender_id != data.lender_id:
            raise ValidationException("Lender ID mismatch")

        async with self.uow:
            # Check user exists
            user = await self.uow.users.get_by_id(data.user_id)
            if not user:
                raise NotFoundException("User not found")
                
            # Check lender exists
            lender = await self.uow.lenders.get_by_id(lender_id)
            if not lender:
                raise NotFoundException("Lender not found")

            # Check if association already exists
            existing = await self.uow.lender_users.get_by_user_and_lender(data.user_id, lender_id)
            if existing:
                raise ValidationException("User is already associated with this lender")

            lender_user = LenderUser(
                user_id=data.user_id,
                lender_id=lender_id,
                is_active=data.is_active
            )
            self.uow.lender_users.add(lender_user)
            await self.uow.commit()
            return lender_user
