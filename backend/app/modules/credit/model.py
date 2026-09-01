import uuid
from datetime import datetime
from decimal import Decimal
from sqlalchemy import String, ForeignKey, Numeric, DateTime, text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID

from app.db.base import Base, UUIDModel, TimestampMixin
from app.modules.auth.model import User

class CreditAccount(Base, UUIDModel, TimestampMixin):
    __tablename__ = "credit_accounts"

    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), unique=True, nullable=False)
    approved_limit: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    outstanding_exposure: Mapped[Decimal] = mapped_column(Numeric(18, 2), default=Decimal('0.00'), nullable=False)
    status: Mapped[str] = mapped_column(String, default="ACTIVE", nullable=False) # ACTIVE, SUSPENDED, CLOSED
    approved_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    approved_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)

    user: Mapped[User] = relationship("User", foreign_keys=[user_id])
    approver: Mapped[User] = relationship("User", foreign_keys=[approved_by])

    @property
    def available_credit(self) -> Decimal:
        return self.approved_limit - self.outstanding_exposure

class CreditLimitHistory(Base, UUIDModel):
    __tablename__ = "credit_limit_history"

    credit_account_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("credit_accounts.id", ondelete="CASCADE"), nullable=False)
    previous_limit: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    new_limit: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    changed_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    changed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    reason: Mapped[str | None] = mapped_column(String, nullable=True)

    account: Mapped[CreditAccount] = relationship("CreditAccount", backref="limit_history")
    changer: Mapped[User] = relationship("User")

class CreditLedgerEntry(Base, UUIDModel, TimestampMixin):
    __tablename__ = "credit_ledger"

    credit_account_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("credit_accounts.id", ondelete="RESTRICT"), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False) # Positive for disbursement (exposure increases), Negative for repayment
    transaction_type: Mapped[str] = mapped_column(String, nullable=False) # DISBURSEMENT, REPAYMENT
    reference_id: Mapped[str] = mapped_column(String, nullable=False) # E.g., disbursement.id or payment.id
    balance_after: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False) # The outstanding exposure after this transaction
    
    account: Mapped[CreditAccount] = relationship("CreditAccount")
