import uuid
from datetime import datetime
from sqlalchemy import String, Boolean, ForeignKey, Integer, BigInteger, Text, UniqueConstraint, Index, DateTime, text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB

from typing import TYPE_CHECKING

from app.db.base import Base, UUIDModel, TimestampMixin, VersionMixin
from app.modules.auth.model import User

if TYPE_CHECKING:
    from app.modules.kyc.model import KycRecord

class DocumentType(Base, UUIDModel):
    __tablename__ = "document_types"
    
    code: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    
    # Relationships
    documents: Mapped[list["Document"]] = relationship("Document", back_populates="document_type")

class Document(Base, UUIDModel, TimestampMixin, VersionMixin):
    __tablename__ = "documents"
    __table_args__ = (
        Index("ix_documents_user_type", "user_id", "document_type_id"),
    )
    
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    document_type_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("document_types.id", ondelete="RESTRICT"), nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False)
    
    # Relationships
    document_type: Mapped[DocumentType] = relationship("DocumentType", back_populates="documents")
    versions: Mapped[list["DocumentVersion"]] = relationship("DocumentVersion", back_populates="document")
    user: Mapped[User] = relationship("User", back_populates="documents")
    kyc_records: Mapped[list["KycRecord"]] = relationship("KycRecord", back_populates="document")

class DocumentVersion(Base, UUIDModel):
    __tablename__ = "document_versions"
    __table_args__ = (
        UniqueConstraint("document_id", "version_number", name="uq_document_version"),
    )
    
    document_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("documents.id", ondelete="RESTRICT"), nullable=False)
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    storage_provider: Mapped[str] = mapped_column(String, nullable=False)
    storage_key: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    original_filename: Mapped[str] = mapped_column(String, nullable=False)
    mime_type: Mapped[str] = mapped_column(String, nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    checksum: Mapped[str | None] = mapped_column(String, nullable=True)
    uploaded_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    
    # This table is an immutable log of physical files, so it only has created_at
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    
    # Relationships
    document: Mapped[Document] = relationship("Document", back_populates="versions")
    verifications: Mapped[list["DocumentVerification"]] = relationship("DocumentVerification", back_populates="document_version")
    uploader: Mapped[User] = relationship("User")

class DocumentVerification(Base, UUIDModel):
    __tablename__ = "document_verifications"
    
    document_version_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("document_versions.id", ondelete="RESTRICT"), nullable=False)
    verifier_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False)
    extracted_data: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    rejection_reason: Mapped[str | None] = mapped_column(String, nullable=True)
    
    verified_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    
    # Relationships
    document_version: Mapped[DocumentVersion] = relationship("DocumentVersion", back_populates="verifications")
    verifier: Mapped[User | None] = relationship("User")
