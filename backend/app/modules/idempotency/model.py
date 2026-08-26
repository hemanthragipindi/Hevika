from datetime import datetime
from typing import TYPE_CHECKING
import uuid

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, UUIDModel, TimestampMixin, VersionMixin

if TYPE_CHECKING:
    from app.modules.auth.model import User

class IdempotencyKey(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "idempotency_keys"
    __table_args__ = (
        Index("ix_idempotency_key_expires_at", "expires_at"),
    )

    key: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    
    request_path: Mapped[str] = mapped_column(String, nullable=False)
    request_params: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    request_hash: Mapped[str] = mapped_column(String, nullable=False)
    
    response_body: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    response_status: Mapped[int | None] = mapped_column(Integer, nullable=True)
    
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    # Relationships
    user: Mapped["User"] = relationship("User")
