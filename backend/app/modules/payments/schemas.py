import uuid
from decimal import Decimal
from datetime import datetime
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field

class PaymentAttemptResponse(BaseModel):
    id: uuid.UUID
    provider: str
    provider_order_id: Optional[str]
    provider_payment_id: Optional[str]
    provider_transaction_id: Optional[str]
    status: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

class PaymentIntentResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    wallet_id: Optional[uuid.UUID]
    amount: Decimal
    currency: str
    type: str
    status: str
    created_at: datetime
    updated_at: datetime
    attempts: List[PaymentAttemptResponse] = []

    model_config = {"from_attributes": True}

class AddMoneyIntentRequest(BaseModel):
    amount: Decimal = Field(..., gt=0)
    currency: str = "INR"

class WithdrawIntentRequest(BaseModel):
    amount: Decimal = Field(..., gt=0)
    currency: str = "INR"
    bank_account_id: str

class VerifyPaymentRequest(BaseModel):
    provider_payment_id: str

class CreateEmiOrderRequest(BaseModel):
    loan_account_id: uuid.UUID
    amount: Decimal = Field(..., gt=0)

class CreateEmiOrderResponse(BaseModel):
    id: uuid.UUID
    provider_order_id: str
    amount: Decimal
    currency: str
