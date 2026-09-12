import uuid
from decimal import Decimal
from datetime import datetime
from sqlalchemy import String, ForeignKey, Integer, Numeric, CheckConstraint, Index, DateTime, text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB

from app.db.base import Base, UUIDModel, TimestampMixin, VersionMixin
from app.modules.auth.model import User
from app.modules.loan_products.model import LoanProduct
from app.modules.documents.model import Document

from typing import TYPE_CHECKING
if TYPE_CHECKING:
    from app.modules.lender_matching.model import LenderMatch, LoanOffer
    from app.modules.commissions.model import CommissionTransaction
    from app.modules.support.model import SupportTicket

class LoanApplication(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "loan_applications"
    __table_args__ = (
        CheckConstraint("requested_amount > 0", name="chk_loan_application_requested_amount"),
        CheckConstraint("requested_tenure > 0", name="chk_loan_application_requested_tenure"),
        Index("ix_loan_applications_user_id", "user_id"),
        Index("ix_loan_applications_status_created_at", "status", "created_at"),
        Index(
            "ix_uq_active_application",
            "user_id",
            "loan_product_id",
            unique=True,
            postgresql_where=text("status NOT IN ('REJECTED', 'WITHDRAWN')")
        )
    )
    
    application_number: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    loan_product_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("loan_products.id", ondelete="RESTRICT"), nullable=False, index=True)
    requested_amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    requested_tenure: Mapped[int] = mapped_column(Integer, nullable=False)
    purpose: Mapped[str | None] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False)
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    
    # Relationships
    user: Mapped[User] = relationship("User", back_populates="loan_applications")
    loan_product: Mapped[LoanProduct] = relationship("LoanProduct", back_populates="loan_applications")
    status_history: Mapped[list["LoanApplicationStatusHistory"]] = relationship("LoanApplicationStatusHistory", back_populates="application")
    documents: Mapped[list["LoanApplicationDocument"]] = relationship("LoanApplicationDocument", back_populates="application")
    
    lender_matches: Mapped[list["LenderMatch"]] = relationship("LenderMatch", back_populates="application")
    loan_offers: Mapped[list["LoanOffer"]] = relationship("LoanOffer", back_populates="application")
    commission_transactions: Mapped[list["CommissionTransaction"]] = relationship("CommissionTransaction", back_populates="application")
    support_tickets: Mapped[list["SupportTicket"]] = relationship("SupportTicket", back_populates="loan_application")

class LoanApplicationStatusHistory(Base, UUIDModel):
    __tablename__ = "loan_application_status_history"
    
    application_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("loan_applications.id", ondelete="RESTRICT"), nullable=False, index=True)
    previous_status: Mapped[str | None] = mapped_column(String, nullable=True)
    new_status: Mapped[str] = mapped_column(String, nullable=False)
    changed_by: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True, index=True)
    reason: Mapped[str | None] = mapped_column(String, nullable=True)
    
    # Using 'history_metadata' to avoid conflict with SQLAlchemy's 'metadata' reserved keyword on DeclarativeBase
    history_metadata: Mapped[dict | None] = mapped_column(JSONB, nullable=True) 
    
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    
    # Relationships
    application: Mapped[LoanApplication] = relationship("LoanApplication", back_populates="status_history")
    changed_by_user: Mapped[User | None] = relationship("User")


class LoanApplicationDocument(Base):
    __tablename__ = "loan_application_documents"
    
    application_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("loan_applications.id", ondelete="RESTRICT"), primary_key=True)
    document_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("documents.id", ondelete="RESTRICT"), primary_key=True)
    
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    
    # Relationships
    application: Mapped[LoanApplication] = relationship("LoanApplication", back_populates="documents")
    document: Mapped[Document] = relationship("Document")
