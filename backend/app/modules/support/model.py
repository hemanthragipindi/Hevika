from datetime import datetime
from typing import TYPE_CHECKING
import uuid

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Index,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.db.base import Base, UUIDModel, TimestampMixin, VersionMixin

if TYPE_CHECKING:
    from app.modules.users.model import User
    from app.modules.loan_applications.model import LoanApplication
    from app.modules.loan_servicing.model import LoanAccount


class SupportTicket(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "support_tickets"

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    loan_application_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("loan_applications.id", ondelete="RESTRICT"), nullable=True
    )
    loan_account_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("loan_accounts.id", ondelete="RESTRICT"), nullable=True
    )
    
    subject: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False)
    priority: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[str | None] = mapped_column(String, nullable=True, default="GENERAL")

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="support_tickets")
    loan_application: Mapped["LoanApplication"] = relationship("LoanApplication")
    loan_account: Mapped["LoanAccount"] = relationship("LoanAccount")
    messages: Mapped[list["SupportMessage"]] = relationship(
        "SupportMessage", back_populates="ticket"
    )


class SupportMessage(Base, UUIDModel):
    __tablename__ = "support_messages"
    __table_args__ = (
        Index("ix_support_message_ticket_created", "ticket_id", "created_at"),
    )

    ticket_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("support_tickets.id", ondelete="RESTRICT"), nullable=False
    )
    sender_type: Mapped[str] = mapped_column(String, nullable=False)
    sender_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    message: Mapped[str] = mapped_column(Text, nullable=False)
    
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    ticket: Mapped["SupportTicket"] = relationship("SupportTicket", back_populates="messages")
    sender: Mapped["User"] = relationship("User", foreign_keys=[sender_id])
