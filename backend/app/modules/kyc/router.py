from typing import List
from fastapi import APIRouter, Depends

from app.db.unit_of_work import UnitOfWork
from app.modules.auth.model import User
from app.api.auth_deps import get_current_user
from app.modules.kyc.schemas import KycRecordResponse, KycDocumentRequest
from app.modules.kyc.service import KycService

router = APIRouter(prefix="/kyc", tags=["KYC"])

def get_kyc_service() -> KycService:
    return KycService(UnitOfWork())

@router.get("/me", response_model=List[KycRecordResponse])
async def get_my_kyc(
    current_user: User = Depends(get_current_user),
    kyc_service: KycService = Depends(get_kyc_service)
):
    """Get all KYC records for the current user."""
    return await kyc_service.get_user_kyc_records(current_user.id)

@router.post("/documents", response_model=KycRecordResponse)
async def submit_document(
    request: KycDocumentRequest,
    current_user: User = Depends(get_current_user),
    kyc_service: KycService = Depends(get_kyc_service)
):
    """Upload a document for KYC verification."""
    return await kyc_service.submit_document(current_user.id, request)

@router.post("/submit")
async def submit_kyc(
    current_user: User = Depends(get_current_user),
    kyc_service: KycService = Depends(get_kyc_service)
):
    """Submit the entire KYC package for final review."""
    return await kyc_service.submit_kyc(current_user.id)

@router.delete("/documents/{kyc_type}")
async def remove_document(
    kyc_type: str,
    current_user: User = Depends(get_current_user),
    kyc_service: KycService = Depends(get_kyc_service)
):
    """Remove a document from KYC (transitions to REMOVED status)."""
    return await kyc_service.remove_document(current_user.id, kyc_type)
