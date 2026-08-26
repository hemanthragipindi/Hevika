import uuid
from typing import List
from fastapi import APIRouter, Depends

from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.api.auth_deps import get_current_user, get_current_lender_id
from app.modules.auth.model import User
from app.modules.lender_matching.schemas import LenderMatchResponse
from app.modules.lender_matching.service import LenderMatchingService

router = APIRouter(prefix="/lender-matches", tags=["Lender Matches"])

def get_service(uow: UnitOfWork = Depends(get_uow)) -> LenderMatchingService:
    return LenderMatchingService(uow)

@router.get("/application/{application_id}", response_model=List[LenderMatchResponse])
async def get_application_matches(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    service: LenderMatchingService = Depends(get_service)
):
    """
    Borrower endpoint to view matches for their application.
    """
    return await service.get_by_application(application_id, current_user.id)

@router.get("/lender", response_model=List[LenderMatchResponse])
async def get_lender_matches(
    lender_id: uuid.UUID = Depends(get_current_lender_id),
    service: LenderMatchingService = Depends(get_service)
):
    """
    Lender endpoint to view matches assigned to them.
    Protected by current_lender_id logic.
    """
    return await service.get_by_lender(lender_id)
