import uuid
from sqlalchemy import String, Boolean, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB

from typing import TYPE_CHECKING

from app.db.base import Base, UUIDModel, TimestampMixin, VersionMixin
from app.modules.auth.model import User

if TYPE_CHECKING:
    from app.modules.loan_products.model import LenderProduct
    from app.modules.lender_matching.model import LenderMatch, LoanOffer
    from app.modules.commissions.model import CommissionRule, CommissionTransaction

class Lender(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "lenders"
    
    code: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    legal_name: Mapped[str] = mapped_column(String, nullable=False)
    display_name: Mapped[str] = mapped_column(String, nullable=False)
    lender_type: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="ACTIVE", nullable=False)
    contact_email: Mapped[str | None] = mapped_column(String, nullable=True)
    lender_metadata: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    
    # Relationships
    lender_users: Mapped[list["LenderUser"]] = relationship("LenderUser", back_populates="lender")
    lender_products: Mapped[list["LenderProduct"]] = relationship("LenderProduct", back_populates="lender")
    lender_matches: Mapped[list["LenderMatch"]] = relationship("LenderMatch", back_populates="lender")
    loan_offers: Mapped[list["LoanOffer"]] = relationship("LoanOffer", back_populates="lender")
    commission_rules: Mapped[list["CommissionRule"]] = relationship("CommissionRule", back_populates="lender")
    commission_transactions: Mapped[list["CommissionTransaction"]] = relationship("CommissionTransaction", back_populates="lender")

class LenderUser(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "lender_users"
    __table_args__ = (
        UniqueConstraint("user_id", "lender_id", name="uq_lender_user"),
    )
    
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    lender_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("lenders.id", ondelete="RESTRICT"), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    
    # Relationships
    user: Mapped[User] = relationship("User", back_populates="lender_associations")
    lender: Mapped[Lender] = relationship("Lender", back_populates="lender_users")
