import uuid
from decimal import Decimal
from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, Field

class LoanApplicationCreate(BaseModel):
    loan_product_id: uuid.UUID
    requested_amount: Decimal
    requested_tenure: int
    purpose: Optional[str] = None

class LoanApplicationUpdate(BaseModel):
    requested_amount: Optional[Decimal] = None
    requested_tenure: Optional[int] = None
    purpose: Optional[str] = None

class LoanApplicationResponse(BaseModel):
    id: uuid.UUID
    application_number: str
    user_id: uuid.UUID
    loan_product_id: uuid.UUID
    requested_amount: Decimal
    requested_tenure: int
    purpose: Optional[str]
    status: str
    submitted_at: Optional[datetime]

    model_config = {"from_attributes": True}

class DocumentAttachmentRequest(BaseModel):
    document_ids: List[uuid.UUID]
