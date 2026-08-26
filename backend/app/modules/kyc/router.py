from typing import List
from fastapi import APIRouter, Depends

from app.db.unit_of_work import UnitOfWork
from app.modules.auth.model import User
from app.api.auth_deps import get_current_user
from app.modules.kyc.schemas import KycRecordResponse, KycVerificationRequest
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

@router.post("/verify", response_model=KycRecordResponse)
async def submit_for_verification(
    request: KycVerificationRequest,
    current_user: User = Depends(get_current_user),
    kyc_service: KycService = Depends(get_kyc_service)
):
    """Submit a document for KYC verification."""
    return await kyc_service.submit_for_verification(current_user.id, request)
