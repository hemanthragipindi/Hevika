import uuid
import datetime
from decimal import Decimal
from datetime import date
from typing import TYPE_CHECKING
from sqlalchemy import String, Boolean, ForeignKey, Date, Numeric, Text, UniqueConstraint, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB

from app.db.base import Base, UUIDModel, TimestampMixin, VersionMixin

if TYPE_CHECKING:
    from app.modules.auth.model import User

class UserProfile(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "user_profiles"
    
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"), unique=True, nullable=False)
    first_name: Mapped[str] = mapped_column(String, nullable=False)
    middle_name: Mapped[str | None] = mapped_column(String, nullable=True)
    last_name: Mapped[str] = mapped_column(String, nullable=False)
    dob: Mapped[date | None] = mapped_column(Date, nullable=True)
    gender: Mapped[str | None] = mapped_column(String, nullable=True)
    kyc_status: Mapped[str] = mapped_column(String, default="NONE", nullable=False, index=True)
    metadata_: Mapped[dict | None] = mapped_column("metadata", JSONB, nullable=True)
    
    user: Mapped["User"] = relationship("User", back_populates="profile")

class UserAddress(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "user_addresses"
    
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    address_type: Mapped[str] = mapped_column(String, nullable=False)
    address_line1: Mapped[str] = mapped_column(String, nullable=False)
    address_line2: Mapped[str | None] = mapped_column(String, nullable=True)
    city: Mapped[str] = mapped_column(String, nullable=False)
    state: Mapped[str] = mapped_column(String, nullable=False)
    postal_code: Mapped[str] = mapped_column(String, nullable=False)
    country: Mapped[str] = mapped_column(String, default="IN", nullable=False)
    is_current: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    
    user: Mapped[User] = relationship("User", back_populates="addresses")

class UserEmployment(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "user_employments"
    
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    employment_type: Mapped[str] = mapped_column(String, nullable=False)
    employer_name: Mapped[str | None] = mapped_column(String, nullable=True)
    monthly_income: Mapped[Decimal | None] = mapped_column(Numeric(15, 2), nullable=True)
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_current: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    
    user: Mapped[User] = relationship("User", back_populates="employments")

class UserBankAccount(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "user_bank_accounts"
    
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    account_holder_name: Mapped[str] = mapped_column(String, nullable=False)
    account_number_encrypted: Mapped[str] = mapped_column(Text, nullable=False)
    ifsc_code: Mapped[str] = mapped_column(String, nullable=False)
    bank_name: Mapped[str] = mapped_column(String, nullable=False)
    
    verification_status: Mapped[str] = mapped_column(String, default="PENDING", nullable=False)
    verification_provider_id: Mapped[str | None] = mapped_column(String, nullable=True)
    verified_account_holder_name: Mapped[str | None] = mapped_column(String, nullable=True)
    account_hash: Mapped[str | None] = mapped_column(String, nullable=True)
    
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    razorpay_fund_account_id: Mapped[str | None] = mapped_column(String, nullable=True)
    # Relationships
    user: Mapped[User] = relationship("User", back_populates="bank_accounts")

    @property
    def is_verified(self) -> bool:
        return self.verification_status == "VERIFIED"

    @is_verified.setter
    def is_verified(self, value: bool) -> None:
        pass # Compatibility for existing assignments

    @classmethod
    def is_verified_expr(cls):
        return cls.verification_status == "VERIFIED"

class UserConsent(Base, UUIDModel, TimestampMixin):
    __tablename__ = "user_consents"
    
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    consent_type: Mapped[str] = mapped_column(String, nullable=False, index=True) # e.g. "CREDIT_BUREAU"
    consent_text: Mapped[str] = mapped_column(String, nullable=False)
    consent_version: Mapped[str] = mapped_column(String, nullable=False)
    ip_address: Mapped[str | None] = mapped_column(String, nullable=True)
    
    # Optional explicitly revoked timestamp
    revoked_at: Mapped[datetime.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped["User"] = relationship("User")

