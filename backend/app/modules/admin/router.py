import uuid
from typing import List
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
    from app.modules.users.model import UserProfile
    from app.modules.auth.model import User
    async with uow:
        stmt = (
            select(CreditWithdrawal, CreditAccount, UserProfile, User)
            .join(CreditAccount, CreditWithdrawal.credit_account_id == CreditAccount.id)
            .join(UserProfile, CreditAccount.user_id == UserProfile.user_id)
            .join(User, CreditAccount.user_id == User.id)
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
                "reference_id": w.reference_id
            } for w, a, p, u in rows
        ]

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
