import uuid
from decimal import Decimal
from datetime import date
from typing import Optional
from pydantic import BaseModel

class DisbursementResponse(BaseModel):
    id: uuid.UUID
    offer_id: uuid.UUID
    amount: Decimal
    status: str
    expected_date: Optional[date]
    actual_date: Optional[date]
    transaction_reference: Optional[str]

    model_config = {"from_attributes": True}
