import uuid
from datetime import datetime
from sqlalchemy import String, Boolean, ForeignKey, Text, UniqueConstraint, DateTime, text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB

from app.db.base import Base, UUIDModel, TimestampMixin, VersionMixin
from app.modules.auth.model import User
from app.modules.documents.model import Document

class KycVerificationProvider(Base, UUIDModel):
    __tablename__ = "kyc_verification_providers"
    
    code: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    
    # Relationships
    attempts: Mapped[list["KycVerificationAttempt"]] = relationship("KycVerificationAttempt", back_populates="provider")

class KycRecord(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "kyc_records"
    __table_args__ = (
        UniqueConstraint("user_id", "kyc_type", name="uq_kyc_record_user_type"),
    )
    
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    kyc_type: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False)
    document_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("documents.id", ondelete="RESTRICT"), nullable=True)
    
    extracted_data: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    match_result: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    
    # Relationships
    user: Mapped[User] = relationship("User", back_populates="kyc_records")
    document: Mapped[Document | None] = relationship("Document", back_populates="kyc_records")
    attempts: Mapped[list["KycVerificationAttempt"]] = relationship("KycVerificationAttempt", back_populates="kyc_record")
    history: Mapped[list["KycVerificationHistory"]] = relationship("KycVerificationHistory", back_populates="kyc_record")

class KycVerificationAttempt(Base, UUIDModel):
    __tablename__ = "kyc_verification_attempts"
    __table_args__ = (
        UniqueConstraint("provider_id", "reference_id", name="uq_kyc_attempt_provider_reference"),
    )
    
    kyc_record_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("kyc_records.id", ondelete="RESTRICT"), nullable=False)
    provider_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("kyc_verification_providers.id", ondelete="RESTRICT"), nullable=False)
    reference_id: Mapped[str | None] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False)
    
    raw_request: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    raw_response: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    result: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    error_code: Mapped[str | None] = mapped_column(String, nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    metadata_: Mapped[dict | None] = mapped_column("metadata", JSONB, nullable=True)
    
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    
    # Relationships
    kyc_record: Mapped[KycRecord] = relationship("KycRecord", back_populates="attempts")
    provider: Mapped[KycVerificationProvider] = relationship("KycVerificationProvider", back_populates="attempts")

class KycVerificationHistory(Base, UUIDModel):
    __tablename__ = "kyc_verification_history"
    
    entity_type: Mapped[str] = mapped_column(String, default="DOCUMENT", nullable=False)
    kyc_record_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("kyc_records.id", ondelete="RESTRICT"), nullable=True)
    previous_status: Mapped[str | None] = mapped_column(String, nullable=True)
    new_status: Mapped[str] = mapped_column(String, nullable=False)
    changed_by: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True)
    reason: Mapped[str | None] = mapped_column(String, nullable=True)
    
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    
    # Relationships
    kyc_record: Mapped[KycRecord] = relationship("KycRecord", back_populates="history")
    changed_by_user: Mapped[User | None] = relationship("User")
