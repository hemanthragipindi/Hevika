from pydantic import BaseModel
from typing import Optional
import uuid
from decimal import Decimal
from datetime import datetime

class CreditAccountResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    approved_limit: Decimal
    outstanding_exposure: Decimal
    available_credit: Decimal
    status: str
    approved_by: uuid.UUID
    approved_at: datetime
    
    class Config:
        from_attributes = True
