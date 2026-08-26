from datetime import date
from decimal import Decimal
from typing import TYPE_CHECKING
import uuid

from sqlalchemy import (
    CheckConstraint,
    Date,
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
    from app.modules.lender_matching.model import LoanOffer


class Disbursement(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "disbursements"
    __table_args__ = (
        UniqueConstraint("offer_id", name="uq_disbursement_offer"),
        CheckConstraint("amount > 0", name="chk_disbursement_positive_amount"),
        Index(
            "ix_uq_disbursement_transaction_ref",
            "transaction_reference",
            unique=True,
            postgresql_where=text("transaction_reference IS NOT NULL"),
        ),
    )

    offer_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("loan_offers.id", ondelete="RESTRICT"), nullable=False
    )
    amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False)
    
    expected_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    actual_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    transaction_reference: Mapped[str | None] = mapped_column(String, nullable=True)

    # Relationships
    offer: Mapped["LoanOffer"] = relationship("LoanOffer", back_populates="disbursement")
