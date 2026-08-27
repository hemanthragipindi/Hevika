from typing import TYPE_CHECKING
import uuid

from sqlalchemy import (
    Boolean,
    ForeignKey,
    Index,
    String,
    DateTime,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime, timezone

from app.db.base import Base, UUIDModel, TimestampMixin

if TYPE_CHECKING:
    from app.modules.users.model import User


class PushToken(Base, UUIDModel, TimestampMixin):
    __tablename__ = "push_tokens"
    __table_args__ = (
        Index("ix_push_token_token", "token", unique=True),
        Index("ix_push_token_user_active", "user_id", "is_active"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    token: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    platform: Mapped[str] = mapped_column(String, nullable=False) # e.g., 'WEB', 'ANDROID', 'IOS'
    device_name: Mapped[str | None] = mapped_column(String, nullable=True)
    device_id: Mapped[str | None] = mapped_column(String, nullable=True)
    app_version: Mapped[str | None] = mapped_column(String, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    
    last_seen_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    # Relationships
    user: Mapped["User"] = relationship("User")
