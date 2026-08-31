import uuid
from datetime import datetime
from decimal import Decimal
from sqlalchemy import String, Boolean, ForeignKey, Numeric, DateTime, text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB

from app.db.base import Base, UUIDModel, TimestampMixin
from app.modules.auth.model import User

class CreditProfile(Base, UUIDModel, TimestampMixin):
    __tablename__ = "credit_profiles"

    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), unique=True, nullable=False)
    bureau_score: Mapped[int | None] = mapped_column(nullable=True)
    bureau_status: Mapped[str] = mapped_column(String, default="NO_HISTORY", nullable=False)
    monthly_income: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0, nullable=False)
    existing_monthly_emi: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0, nullable=False)
    total_outstanding_debt: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0, nullable=False)
    last_updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)

    user: Mapped[User] = relationship("User")

class CreditAssessment(Base, UUIDModel):
    __tablename__ = "credit_assessments"

    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    assessment_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    ruleset_version: Mapped[str] = mapped_column(String, nullable=False)
    calculation_version: Mapped[str] = mapped_column(String, nullable=False)
    calculated_max_limit: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0, nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False) # ELIGIBLE / INELIGIBLE
    rule_results: Mapped[list | dict] = mapped_column(JSONB, nullable=False)
    snapshot_data: Mapped[dict] = mapped_column(JSONB, nullable=False)

    user: Mapped[User] = relationship("User")

class MockBureauFixture(Base, UUIDModel, TimestampMixin):
    __tablename__ = "mock_bureau_fixtures"

    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    bureau_score: Mapped[int | None] = mapped_column(nullable=True)
    bureau_status: Mapped[str] = mapped_column(String, default="ACTIVE", nullable=False)
    monthly_income: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0, nullable=False)
    existing_monthly_emi: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0, nullable=False)
    total_outstanding_debt: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0, nullable=False)
    
    user: Mapped[User] = relationship("User")
