import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, JSON, Numeric
from sqlalchemy.dialects.postgresql import UUID
from decimal import Decimal
from app.db.base import Base

class AdminAuditLog(Base):
    __tablename__ = "admin_audit_log"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    admin_user_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    action = Column(String, nullable=False, index=True)

    resource_type = Column(String, nullable=False)
    resource_id = Column(String, nullable=False)
    timestamp = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False, index=True)
    request_id = Column(String, nullable=True, index=True)
    metadata_ = Column("metadata", JSON, nullable=True) # Trailing underscore because metadata is reserved by declarative base
    reason = Column(String, nullable=True)
    ip_address = Column(String, nullable=True)

    # Note: resource_type and resource_id combined index would be manually created in Alembic or here

from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import text

class PlatformPaymentSettings(Base):
    __tablename__ = "platform_payment_settings"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    bank_details: Mapped[str | None] = mapped_column(String, nullable=True)
    upi_id: Mapped[str | None] = mapped_column(String, nullable=True)
    upi_qr_document_id: Mapped[str | None] = mapped_column(String, nullable=True)
    platform_commission_rate: Mapped[Decimal] = mapped_column(Numeric(5, 2), server_default="2.00", default=2.00, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
