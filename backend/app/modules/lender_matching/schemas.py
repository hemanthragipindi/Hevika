import uuid
from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel

class LenderMatchResponse(BaseModel):
    id: uuid.UUID
    application_id: uuid.UUID
    lender_id: uuid.UUID
    lender_product_id: uuid.UUID
    status: str
    matched_at: datetime
    sent_at: Optional[datetime]
    response_at: Optional[datetime]
    rejection_reason: Optional[str]

    model_config = {"from_attributes": True}

from decimal import Decimal

class LenderResponseRequest(BaseModel):
    decision: str  # "ACCEPT" or "REJECT"
    rejection_reason: Optional[str] = None
    
    # Offer details, required if ACCEPT
    loan_amount: Optional[Decimal] = None
    tenure: Optional[int] = None
    interest_rate: Optional[Decimal] = None
    interest_rate_type: Optional[str] = None
    processing_fee: Optional[Decimal] = Decimal("0")
    other_charges: Optional[Decimal] = Decimal("0")

class LoanOfferResponse(BaseModel):
    id: uuid.UUID
    application_id: uuid.UUID
    lender_match_id: uuid.UUID
    lender_id: uuid.UUID
    loan_amount: Decimal
    tenure: int
    interest_rate: Decimal
    interest_rate_type: str
    processing_fee: Decimal
    other_charges: Decimal
    emi: Optional[Decimal]
    status: str
    valid_until: Optional[datetime]

    model_config = {"from_attributes": True}
