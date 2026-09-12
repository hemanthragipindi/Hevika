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

class CreditWithdrawRequest(BaseModel):
    amount: Decimal
    bank_account_id: uuid.UUID
    term_id: uuid.UUID
    agreement_document_id: uuid.UUID
    agreement_version: int
    agreement_accepted: bool

class CreditWithdrawResponse(BaseModel):
    id: uuid.UUID
    credit_account_id: uuid.UUID
    amount: Decimal
    platform_commission: Optional[Decimal] = None
    disbursement_amount: Optional[Decimal] = None
    status: str
    bank_account_id: uuid.UUID
    term_id: Optional[uuid.UUID] = None
    interest_rate: Optional[Decimal] = None
    tenure_months: Optional[int] = None
    interest_amount: Optional[Decimal] = None
    total_repayment: Optional[Decimal] = None
    due_date: Optional[datetime] = None
    provider_transaction_id: Optional[str] = None
    payment_screenshot_key: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

class CreditLedgerEntryResponse(BaseModel):
    id: uuid.UUID
    credit_account_id: uuid.UUID
    amount: Decimal
    transaction_type: str
    reference_id: str
    balance_after: Decimal
    created_at: datetime
    
    class Config:
        from_attributes = True

class CreditTermResponse(BaseModel):
    id: uuid.UUID
    tenure_months: int
    interest_rate: Decimal
    status: str
    
    model_config = {"from_attributes": True}

class WithdrawalOptionsResponse(BaseModel):
    available_amounts: list[Decimal]
    allowed_terms: list[CreditTermResponse]

class WithdrawPreviewRequest(BaseModel):
    amount: Decimal
    term_id: uuid.UUID

class WithdrawPreviewResponse(BaseModel):
    amount: Decimal
    platform_commission: Decimal
    disbursement_amount: Decimal
    term_id: uuid.UUID
    interest_rate: Decimal
    tenure_months: int
    interest_amount: Decimal
    total_repayment: Decimal
    due_date: datetime

class GenerateAgreementRequest(BaseModel):
    amount: Decimal
    term_id: uuid.UUID

class GenerateAgreementResponse(BaseModel):
    document_id: uuid.UUID
    version: int
    generated_at: datetime
    file_path: str
    amount: Decimal
    platform_commission: Decimal
    disbursement_amount: Decimal
    term_id: uuid.UUID
    interest_rate: Decimal
    tenure_months: int
    interest_amount: Decimal
    total_repayment: Decimal
    due_date: datetime

class RepaymentResponse(BaseModel):
    id: uuid.UUID
    withdrawal_id: uuid.UUID
    principal_due: Decimal
    interest_due: Decimal
    total_due: Decimal
    principal_paid: Decimal
    interest_paid: Decimal
    total_paid: Decimal
    remaining_principal: Decimal
    remaining_interest: Decimal
    remaining_amount: Decimal
    due_date: datetime
    status: str
    
    class Config:
        from_attributes = True

class RepaymentOrderResponse(BaseModel):
    order_id: str
    amount: Decimal
    currency: str
