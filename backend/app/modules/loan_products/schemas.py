import uuid
from decimal import Decimal
from typing import Optional, List, Any, Union
from pydantic import BaseModel, Field

class EligibilityRuleCreate(BaseModel):
    code: str
    rule_type: str
    operator: str
    value: Union[dict, list]
    is_active: bool = True

class EligibilityRuleResponse(BaseModel):
    id: uuid.UUID
    code: str
    loan_product_id: uuid.UUID
    rule_type: str
    operator: str
    value: Union[dict, list]
    is_active: bool

    model_config = {"from_attributes": True}

class LoanProductCreate(BaseModel):
    code: str
    category: str
    name: str
    min_amount: Decimal
    max_amount: Decimal
    min_tenure: int
    max_tenure: int
    status: str = "ACTIVE"

class LoanProductResponse(BaseModel):
    id: uuid.UUID
    code: str
    category: str
    name: str
    min_amount: Decimal
    max_amount: Decimal
    min_tenure: int
    max_tenure: int
    status: str

    model_config = {"from_attributes": True}

class LenderProductCreate(BaseModel):
    loan_product_id: uuid.UUID
    is_active: bool = True
    interest_rate_min: Optional[Decimal] = None
    interest_rate_max: Optional[Decimal] = None
    processing_fee_min: Optional[Decimal] = None
    processing_fee_max: Optional[Decimal] = None
    product_metadata: Optional[dict] = None

class LenderProductResponse(BaseModel):
    id: uuid.UUID
    lender_id: uuid.UUID
    loan_product_id: uuid.UUID
    is_active: bool
    interest_rate_min: Optional[Decimal]
    interest_rate_max: Optional[Decimal]
    processing_fee_min: Optional[Decimal]
    processing_fee_max: Optional[Decimal]
    product_metadata: Optional[dict]

    model_config = {"from_attributes": True}
