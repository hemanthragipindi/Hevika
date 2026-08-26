from datetime import date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING
import uuid

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.db.base import Base, UUIDModel, VersionMixin

if TYPE_CHECKING:
    from app.modules.lenders.model import Lender
    from app.modules.loan_products.model import LoanProduct
    from app.modules.loan_applications.model import LoanApplication
    from app.modules.lender_matching.model import LoanOffer


class CommissionRule(Base, UUIDModel, VersionMixin):
    __tablename__ = "commission_rules"
    __table_args__ = (
        CheckConstraint(
            "(commission_type = 'FLAT_FEE' AND fixed_amount IS NOT NULL AND fixed_amount >= 0 AND percentage IS NULL) OR "
            "(commission_type = 'PERCENTAGE_OF_DISBURSED' AND percentage IS NOT NULL AND percentage >= 0 AND fixed_amount IS NULL)",
            name="chk_commission_rule_structure"
        ),
        CheckConstraint(
            "effective_to IS NULL OR effective_to >= effective_from",
            name="chk_commission_rule_effective_dates"
        ),
    )

    lender_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("lenders.id", ondelete="RESTRICT"), nullable=False
    )
    loan_product_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("loan_products.id", ondelete="RESTRICT"), nullable=True
    )
    commission_type: Mapped[str] = mapped_column(String, nullable=False)
    # Stores human percentage value, e.g., 2.5000 for 2.5%
    percentage: Mapped[Decimal | None] = mapped_column(Numeric(5, 4), nullable=True)
    fixed_amount: Mapped[Decimal | None] = mapped_column(Numeric(15, 2), nullable=True)
    
    effective_from: Mapped[date] = mapped_column(Date, nullable=False)
    effective_to: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Relationships
    lender: Mapped["Lender"] = relationship("Lender", back_populates="commission_rules")
    loan_product: Mapped["LoanProduct"] = relationship("LoanProduct", back_populates="commission_rules")


class CommissionTransaction(Base, UUIDModel, VersionMixin):
    __tablename__ = "commission_transactions"
    __table_args__ = (
        UniqueConstraint("offer_id", name="uq_commission_transaction_offer"),
        CheckConstraint("amount >= 0", name="chk_commission_transaction_non_negative_amount"),
    )

    lender_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("lenders.id", ondelete="RESTRICT"), nullable=False
    )
    application_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("loan_applications.id", ondelete="RESTRICT"), nullable=False
    )
    offer_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("loan_offers.id", ondelete="RESTRICT"), nullable=False
    )
    
    amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False)
    
    calculated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    payable_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    lender: Mapped["Lender"] = relationship("Lender", back_populates="commission_transactions")
    application: Mapped["LoanApplication"] = relationship(
        "LoanApplication", back_populates="commission_transactions"
    )
    offer: Mapped["LoanOffer"] = relationship(
        "LoanOffer", back_populates="commission_transaction", uselist=False
    )
