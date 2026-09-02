import uuid
from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel
from decimal import Decimal

class KycApplicationSummaryResponse(BaseModel):
    user_id: uuid.UUID
    email: str
    first_name: Optional[str]
    last_name: Optional[str]
    kyc_status: str
    submitted_at: datetime

    model_config = {"from_attributes": True}

class AdminUserSummaryResponse(BaseModel):
    user_id: uuid.UUID
    email: str
    first_name: Optional[str]
    last_name: Optional[str]
    kyc_status: str
    has_credit: bool = False
    created_at: datetime

class AdminTransactionResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    user_name: str
    type: str # WITHDRAWAL or REPAYMENT
    amount: float
    status: str
    created_at: datetime
    reference: Optional[str] = None
    
    model_config = {"from_attributes": True}

class KycDocumentDetail(BaseModel):
    id: uuid.UUID
    kyc_type: str
    status: str
    document_id: Optional[uuid.UUID]
    extracted_data: Optional[Dict[str, Any]]
    match_result: Optional[Dict[str, Any]]
    verified_at: Optional[datetime]
    created_at: datetime
    
    model_config = {"from_attributes": True}

class KycApplicationDetailResponse(BaseModel):
    user_id: uuid.UUID
    email: str
    first_name: Optional[str]
    last_name: Optional[str]
    dob: Optional[datetime]
    gender: Optional[str]
    kyc_status: str
    documents: List[KycDocumentDetail] = []
    
    model_config = {"from_attributes": True}

class KycDocumentDecisionRequest(BaseModel):
    decision: str # VERIFIED or REJECTED
    reason: Optional[str] = None

class KycApplicationDecisionRequest(BaseModel):
    decision: str # APPROVED or REJECTED
    reason: Optional[str] = None
    credit_limit: Optional[Decimal] = None
    term_ids: Optional[List[uuid.UUID]] = None

class CreditAccountSummaryResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: str
    approved_limit: Decimal
    outstanding_exposure: Decimal
    available_credit: Decimal
    status: str
    approved_at: datetime
    
    model_config = {"from_attributes": True}

class CreditLimitChangeRequest(BaseModel):
    new_limit: Decimal
    reason: str

class WithdrawalAmountOptionResponse(BaseModel):
    id: uuid.UUID
    amount: Decimal
    status: str
    
    model_config = {"from_attributes": True}

class WithdrawalAmountOptionCreate(BaseModel):
    amount: Decimal

class CreditTermResponse(BaseModel):
    id: uuid.UUID
    tenure_months: int
    interest_rate: Decimal
    status: str
    
    model_config = {"from_attributes": True}

class CreditTermCreate(BaseModel):
    tenure_months: int
    interest_rate: Decimal

