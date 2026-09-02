import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, JSON
from sqlalchemy.dialects.postgresql import UUID
from app.db.base_class import Base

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
