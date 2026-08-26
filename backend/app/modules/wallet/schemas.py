import uuid
from decimal import Decimal
from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field

class WalletResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    currency: str
    balance: Decimal
    status: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

class WalletTransactionResponse(BaseModel):
    id: uuid.UUID
    wallet_id: uuid.UUID
    type: str
    entry_type: str
    amount: Decimal
    currency: str
    status: str
    reference: Optional[str]
    idempotency_key: str
    provider: Optional[str]
    provider_transaction_id: Optional[str]
    description: Optional[str]
    metadata_json: Optional[Dict[str, Any]]
    completed_at: Optional[datetime]
    failure_reason: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}

class AddMoneyRequest(BaseModel):
    amount: Decimal = Field(..., gt=0)
    currency: str = "INR"
    payment_method: str
    idempotency_key: str

class WithdrawRequest(BaseModel):
    amount: Decimal = Field(..., gt=0)
    currency: str = "INR"
    bank_account_id: str
    idempotency_key: str
