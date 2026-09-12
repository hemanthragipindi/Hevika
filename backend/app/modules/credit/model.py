import uuid
from datetime import datetime
from decimal import Decimal
from sqlalchemy import String, ForeignKey, Numeric, DateTime, Integer, Date, text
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
    approved_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    approved_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)

    user: Mapped[User] = relationship("User", foreign_keys=[user_id])
    approver: Mapped[User] = relationship("User", foreign_keys=[approved_by])

    @property
    def available_credit(self) -> Decimal:
        return self.approved_limit - self.outstanding_exposure

class CreditLimitHistory(Base, UUIDModel):
    __tablename__ = "credit_limit_history"

    credit_account_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("credit_accounts.id", ondelete="CASCADE"), nullable=False, index=True)
    previous_limit: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    new_limit: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    changed_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    changed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    reason: Mapped[str | None] = mapped_column(String, nullable=True)

    account: Mapped[CreditAccount] = relationship("CreditAccount", backref="limit_history")
    changer: Mapped[User] = relationship("User")

class CreditLedgerEntry(Base, UUIDModel, TimestampMixin):
    __tablename__ = "credit_ledger"

    credit_account_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("credit_accounts.id", ondelete="RESTRICT"), nullable=False, index=True)
    amount: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False) # Positive for disbursement (exposure increases), Negative for repayment
    transaction_type: Mapped[str] = mapped_column(String, nullable=False) # DISBURSEMENT, REPAYMENT
    reference_id: Mapped[str] = mapped_column(String, nullable=False) # E.g., disbursement.id or payment.id
    balance_after: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False) # The outstanding exposure after this transaction
    
    account: Mapped[CreditAccount] = relationship("CreditAccount")

class WithdrawalAmountOption(Base, UUIDModel, TimestampMixin):
    __tablename__ = "withdrawal_amount_options"
    
    amount: Mapped[Decimal] = mapped_column(Numeric(18, 2), unique=True, nullable=False)
    status: Mapped[str] = mapped_column(String, default="ACTIVE", nullable=False)

class CreditTerm(Base, UUIDModel, TimestampMixin):
    __tablename__ = "credit_terms"
    
    tenure_months: Mapped[int] = mapped_column(Integer, nullable=False)
    interest_rate: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    status: Mapped[str] = mapped_column(String, default="ACTIVE", nullable=False)

class CreditAccountTerm(Base):
    __tablename__ = "credit_account_terms"
    
    credit_account_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("credit_accounts.id", ondelete="CASCADE"), primary_key=True)
    term_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("credit_terms.id", ondelete="CASCADE"), primary_key=True)
    assigned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)

class CreditWithdrawal(Base, UUIDModel, TimestampMixin):
    __tablename__ = "credit_withdrawals"

    credit_account_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("credit_accounts.id", ondelete="RESTRICT"), nullable=False, index=True)
    amount: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    platform_commission: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    disbursement_amount: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    status: Mapped[str] = mapped_column(String, default="INITIATED", nullable=False) # INITIATED, PROCESSING, PENDING_RECONCILIATION, PROCESSED, FAILED, REVERSED
    bank_account_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("user_bank_accounts.id", ondelete="RESTRICT"), nullable=False, index=True)
    reference_id: Mapped[str | None] = mapped_column(String, nullable=True) # E.g., payout ID from Razorpay
    failure_reason: Mapped[str | None] = mapped_column(String, nullable=True)
    
    term_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("credit_terms.id", ondelete="RESTRICT"), nullable=True, index=True)
    interest_rate: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)
    tenure_months: Mapped[int | None] = mapped_column(Integer, nullable=True)
    interest_amount: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    total_repayment: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    due_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    agreement_document_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), nullable=True)
    agreement_version: Mapped[int | None] = mapped_column(Integer, nullable=True)
    agreement_generated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    agreement_accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    agreement_accepted_ip: Mapped[str | None] = mapped_column(String, nullable=True)
    
    payment_screenshot_key: Mapped[str | None] = mapped_column(String, nullable=True)

    account: Mapped[CreditAccount] = relationship("CreditAccount")

class Repayment(Base, UUIDModel, TimestampMixin):
    __tablename__ = "credit_repayments"

    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    credit_account_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("credit_accounts.id", ondelete="RESTRICT"), nullable=False, index=True)
    withdrawal_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("credit_withdrawals.id", ondelete="RESTRICT"), nullable=False, unique=True)
    
    principal_due: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    interest_due: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    total_due: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    
    principal_paid: Mapped[Decimal] = mapped_column(Numeric(18, 2), default=Decimal('0.00'), nullable=False)
    interest_paid: Mapped[Decimal] = mapped_column(Numeric(18, 2), default=Decimal('0.00'), nullable=False)
    total_paid: Mapped[Decimal] = mapped_column(Numeric(18, 2), default=Decimal('0.00'), nullable=False)
    
    remaining_principal: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    remaining_interest: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    remaining_amount: Mapped[Decimal] = mapped_column(Numeric(18, 2), nullable=False)
    
    due_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    status: Mapped[str] = mapped_column(String, default="PENDING", nullable=False) # PENDING, PARTIALLY_PAID, PAID, OVERDUE, FAILED
    
    payment_reference_id: Mapped[str | None] = mapped_column(String, nullable=True)
    payment_screenshot_key: Mapped[str | None] = mapped_column(String, nullable=True)
    
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    account: Mapped[CreditAccount] = relationship("CreditAccount")
    withdrawal: Mapped[CreditWithdrawal] = relationship("CreditWithdrawal")

from sqlalchemy.dialects.postgresql import JSONB

class CreditReport(Base, UUIDModel, TimestampMixin):
    __tablename__ = "credit_reports"

    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    provider: Mapped[str] = mapped_column(String, nullable=False, index=True) # e.g. "FINBOX", "MOCK"
    bureau_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    raw_response: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, index=True)

    user: Mapped[User] = relationship("User")

