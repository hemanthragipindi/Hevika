import uuid
from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel
from decimal import Decimal

class KycApplicationSummaryResponse(BaseModel):
    user_id: uuid.UUID
    email: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    kyc_status: str
    submitted_at: datetime

    model_config = {"from_attributes": True}

class AdminUserSummaryResponse(BaseModel):
    user_id: uuid.UUID
    email: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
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
    email: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    dob: Optional[datetime] = None
    gender: Optional[str] = None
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
    email: Optional[str] = None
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

class AdminWithdrawalResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    user_name: str
    email: Optional[str] = None
    amount: Decimal
    status: str
    created_at: datetime
    reference_id: Optional[str] = None
    
    bank_account_name: Optional[str] = None
    bank_account_number: Optional[str] = None
    bank_ifsc: Optional[str] = None
    bank_name: Optional[str] = None
    payment_screenshot_key: Optional[str] = None
    
    model_config = {"from_attributes": True}

class AdminAuditLogResponse(BaseModel):
    id: uuid.UUID
    admin_user_id: uuid.UUID
    action: str
    resource_type: str
    resource_id: str
    request_id: Optional[str] = None
    reason: Optional[str] = None
    metadata_: Optional[Dict[str, Any]] = None
    timestamp: datetime
    
    model_config = {"from_attributes": True}

class PlatformPaymentSettingsResponse(BaseModel):
    bank_details: Optional[str] = None
    upi_id: Optional[str] = None
    upi_qr_document_id: Optional[str] = None
    platform_commission_rate: Decimal = Decimal("2.00")
    
    model_config = {"from_attributes": True}

class AdminRepaymentResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    user_name: str
    email: Optional[str] = None
    total_due: Decimal
    status: str
    created_at: datetime
    payment_reference_id: Optional[str] = None
    payment_screenshot_key: Optional[str] = None
    
    model_config = {"from_attributes": True}
