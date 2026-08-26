from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import Depends

from app.db.session import AsyncSessionLocal
from app.db.unit_of_work import UnitOfWork

async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """Dependency to get a standard database session (no UoW)."""
    async with AsyncSessionLocal() as session:
        yield session

async def get_uow() -> AsyncGenerator[UnitOfWork, None]:
    """Dependency to get a Unit of Work for cross-repository transactions."""
    async with UnitOfWork() as uow:
        yield uow
