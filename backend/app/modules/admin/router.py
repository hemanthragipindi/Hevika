import uuid
from typing import List
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException

from app.db.unit_of_work import UnitOfWork
from app.api.auth_deps import require_admin, get_current_user
from app.modules.auth.model import User
from app.modules.admin.schemas import (
    CreditTermCreate, CreditTermResponse, WithdrawalAmountOptionResponse,
    KycApplicationSummaryResponse,
    KycApplicationDetailResponse,
    KycDocumentDecisionRequest,
    KycApplicationDecisionRequest
)
from app.modules.credit.model import CreditWithdrawal
from app.modules.credit.reconciliation import ReconciliationService
from app.modules.admin.service import AdminKycService

def get_uow():
    return UnitOfWork()

router = APIRouter(
    prefix="/admin/kyc",
    tags=["Admin KYC"],
    dependencies=[Depends(require_admin)]
)

def get_admin_kyc_service() -> AdminKycService:
    return AdminKycService(UnitOfWork())

from app.modules.admin.schemas import AdminUserSummaryResponse

@router.get("/users", response_model=List[AdminUserSummaryResponse])
async def list_all_users(
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    """List all registered users."""
    return await admin_service.list_all_users()

@router.get("/applications", response_model=List[KycApplicationSummaryResponse])
async def list_pending_applications(
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    """List all KYC applications that are currently UNDER_REVIEW."""
    return await admin_service.list_pending_applications()

@router.get("/applications/{user_id}", response_model=KycApplicationDetailResponse)
async def get_application_details(
    user_id: uuid.UUID,
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    """Get detailed view of a single user's KYC application."""
    try:
        return await admin_service.get_application_details(user_id)
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.get("/documents/{document_id}/view")
async def view_document(
    document_id: uuid.UUID,
    current_admin: User = Depends(get_current_user),
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    """Get a short-lived presigned URL to view a document securely."""
    from app.modules.documents.service import DocumentService
    from app.core.s3 import s3_service
    document_service = DocumentService(admin_service.uow, s3_service)
    try:
        url, mime_type = await document_service.get_presigned_view_url(document_id)
        return {"url": url}
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.post("/applications/{user_id}/documents/{document_id}/decide")
async def decide_document(
    user_id: uuid.UUID,
    document_id: uuid.UUID,
    request: KycDocumentDecisionRequest,
    current_admin: User = Depends(get_current_user),
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    """Admin decides on an individual document (VERIFIED or REJECTED)."""
    try:
        return await admin_service.decide_document(user_id, document_id, current_admin.id, request)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/applications/{user_id}/decide")
async def decide_application(
    user_id: uuid.UUID,
    request: KycApplicationDecisionRequest,
    current_admin: User = Depends(get_current_user),
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    """Admin decides on the overall application (APPROVED or REJECTED)."""
    try:
        return await admin_service.decide_application(user_id, current_admin.id, request)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

from app.modules.admin.schemas import CreditAccountSummaryResponse, CreditLimitChangeRequest

@router.get("/credit/accounts", response_model=List[CreditAccountSummaryResponse])
async def list_credit_accounts(
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    """List all credit accounts in the system."""
    try:
        return await admin_service.list_credit_accounts()
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/credit/accounts/{account_id}/limit")
async def change_credit_limit(
    account_id: uuid.UUID,
    request: CreditLimitChangeRequest,
    current_admin: User = Depends(get_current_user),
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    """Change the approved credit limit for an account, with audit tracking."""
    try:
        return await admin_service.change_credit_limit(account_id, current_admin.id, request.new_limit, request.reason)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/users/{user_id}/repayments")
async def get_user_repayments(
    user_id: uuid.UUID,
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    """Get all repayments for a specific user."""
    from app.modules.credit.model import Repayment
    from app.modules.credit.service import CreditService
    try:
        credit_service = CreditService(admin_service.uow)
        repayments = await credit_service.get_repayments(user_id)
        return repayments
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

from app.modules.admin.schemas import AdminTransactionResponse

@router.get("/transactions", response_model=List[AdminTransactionResponse])
async def list_transactions(
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    """List all transactions across the system."""
    try:
        return await admin_service.list_all_transactions()
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

from app.modules.admin.schemas import (
    WithdrawalAmountOptionResponse, WithdrawalAmountOptionCreate,
    CreditTermResponse, CreditTermCreate
)

@router.get("/settings/amount-options", response_model=List[WithdrawalAmountOptionResponse])
async def list_amount_options(admin_service: AdminKycService = Depends(get_admin_kyc_service)):
    return await admin_service.list_amount_options()

@router.post("/settings/amount-options", response_model=WithdrawalAmountOptionResponse)
async def create_amount_option(
    request: WithdrawalAmountOptionCreate,
    current_admin: User = Depends(get_current_user),
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    return await admin_service.create_amount_option(current_admin.id, request.amount)

@router.put("/settings/amount-options/{opt_id}/toggle", response_model=WithdrawalAmountOptionResponse)
async def toggle_amount_option(
    opt_id: uuid.UUID,
    current_admin: User = Depends(get_current_user),
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    return await admin_service.toggle_amount_option(current_admin.id, opt_id)

@router.get("/settings/credit-terms", response_model=List[CreditTermResponse])
async def list_credit_terms(admin_service: AdminKycService = Depends(get_admin_kyc_service)):
    return await admin_service.list_credit_terms()

@router.post("/settings/credit-terms", response_model=CreditTermResponse)
async def create_credit_term(
    request: CreditTermCreate,
    current_admin: User = Depends(get_current_user),
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    return await admin_service.create_credit_term(current_admin.id, request.tenure_months, request.interest_rate)

@router.put("/settings/credit-terms/{term_id}/toggle", response_model=CreditTermResponse)
async def toggle_credit_term(
    term_id: uuid.UUID,
    current_admin: User = Depends(get_current_user),
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    return await admin_service.toggle_credit_term(current_admin.id, term_id)

from app.modules.admin.schemas import AdminWithdrawalResponse
from typing import List

@router.get("/withdrawals", response_model=List[AdminWithdrawalResponse])
async def list_withdrawals(
    status: str = None,
    current_admin: User = Depends(get_current_user),
    uow: UnitOfWork = Depends(get_uow),
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    from sqlalchemy import select
    from app.modules.credit.model import CreditWithdrawal, CreditAccount
    from app.modules.users.model import UserProfile, UserBankAccount
    from app.modules.auth.model import User
    from app.core.security import decrypt_bank_account
    
    async with uow:
        stmt = (
            select(CreditWithdrawal, CreditAccount, UserProfile, User, UserBankAccount)
            .join(CreditAccount, CreditWithdrawal.credit_account_id == CreditAccount.id)
            .join(UserProfile, CreditAccount.user_id == UserProfile.user_id)
            .join(User, CreditAccount.user_id == User.id)
            .join(UserBankAccount, CreditWithdrawal.bank_account_id == UserBankAccount.id)
            .order_by(CreditWithdrawal.created_at.desc())
        )
        if status:
            stmt = stmt.where(CreditWithdrawal.status == status)
        res = await uow.session.execute(stmt)
        rows = res.all()
        return [
            {
                "id": w.id,
                "user_id": a.user_id,
                "user_name": f"{p.first_name or ''} {p.last_name or ''}".strip() or "Unknown",
                "email": u.email or "N/A",
                "amount": w.amount,
                "status": w.status,
                "created_at": w.created_at,
                "reference_id": w.reference_id,
                "bank_account_name": bank.account_holder_name,
                "bank_account_number": decrypt_bank_account(bank.account_number_encrypted),
                "bank_ifsc": bank.ifsc_code,
                "bank_name": bank.bank_name,
                "payment_screenshot_key": w.payment_screenshot_key
            } for w, a, p, u, bank in rows
        ]

from fastapi import Form, UploadFile, File
from app.modules.credit.service import CreditService
from app.modules.documents.service import DocumentService
from app.core.s3 import s3_service

@router.post("/withdrawals/{withdrawal_id}/approve")
async def approve_withdrawal(
    withdrawal_id: uuid.UUID,
    reference_id: str = Form(...),
    screenshot: UploadFile = File(...),
    current_admin: User = Depends(get_current_user),
    uow: UnitOfWork = Depends(get_uow)
):
    credit_service = CreditService(uow)
    document_service = DocumentService(uow, s3_service)
    
    try:
        # Upload screenshot
        doc = await document_service.direct_upload(
            user_id=current_admin.id,
            document_type_code="PAYMENT_SCREENSHOT",
            file=screenshot
        )
        screenshot_key = str(doc.id)
        
        await credit_service.approve_manual_withdrawal(
            withdrawal_id=withdrawal_id,
            reference_id=reference_id,
            screenshot_key=screenshot_key,
            admin_id=current_admin.id
        )
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/withdrawals/{withdrawal_id}/reject")
async def reject_withdrawal(
    withdrawal_id: uuid.UUID,
    reason: str = Form(...),
    current_admin: User = Depends(get_current_user),
    uow: UnitOfWork = Depends(get_uow)
):
    credit_service = CreditService(uow)
    try:
        await credit_service.reject_manual_withdrawal(
            withdrawal_id=withdrawal_id,
            reason=reason,
            admin_id=current_admin.id
        )
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/withdrawals/reconcile")
async def reconcile_withdrawals(
    min_age_minutes: int = 5,
    current_admin: User = Depends(get_current_user),
    uow: UnitOfWork = Depends(get_uow),
    admin_service: AdminKycService = Depends(get_admin_kyc_service)
):
    reconciliation_service = ReconciliationService(uow)
    results = await reconciliation_service.reconcile_withdrawals(min_age_minutes)
    
    # Audit log
    from app.modules.admin.model import AdminAuditLog
    from app.core.middleware import request_id_var
    async with uow:
        uow.session.add(AdminAuditLog(
            admin_user_id=current_admin.id,
            action="MANUAL_RECONCILIATION",
            resource_type="System",
            resource_id="reconciliation",
            request_id=request_id_var.get(None),
            metadata_=results
        ))
        await uow.commit()
        
    return results

from app.modules.admin.schemas import AdminAuditLogResponse

@router.get("/audit", response_model=List[AdminAuditLogResponse])
async def list_audit_logs(
    limit: int = 50,
    offset: int = 0,
    current_admin: User = Depends(get_current_user),
    uow: UnitOfWork = Depends(get_uow)
):
    """List admin audit logs, newest first."""
    from sqlalchemy import select
    from app.modules.admin.model import AdminAuditLog
    
    async with uow:
        stmt = (
            select(AdminAuditLog)
            .order_by(AdminAuditLog.timestamp.desc())
            .offset(offset)
            .limit(limit)
        )
        res = await uow.session.execute(stmt)
        return res.scalars().all()
from fastapi import Form, UploadFile, File
from app.modules.documents.service import DocumentService
from app.modules.admin.schemas import PlatformPaymentSettingsResponse, AdminRepaymentResponse
from app.modules.admin.service import AdminSettingsService

def get_admin_settings_service() -> AdminSettingsService:
    return AdminSettingsService(UnitOfWork())

@router.get("/settings/payment", response_model=PlatformPaymentSettingsResponse)
async def get_payment_settings(
    settings_service: AdminSettingsService = Depends(get_admin_settings_service)
):
    settings = await settings_service.get_payment_settings()
    if not settings:
        return PlatformPaymentSettingsResponse()
    return settings

@router.put("/settings/payment", response_model=PlatformPaymentSettingsResponse)
async def update_payment_settings(
    bank_details: str = Form(None),
    upi_id: str = Form(None),
    platform_commission_rate: Decimal = Form(None),
    qr_document: UploadFile = File(None),
    settings_service: AdminSettingsService = Depends(get_admin_settings_service),
    current_admin: User = Depends(get_current_user)
):
    document_id = None
    if qr_document:
        doc_service = DocumentService(UnitOfWork(), s3_service)
        doc = await doc_service.direct_upload(current_admin.id, "PAYMENT_QR", qr_document)
        document_id = str(doc.id)
        
    settings = await settings_service.update_payment_settings(
        current_admin.id, bank_details, upi_id, document_id, platform_commission_rate
    )
    return settings

from app.modules.credit.router import get_credit_service
from app.modules.credit.service import CreditService

@router.get("/repayments", response_model=List[AdminRepaymentResponse])
async def list_processing_repayments(
    credit_service: CreditService = Depends(get_credit_service)
):
    repayments = await credit_service.get_processing_repayments()
    response = []
    for r in repayments:
        response.append(AdminRepaymentResponse(
            id=r.id,
            user_id=r.account.user.id,
            user_name=f"{r.account.user.profile.first_name} {r.account.user.profile.last_name}",
            email=r.account.user.email,
            total_due=r.total_due,
            status=r.status,
            created_at=r.created_at,
            payment_reference_id=r.payment_reference_id,
            payment_screenshot_key=r.payment_screenshot_key
        ))
    return response

@router.post("/repayments/{repayment_id}/approve", response_model=AdminRepaymentResponse)
async def approve_manual_repayment(
    repayment_id: uuid.UUID,
    credit_service: CreditService = Depends(get_credit_service),
    current_admin: User = Depends(get_current_user)
):
    r = await credit_service.approve_manual_repayment(repayment_id, current_admin.id)
    return AdminRepaymentResponse(
        id=r.id,
        user_id=r.account.user.id,
        user_name=f"{r.account.user.profile.first_name} {r.account.user.profile.last_name}",
        email=r.account.user.email,
        total_due=r.total_due,
        status=r.status,
        created_at=r.created_at,
        payment_reference_id=r.payment_reference_id,
        payment_screenshot_key=r.payment_screenshot_key
    )

from pydantic import BaseModel
class RejectRepaymentRequest(BaseModel):
    reason: str

@router.post("/repayments/{repayment_id}/reject", response_model=AdminRepaymentResponse)
async def reject_manual_repayment(
    repayment_id: uuid.UUID,
    request: RejectRepaymentRequest,
    credit_service: CreditService = Depends(get_credit_service),
    current_admin: User = Depends(get_current_user)
):
    r = await credit_service.reject_manual_repayment(repayment_id, current_admin.id, request.reason)
    return AdminRepaymentResponse(
        id=r.id,
        user_id=r.account.user.id,
        user_name=f"{r.account.user.profile.first_name} {r.account.user.profile.last_name}",
        email=r.account.user.email,
        total_due=r.total_due,
        status=r.status,
        created_at=r.created_at,
        payment_reference_id=r.payment_reference_id,
        payment_screenshot_key=r.payment_screenshot_key
    )

from fastapi.responses import StreamingResponse
import io

@router.get("/repayments/{repayment_id}/screenshot")
async def get_repayment_screenshot(
    repayment_id: uuid.UUID,
    credit_service: CreditService = Depends(get_credit_service)
):
    from app.modules.documents.service import get_document_service
    # We can fetch the repayment directly (ignoring user_id for admin)
    repayment = None
    async with credit_service.uow as uow:
        from app.modules.credit.model import Repayment
        from sqlalchemy import select
        stmt = select(Repayment).where(Repayment.id == repayment_id)
        res = await uow.session.execute(stmt)
        repayment = res.scalars().first()
    
    if not repayment or not repayment.payment_screenshot_key:
        raise HTTPException(status_code=404, detail="Screenshot not found")
        
    doc_service = get_document_service()
    doc = await doc_service.get_document_by_id(uuid.UUID(repayment.payment_screenshot_key))
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    storage = doc_service.storage_provider
    data = await storage.get_file(doc.file_key)
    if not data:
        raise HTTPException(status_code=404, detail="File data not found")
        
    return StreamingResponse(
        io.BytesIO(data), 
        media_type=doc.mime_type
    )
