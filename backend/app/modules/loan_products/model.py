import uuid
from decimal import Decimal
from sqlalchemy import String, Boolean, ForeignKey, UniqueConstraint, Integer, Numeric, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB

from typing import TYPE_CHECKING

from app.db.base import Base, UUIDModel, TimestampMixin, VersionMixin
from app.modules.lenders.model import Lender

if TYPE_CHECKING:
    from app.modules.loan_applications.model import LoanApplication
    from app.modules.lender_matching.model import LenderMatch
    from app.modules.commissions.model import CommissionRule

class LoanProduct(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "loan_products"
    __table_args__ = (
        CheckConstraint("min_amount > 0", name="chk_loan_product_min_amount"),
        CheckConstraint("max_amount >= min_amount", name="chk_loan_product_max_amount"),
        CheckConstraint("min_tenure > 0", name="chk_loan_product_min_tenure"),
        CheckConstraint("max_tenure >= min_tenure", name="chk_loan_product_max_tenure"),
    )
    
    code: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    category: Mapped[str] = mapped_column(String, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    min_amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    max_amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    min_tenure: Mapped[int] = mapped_column(Integer, nullable=False)
    max_tenure: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String, default="ACTIVE", nullable=False)
    
    # Relationships
    eligibility_rules: Mapped[list["EligibilityRule"]] = relationship("EligibilityRule", back_populates="loan_product")
    lender_products: Mapped[list["LenderProduct"]] = relationship("LenderProduct", back_populates="loan_product")
    loan_applications: Mapped[list["LoanApplication"]] = relationship("LoanApplication", back_populates="loan_product")
    commission_rules: Mapped[list["CommissionRule"]] = relationship("CommissionRule", back_populates="loan_product")


class EligibilityRule(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "eligibility_rules"
    
    code: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    loan_product_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("loan_products.id", ondelete="RESTRICT"), nullable=False, index=True)
    rule_type: Mapped[str] = mapped_column(String, nullable=False)
    operator: Mapped[str] = mapped_column(String, nullable=False)
    value: Mapped[dict | list] = mapped_column(JSONB, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    
    # Relationships
    loan_product: Mapped[LoanProduct] = relationship("LoanProduct", back_populates="eligibility_rules")


class LenderProduct(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "lender_products"
    __table_args__ = (
        UniqueConstraint("lender_id", "loan_product_id", name="uq_lender_product"),
        CheckConstraint(
            "(interest_rate_min IS NULL OR interest_rate_min >= 0) AND "
            "(interest_rate_max IS NULL OR interest_rate_max >= 0) AND "
            "(interest_rate_min IS NULL OR interest_rate_max IS NULL OR interest_rate_min <= interest_rate_max)",
            name="chk_lender_product_interest_rate"
        ),
        CheckConstraint(
            "(processing_fee_min IS NULL OR processing_fee_min >= 0) AND "
            "(processing_fee_max IS NULL OR processing_fee_max >= 0) AND "
            "(processing_fee_min IS NULL OR processing_fee_max IS NULL OR processing_fee_min <= processing_fee_max)",
            name="chk_lender_product_processing_fee"
        ),
    )
    
    lender_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("lenders.id", ondelete="RESTRICT"), nullable=False, index=True)
    loan_product_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("loan_products.id", ondelete="RESTRICT"), nullable=False, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    
    interest_rate_min: Mapped[Decimal | None] = mapped_column(Numeric(10, 4), nullable=True)
    interest_rate_max: Mapped[Decimal | None] = mapped_column(Numeric(10, 4), nullable=True)
    
    processing_fee_min: Mapped[Decimal | None] = mapped_column(Numeric(15, 2), nullable=True)
    processing_fee_max: Mapped[Decimal | None] = mapped_column(Numeric(15, 2), nullable=True)
    
    product_metadata: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    
    # Relationships
    lender: Mapped[Lender] = relationship("Lender", back_populates="lender_products")
    loan_product: Mapped[LoanProduct] = relationship("LoanProduct", back_populates="lender_products")
    lender_matches: Mapped[list["LenderMatch"]] = relationship("LenderMatch", back_populates="lender_product")
