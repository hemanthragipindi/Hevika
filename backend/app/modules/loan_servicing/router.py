import uuid
from typing import List
from fastapi import APIRouter, Depends
from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.api.auth_deps import get_current_user
from app.modules.auth.model import User
from app.modules.loan_servicing.schemas import LoanAccountResponse, RepaymentScheduleResponse
from app.core.exceptions import NotFoundException

router = APIRouter(prefix="/loan-accounts", tags=["Loan Servicing"])

@router.get("/", response_model=List[LoanAccountResponse])
async def get_my_loan_accounts(
    current_user: User = Depends(get_current_user),
    uow: UnitOfWork = Depends(get_uow)
):
    """
    Borrower gets all their active loan accounts.
    """
    async with uow:
        return await uow.loan_accounts.get_by_user_id(current_user.id)

@router.get("/{account_id}/schedule", response_model=List[RepaymentScheduleResponse])
async def get_repayment_schedule(
    account_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    uow: UnitOfWork = Depends(get_uow)
):
    """
    Borrower views their repayment schedule.
    """
    async with uow:
        account = await uow.loan_accounts.get_by_id(account_id)
        if not account or account.user_id != current_user.id:
            raise NotFoundException("Loan account not found")
        
        return await uow.repayment_schedules.get_by_loan_account_id(account_id)

from pydantic import BaseModel
from decimal import Decimal

class PaymentRequest(BaseModel):
    amount: Decimal
    transaction_reference: str
    payment_method: str = "BANK_TRANSFER"

class RepaymentResponse(BaseModel):
    id: uuid.UUID
    loan_account_id: uuid.UUID
    amount: Decimal
    status: str
    transaction_reference: str
    
    model_config = {"from_attributes": True}

from app.modules.loan_servicing.repayment_service import RepaymentService

def get_repayment_service(uow: UnitOfWork = Depends(get_uow)) -> RepaymentService:
    return RepaymentService(uow)

@router.post("/{account_id}/payments", response_model=RepaymentResponse)
async def process_payment(
    account_id: uuid.UUID,
    data: PaymentRequest,
    current_user: User = Depends(get_current_user),
    service: RepaymentService = Depends(get_repayment_service)
):
    """
    Mock payment webhook/processor.
    Requires idempotency via transaction_reference.
    """
    return await service.process_payment(account_id, data.amount, data.transaction_reference, data.payment_method)
