import uuid
from typing import TYPE_CHECKING
from sqlalchemy import String, Boolean, ForeignKey, Table, Column, UniqueConstraint, CheckConstraint, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime

from app.db.base import Base, UUIDModel, TimestampMixin, VersionMixin

if TYPE_CHECKING:
    from app.modules.users.model import UserProfile, UserAddress, UserEmployment, UserBankAccount
    from app.modules.documents.model import Document
    from app.modules.kyc.model import KycRecord
    from app.modules.lenders.model import LenderUser
    from app.modules.loan_applications.model import LoanApplication
    from app.modules.loan_servicing.model import LoanAccount
    from app.modules.notifications.model import Notification
    from app.modules.support.model import SupportTicket

# Association table for role_permissions
role_permissions = Table(
    "role_permissions",
    Base.metadata,
    Column("role_id", UUID(as_uuid=True), ForeignKey("roles.id", ondelete="RESTRICT"), primary_key=True),
    Column("permission_id", UUID(as_uuid=True), ForeignKey("permissions.id", ondelete="RESTRICT"), primary_key=True),
)

# Association table for user_roles
user_roles = Table(
    "user_roles",
    Base.metadata,
    Column("user_id", UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), primary_key=True),
    Column("role_id", UUID(as_uuid=True), ForeignKey("roles.id", ondelete="RESTRICT"), primary_key=True),
)

class Permission(Base, UUIDModel):
    __tablename__ = "permissions"
    
    code: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    description: Mapped[str | None] = mapped_column(String, nullable=True)

class Role(Base, UUIDModel):
    __tablename__ = "roles"
    
    name: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    role_type: Mapped[str] = mapped_column(String, nullable=False) # 'PLATFORM', 'LENDER'
    description: Mapped[str | None] = mapped_column(String, nullable=True)
    
    permissions: Mapped[list[Permission]] = relationship(
        secondary=role_permissions, lazy="selectin"
    )

class User(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "users"
    
    email: Mapped[str | None] = mapped_column(String, nullable=True)
    phone: Mapped[str | None] = mapped_column(String, nullable=True)
    password_hash: Mapped[str | None] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, default="ACTIVE", nullable=False)
    
    # user_type acts as a broad identity classification (e.g., BORROWER, LENDER_STAFF, PLATFORM_STAFF).
    # Fine-grained authorization should rely on the roles/permissions system.
    user_type: Mapped[str] = mapped_column(String, nullable=False) 
    
    email_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    phone_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    
    totp_secret: Mapped[str | None] = mapped_column(String, nullable=True)
    is_2fa_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    
    roles: Mapped[list[Role]] = relationship(
        secondary=user_roles, lazy="selectin"
    )
    
    # Bidirectional relationships to the users domain
    profile: Mapped["UserProfile"] = relationship("UserProfile", back_populates="user", uselist=False)
    addresses: Mapped[list["UserAddress"]] = relationship("UserAddress", back_populates="user")
    employments: Mapped[list["UserEmployment"]] = relationship("UserEmployment", back_populates="user")
    bank_accounts: Mapped[list["UserBankAccount"]] = relationship("UserBankAccount", back_populates="user")
    
    # Bidirectional relationships to documents
    documents: Mapped[list["Document"]] = relationship("Document", back_populates="user")
    
    # Bidirectional relationships to KYC
    kyc_records: Mapped[list["KycRecord"]] = relationship("KycRecord", back_populates="user")
    
    # Bidirectional relationships to lenders
    lender_associations: Mapped[list["LenderUser"]] = relationship("LenderUser", back_populates="user")
    
    # Bidirectional relationships to loan applications
    loan_applications: Mapped[list["LoanApplication"]] = relationship(
        "LoanApplication", back_populates="user"
    )
    loan_accounts: Mapped[list["LoanAccount"]] = relationship(
        "LoanAccount", back_populates="user"
    )
    notifications: Mapped[list["Notification"]] = relationship(
        "Notification", back_populates="user"
    )
    support_tickets: Mapped[list["SupportTicket"]] = relationship(
        "SupportTicket", back_populates="user"
    )

    __table_args__ = (
        UniqueConstraint('email', name='uq_user_email'),
        UniqueConstraint('phone', name='uq_user_phone'),
        CheckConstraint('email IS NOT NULL OR phone IS NOT NULL', name='chk_user_contact'),
    )

class RefreshToken(Base, UUIDModel):
    __tablename__ = "refresh_tokens"
    
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    token_hash: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    jti: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    replaced_by_token_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("refresh_tokens.id", ondelete="RESTRICT"), nullable=True)
    user_agent: Mapped[str | None] = mapped_column(String, nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String, nullable=True)
    
    user: Mapped[User] = relationship("User")

class OTPCode(Base, UUIDModel):
    __tablename__ = "otp_codes"
    
    phone: Mapped[str] = mapped_column(String, nullable=False, index=True)
    otp_hash: Mapped[str] = mapped_column(String, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class EmailOTPCode(Base, UUIDModel):
    """OTP codes sent to email addresses for verification during registration."""
    __tablename__ = "email_otp_codes"

    email: Mapped[str] = mapped_column(String, nullable=False, index=True)
    otp_hash: Mapped[str] = mapped_column(String, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
