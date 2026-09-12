from datetime import date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING
import uuid

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, UUIDModel, TimestampMixin, VersionMixin

if TYPE_CHECKING:
    from app.modules.users.model import User
    from app.modules.lender_matching.model import LoanOffer


class LoanAccount(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "loan_accounts"
    __table_args__ = (
        UniqueConstraint("offer_id", name="uq_loan_account_offer"),
        CheckConstraint("principal_amount > 0", name="chk_loan_account_principal_positive"),
        CheckConstraint("outstanding_principal >= 0 AND outstanding_interest >= 0", name="chk_loan_account_outstanding_non_negative"),
        CheckConstraint("outstanding_principal <= principal_amount", name="chk_loan_account_outstanding_le_principal"),
        CheckConstraint("total_amount_due >= 0", name="chk_loan_account_total_due_non_negative"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    offer_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("loan_offers.id", ondelete="RESTRICT"), nullable=False
    )
    account_number: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False)
    
    principal_amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    total_interest_due: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    outstanding_principal: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    outstanding_interest: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    total_amount_due: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    next_due_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="loan_accounts")
    offer: Mapped["LoanOffer"] = relationship("LoanOffer", back_populates="loan_account", uselist=False)
    status_history: Mapped[list["LoanAccountStatusHistory"]] = relationship(
        "LoanAccountStatusHistory", back_populates="loan_account"
    )
    repayment_schedules: Mapped[list["RepaymentSchedule"]] = relationship(
        "RepaymentSchedule", back_populates="loan_account"
    )
    repayments: Mapped[list["Repayment"]] = relationship("app.modules.loan_servicing.model.Repayment", back_populates="loan_account")


class LoanAccountStatusHistory(Base, UUIDModel):
    __tablename__ = "loan_account_status_history"

    loan_account_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("loan_accounts.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    previous_status: Mapped[str | None] = mapped_column(String, nullable=True)
    new_status: Mapped[str] = mapped_column(String, nullable=False)
    changed_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=True, index=True
    )
    reason: Mapped[str | None] = mapped_column(String, nullable=True)
    
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    # Relationships
    loan_account: Mapped["LoanAccount"] = relationship(
        "LoanAccount", back_populates="status_history"
    )
    changed_by_user: Mapped["User"] = relationship("User", foreign_keys=[changed_by])


class RepaymentSchedule(Base, UUIDModel, VersionMixin):
    __tablename__ = "repayment_schedules"
    __table_args__ = (
        UniqueConstraint("loan_account_id", "installment_number", name="uq_repayment_schedule_installment"),
        CheckConstraint("principal_component >= 0 AND interest_component >= 0", name="chk_repayment_schedule_components_non_negative"),
        CheckConstraint("total_due = principal_component + interest_component", name="chk_repayment_schedule_total_due"),
        CheckConstraint("amount_paid >= 0 AND amount_paid <= total_due", name="chk_repayment_schedule_amount_paid"),
    )

    loan_account_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("loan_accounts.id", ondelete="RESTRICT"), nullable=False
    )
    installment_number: Mapped[int] = mapped_column(nullable=False)
    due_date: Mapped[date] = mapped_column(Date, nullable=False)
    
    principal_component: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    interest_component: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    total_due: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    amount_paid: Mapped[Decimal] = mapped_column(Numeric(15, 2), default=0, nullable=False)
    
    status: Mapped[str] = mapped_column(String, nullable=False)
    paid_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    # Relationships
    loan_account: Mapped["LoanAccount"] = relationship(
        "LoanAccount", back_populates="repayment_schedules"
    )


class Repayment(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "repayments"
    __table_args__ = (
        CheckConstraint("amount > 0", name="chk_repayment_positive_amount"),
        Index(
            "ix_uq_repayment_transaction_ref",
            "transaction_reference",
            unique=True,
            postgresql_where=text("transaction_reference IS NOT NULL"),
        ),
    )

    loan_account_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("loan_accounts.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    payment_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    payment_method: Mapped[str] = mapped_column(String, nullable=False)
    transaction_reference: Mapped[str | None] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False)

    # Relationships
    loan_account: Mapped["LoanAccount"] = relationship(
        "LoanAccount", back_populates="repayments"
    )
