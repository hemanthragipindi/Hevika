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

@router.post("/withdraw", response_model=CreditWithdrawResponse)
async def withdraw(
    request: CreditWithdrawRequest,
    req: Request,
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """
    Request a withdrawal (payout) to the user's verified bank account.
    The payout is initiated via the configured PayoutProvider (Mock or RazorpayX)
    inside CreditService.withdraw(). The withdrawal remains in PROCESSING until
    a RazorpayX webhook confirms completion, failure, or reversal.
    """
    try:
        ip_address = req.client.host if req.client else None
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

from app.modules.documents.service import DocumentService
from app.core.s3 import s3_service

@router.get("/withdrawals/{withdrawal_id}/screenshot")
async def get_withdrawal_screenshot(
    withdrawal_id: uuid.UUID,
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """Get a presigned URL to view the payment screenshot for a withdrawal."""
    withdrawal = await credit_service.get_withdrawal(withdrawal_id, current_user.id)
    if not withdrawal or not withdrawal.payment_screenshot_key:
        raise HTTPException(status_code=404, detail="Screenshot not found.")
    
    try:
        doc_id = uuid.UUID(withdrawal.payment_screenshot_key)
        document_service = DocumentService(credit_service.uow, s3_service)
        url, mime_type = await document_service.get_presigned_view_url(doc_id)
        return {"url": url, "mime_type": mime_type}
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))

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
        import traceback
        traceback.print_exc()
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
        url = credit_service.get_agreement_url(document_id)
        return {"url": url}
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

from fastapi import Form, UploadFile, File
from app.modules.documents.service import DocumentService
from app.core.s3 import s3_service

@router.post("/repayments/{repayment_id}/pay-manual", response_model=RepaymentResponse)
async def initiate_manual_repayment(
    repayment_id: uuid.UUID,
    reference_id: str = Form(...),
    screenshot: UploadFile = File(...),
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """Submit manual repayment proof."""
    try:
        # Upload screenshot
        doc_service = DocumentService(UnitOfWork(), s3_service)
        doc = await doc_service.direct_upload(current_user.id, "REPAYMENT_PROOF", screenshot)
        
        # Initiate repayment
        return await credit_service.initiate_manual_repayment(
            repayment_id, current_user.id, reference_id, str(doc.id)
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

from app.modules.admin.schemas import PlatformPaymentSettingsResponse
from app.modules.admin.service import AdminSettingsService

@router.get("/platform/payment-settings", response_model=PlatformPaymentSettingsResponse)
async def get_platform_payment_settings():
    """Get the platform bank details for manual repayments."""
    settings_service = AdminSettingsService(UnitOfWork())
    settings = await settings_service.get_payment_settings()
    if not settings:
        return PlatformPaymentSettingsResponse()
    return settings
