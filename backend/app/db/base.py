import uuid
import uuid6
from datetime import datetime
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, declared_attr
from sqlalchemy import DateTime, Integer
from sqlalchemy.sql import func
from sqlalchemy.dialects.postgresql import UUID

def generate_uuid7() -> uuid.UUID:
    """Generate a UUIDv7 for time-ordered clustering."""
    return uuid6.uuid7()

class Base(DeclarativeBase):
    """
    Base class for all SQLAlchemy declarative models.
    """
    pass

class UUIDModel:
    """
    Mixin for adding a UUIDv7 primary key to models.
    """
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=generate_uuid7
    )

class TimestampMixin:
    """
    Mixin for created_at and updated_at columns.
    """
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

class VersionMixin:
    """
    Mixin for optimistic concurrency control version column.
    """
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    @declared_attr
    def __mapper_args__(cls):
        return {"version_id_col": cls.version}
