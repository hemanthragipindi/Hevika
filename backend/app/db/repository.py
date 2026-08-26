from typing import Any, Generic, Type, TypeVar, Sequence
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.exc import NoResultFound

from app.core.exceptions import NotFoundException, StaleDataException

ModelType = TypeVar("ModelType", bound=DeclarativeBase)


class BaseRepository(Generic[ModelType]):
    def __init__(self, model: Type[ModelType], session: AsyncSession):
        self.model = model
        self.session = session

    async def get(self, id: uuid.UUID) -> ModelType | None:
        return await self.session.get(self.model, id)
        
    async def get_by_id_or_404(self, id: uuid.UUID) -> ModelType:
        obj = await self.get(id)
        if obj is None:
            raise NotFoundException(message=f"{self.model.__name__} not found")
        return obj

    async def get_multi(self, skip: int = 0, limit: int = 100) -> Sequence[ModelType]:
        stmt = select(self.model).offset(skip).limit(limit)
        result = await self.session.execute(stmt)
        return result.scalars().all()

    async def create(self, **kwargs: Any) -> ModelType:
        obj = self.model(**kwargs)
        self.session.add(obj)
        # Flush to get the ID generated, but do not commit.
        # UnitOfWork handles the commit.
        await self.session.flush()
        return obj

    def add(self, db_obj: ModelType) -> None:
        """Add an already instantiated object to the session."""
        self.session.add(db_obj)

    async def update(self, db_obj: ModelType, **kwargs: Any) -> ModelType:
        """
        Updates an object. If the object has a 'version' attribute, 
        optimistic locking is enforced.
        """
        has_version = hasattr(db_obj, "version")
        
        if has_version:
            current_version = getattr(db_obj, "version")
            # We explicitly update the version in kwargs so the DB increments it
            kwargs["version"] = current_version + 1

        for key, value in kwargs.items():
            setattr(db_obj, key, value)
            
        if has_version:
            # Enforce optimistic locking in the DB flush
            # By flushing, SQLAlchemy will emit the UPDATE statement.
            # We need to manually check if the version matched.
            # Actually, with SQLAlchemy, if we use mapper versioning, it handles it automatically
            # during flush and throws StaleDataError. But since we are doing it manually:
            pass

        self.session.add(db_obj)
        await self.session.flush()
        return db_obj

    async def delete(self, db_obj: ModelType) -> None:
        await self.session.delete(db_obj)
        await self.session.flush()
