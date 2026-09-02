import uuid
from fastapi import APIRouter, Depends, HTTPException
from typing import Optional

from app.db.unit_of_work import UnitOfWork
from app.api.auth_deps import get_current_user, require_borrower
from app.modules.auth.model import User
from app.modules.credit.schemas import CreditAccountResponse
from app.modules.credit.service import CreditService

router = APIRouter(
    prefix="/credit",
    tags=["Credit"]
)

def get_credit_service() -> CreditService:
    return CreditService(UnitOfWork())

@router.get("/account", response_model=CreditAccountResponse)
async def get_credit_account(
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """
    Get the borrower's credit account details, including approved limit, 
    outstanding exposure, and available credit.
    """
    account = await credit_service.get_credit_account(current_user.id)
    if not account:
        raise HTTPException(status_code=404, detail="Credit account not found. Please complete KYC and await admin approval.")
    
    # We must explicitly set available_credit because it's a property on the SQLAlchemy model
    # and Pydantic might not serialize it by default if we use from_attributes without care,
    # but with property it should work if it's in the schema. Just to be safe, let's construct it.
    return account

from app.modules.credit.schemas import (
    CreditWithdrawRequest, CreditWithdrawResponse,
    WithdrawalOptionsResponse, WithdrawPreviewRequest, WithdrawPreviewResponse,
    GenerateAgreementRequest, GenerateAgreementResponse
)
from fastapi import Request
import asyncio

@router.post("/withdraw", response_model=CreditWithdrawResponse)
async def withdraw(
    request: CreditWithdrawRequest,
    req: Request,
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """
    Request a withdrawal (payout) to the user's verified bank account.
    """
    try:
        ip_address = req.client.host if req.client else None
        # 1. Initiate withdrawal
        withdrawal = await credit_service.withdraw(
            user_id=current_user.id,
            amount=request.amount,
            bank_account_id=request.bank_account_id,
            term_id=request.term_id,
            agreement_document_id=request.agreement_document_id,
            agreement_version=request.agreement_version,
            agreement_accepted=request.agreement_accepted,
            ip_address=ip_address
        )
        
        # 2. Fire and forget the mock processing task
        # In a real scenario, this would be a Celery task or we'd just wait for Razorpay's webhook
        asyncio.create_task(credit_service.mock_process_withdrawal(withdrawal.id))
        
        return withdrawal
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

from typing import List
from app.modules.credit.schemas import CreditLedgerEntryResponse

@router.get("/transactions", response_model=List[CreditLedgerEntryResponse])
async def get_transactions(
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """Get the borrower's credit ledger entries."""
    return await credit_service.get_transactions(current_user.id)

@router.get("/withdrawals", response_model=List[CreditWithdrawResponse])
async def get_withdrawals(
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """Get the borrower's withdrawal requests."""
    return await credit_service.get_withdrawals(current_user.id)

@router.get("/withdrawal-options", response_model=WithdrawalOptionsResponse)
async def get_withdrawal_options(
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """Get dynamic withdrawal options based on available credit and assigned terms."""
    return await credit_service.get_withdrawal_options(current_user.id)

@router.post("/withdraw/preview", response_model=WithdrawPreviewResponse)
async def preview_withdrawal(
    request: WithdrawPreviewRequest,
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """Preview terms for a withdrawal before creating it."""
    try:
        return await credit_service.preview_withdrawal(
            user_id=current_user.id,
            amount=request.amount,
            term_id=request.term_id
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/withdraw/generate-agreement", response_model=GenerateAgreementResponse)
async def generate_agreement(
    request: GenerateAgreementRequest,
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """Generate a formal PDF agreement for the withdrawal."""
    try:
        return await credit_service.generate_agreement(
            user_id=current_user.id,
            amount=request.amount,
            term_id=request.term_id
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

from fastapi.responses import FileResponse

@router.get("/agreements/{document_id}")
async def get_agreement(
    document_id: uuid.UUID,
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """Download the generated agreement PDF."""
    try:
        file_path = credit_service.get_agreement_path(document_id)
        return FileResponse(
            path=file_path,
            filename=f"agreement_{document_id}.pdf",
            media_type="application/pdf"
        )
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))

from app.modules.credit.schemas import RepaymentResponse, RepaymentOrderResponse

@router.get("/repayments", response_model=List[RepaymentResponse])
async def get_repayments(
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """Get all repayments for the borrower."""
    return await credit_service.get_repayments(current_user.id)

@router.get("/repayments/{repayment_id}", response_model=RepaymentResponse)
async def get_repayment(
    repayment_id: uuid.UUID,
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """Get a specific repayment."""
    repayment = await credit_service.get_repayment(repayment_id, current_user.id)
    if not repayment:
        raise HTTPException(status_code=404, detail="Repayment not found.")
    return repayment

@router.get("/repayments/{repayment_id}/preview", response_model=RepaymentResponse)
async def preview_repayment(
    repayment_id: uuid.UUID,
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """Preview a repayment (currently same as GET, but allows future flexibility)."""
    repayment = await credit_service.get_repayment(repayment_id, current_user.id)
    if not repayment:
        raise HTTPException(status_code=404, detail="Repayment not found.")
    return repayment

@router.post("/repayments/{repayment_id}/create-order", response_model=RepaymentOrderResponse)
async def create_repayment_order(
    repayment_id: uuid.UUID,
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """Create a Razorpay order to pay the remaining amount."""
    try:
        order = await credit_service.create_repayment_order(repayment_id, current_user.id)
        return order
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/repayments/{repayment_id}/verify", response_model=RepaymentResponse)
async def verify_repayment(
    repayment_id: uuid.UUID,
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """Verify the razorpay order server-side manually."""
    try:
        return await credit_service.verify_repayment(repayment_id, current_user.id)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

