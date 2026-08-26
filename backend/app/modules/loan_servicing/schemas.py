import uuid
from decimal import Decimal
from datetime import date
from typing import Optional
from pydantic import BaseModel

class LoanAccountResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    offer_id: uuid.UUID
    account_number: str
    status: str
    principal_amount: Decimal
    total_interest_due: Decimal
    outstanding_principal: Decimal
    outstanding_interest: Decimal
    total_amount_due: Decimal
    next_due_date: Optional[date]

    model_config = {"from_attributes": True}

class RepaymentScheduleResponse(BaseModel):
    id: uuid.UUID
    loan_account_id: uuid.UUID
    installment_number: int
    due_date: date
    principal_component: Decimal
    interest_component: Decimal
    total_due: Decimal
    amount_paid: Decimal
    status: str
    paid_date: Optional[date]

    model_config = {"from_attributes": True}
