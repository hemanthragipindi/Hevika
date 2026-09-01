import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException

from app.db.unit_of_work import UnitOfWork
from app.api.auth_deps import require_admin, get_current_user
from app.modules.auth.model import User
from app.modules.admin.schemas import (
    KycApplicationSummaryResponse,
    KycApplicationDetailResponse,
    KycDocumentDecisionRequest,
    KycApplicationDecisionRequest
)
from app.modules.admin.service import AdminKycService

router = APIRouter(
    prefix="/admin/kyc",
    tags=["Admin KYC"],
    dependencies=[Depends(require_admin)]
)

def get_admin_kyc_service() -> AdminKycService:
    return AdminKycService(UnitOfWork())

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
    document_service = DocumentService(admin_service.uow)
    try:
        url = await document_service.get_presigned_view_url(document_id)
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
