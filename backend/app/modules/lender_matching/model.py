from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING
import uuid

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.db.base import Base, UUIDModel, TimestampMixin, VersionMixin

if TYPE_CHECKING:
    from app.modules.auth.model import User
    from app.modules.loan_applications.model import LoanApplication
    from app.modules.lenders.model import Lender
    from app.modules.loan_products.model import LenderProduct
    from app.modules.disbursements.model import Disbursement
    from app.modules.commissions.model import CommissionTransaction
    from app.modules.loan_servicing.model import LoanAccount


class LenderMatch(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "lender_matches"
    __table_args__ = (
        UniqueConstraint("application_id", "lender_id", name="uq_lender_match_app_lender"),
    )

    application_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("loan_applications.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    lender_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("lenders.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    lender_product_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("lender_products.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    status: Mapped[str] = mapped_column(String, nullable=False)
    
    matched_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    response_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    rejection_reason: Mapped[str | None] = mapped_column(String, nullable=True)
    match_metadata: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    # Relationships
    application: Mapped["LoanApplication"] = relationship(
        "LoanApplication", back_populates="lender_matches"
    )
    lender: Mapped["Lender"] = relationship("Lender", back_populates="lender_matches")
    lender_product: Mapped["LenderProduct"] = relationship(
        "LenderProduct", back_populates="lender_matches"
    )
    status_history: Mapped[list["LenderMatchStatusHistory"]] = relationship(
        "LenderMatchStatusHistory", back_populates="lender_match"
    )
    loan_offer: Mapped["LoanOffer"] = relationship(
        "LoanOffer", back_populates="lender_match", uselist=False
    )


class LenderMatchStatusHistory(Base, UUIDModel):
    __tablename__ = "lender_match_status_history"

    lender_match_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("lender_matches.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    previous_status: Mapped[str | None] = mapped_column(String, nullable=True)
    new_status: Mapped[str] = mapped_column(String, nullable=False)
    changed_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=True, index=True
    )
    reason: Mapped[str | None] = mapped_column(String, nullable=True)
    history_metadata: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    lender_match: Mapped["LenderMatch"] = relationship(
        "LenderMatch", back_populates="status_history"
    )
    changer: Mapped["User"] = relationship("User", foreign_keys=[changed_by])


class LoanOffer(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "loan_offers"
    __table_args__ = (
        UniqueConstraint("lender_match_id", name="uq_loan_offer_lender_match"),
        CheckConstraint(
            "loan_amount > 0 AND tenure > 0", 
            name="chk_loan_offer_positive_amounts"
        ),
        CheckConstraint(
            "interest_rate >= 0 AND processing_fee >= 0 AND other_charges >= 0",
            name="chk_loan_offer_non_negative_fees",
        ),
    )

    application_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("loan_applications.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    lender_match_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("lender_matches.id", ondelete="RESTRICT"), nullable=False
    )
    lender_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("lenders.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    
    loan_amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    tenure: Mapped[int] = mapped_column(Integer, nullable=False)
    interest_rate: Mapped[Decimal] = mapped_column(Numeric(10, 4), nullable=False)
    interest_rate_type: Mapped[str] = mapped_column(String, nullable=False)
    processing_fee: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False, default=0)
    other_charges: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False, default=0)
    emi: Mapped[Decimal | None] = mapped_column(Numeric(15, 2), nullable=True)
    
    status: Mapped[str] = mapped_column(String, nullable=False)
    valid_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    application: Mapped["LoanApplication"] = relationship(
        "LoanApplication", back_populates="loan_offers"
    )
    lender_match: Mapped["LenderMatch"] = relationship(
        "LenderMatch", back_populates="loan_offer"
    )
    lender: Mapped["Lender"] = relationship("Lender", back_populates="loan_offers")
    status_history: Mapped[list["LoanOfferStatusHistory"]] = relationship(
        "LoanOfferStatusHistory", back_populates="loan_offer"
    )
    disbursement: Mapped["Disbursement"] = relationship(
        "Disbursement", back_populates="offer", uselist=False
    )
    commission_transaction: Mapped["CommissionTransaction"] = relationship(
        "CommissionTransaction", back_populates="offer", uselist=False
    )
    loan_account: Mapped["LoanAccount"] = relationship(
        "LoanAccount", back_populates="offer", uselist=False
    )


class LoanOfferStatusHistory(Base, UUIDModel):
    __tablename__ = "loan_offer_status_history"

    loan_offer_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("loan_offers.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    previous_status: Mapped[str | None] = mapped_column(String, nullable=True)
    new_status: Mapped[str] = mapped_column(String, nullable=False)
    changed_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=True, index=True
    )
    reason: Mapped[str | None] = mapped_column(String, nullable=True)
    history_metadata: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    loan_offer: Mapped["LoanOffer"] = relationship(
        "LoanOffer", back_populates="status_history"
    )
    changer: Mapped["User"] = relationship("User", foreign_keys=[changed_by])
