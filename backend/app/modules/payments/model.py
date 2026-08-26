import uuid
from decimal import Decimal
from datetime import datetime
from typing import Optional
from sqlalchemy import String, ForeignKey, Enum, Numeric, DateTime, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.db.base import Base

class PaymentIntent(Base):
    __tablename__ = "payment_intents"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    wallet_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("wallets.id"), index=True, nullable=True)
    loan_account_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey("loan_accounts.id"), index=True, nullable=True)
    
    amount: Mapped[Decimal] = mapped_column(Numeric(18, 2))
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    
    type: Mapped[str] = mapped_column(String, index=True) # ADD_MONEY, WITHDRAWAL, EMI_PAYMENT
    status: Mapped[str] = mapped_column(String, default="REQUIRES_PAYMENT_METHOD") # REQUIRES_PAYMENT_METHOD, PROCESSING, SUCCEEDED, FAILED, CANCELED
    
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    attempts = relationship("PaymentAttempt", back_populates="intent", lazy="noload")


class PaymentAttempt(Base):
    __tablename__ = "payment_attempts"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    intent_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("payment_intents.id"), index=True)
    
    provider: Mapped[str] = mapped_column(String)
    provider_order_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    provider_payment_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    provider_transaction_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    
    status: Mapped[str] = mapped_column(String, default="PROCESSING") # PROCESSING, SUCCEEDED, FAILED
    
    metadata_json: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    idempotency_key: Mapped[str] = mapped_column(String, unique=True, index=True)
    
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    intent = relationship("PaymentIntent", back_populates="attempts")
