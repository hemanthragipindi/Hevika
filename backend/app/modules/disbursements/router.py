import uuid
from fastapi import APIRouter, Depends
from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.api.auth_deps import get_current_user
from app.modules.auth.model import User
from app.modules.disbursements.schemas import DisbursementResponse
from app.modules.disbursements.service import DisbursementService

router = APIRouter(prefix="/disbursements", tags=["Disbursements"])

def get_service(uow: UnitOfWork = Depends(get_uow)) -> DisbursementService:
    return DisbursementService(uow)

@router.get("/offer/{offer_id}", response_model=DisbursementResponse)
async def get_disbursement(
    offer_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    service: DisbursementService = Depends(get_service)
):
    """
    Get the disbursement status for a specific offer.
    """
    return await service.get_disbursement_by_offer(offer_id, current_user.id)

@router.post("/offer/{offer_id}/disburse", response_model=DisbursementResponse)
async def process_disbursement(
    offer_id: uuid.UUID,
    current_user: User = Depends(get_current_user), # Requires admin in real system
    service: DisbursementService = Depends(get_service)
):
    """
    Trigger disbursement for an accepted offer.
    This creates the Disbursement and atomically activates the LoanAccount and RepaymentSchedule.
    """
    from app.core.config import settings
    from fastapi import HTTPException
    
    if not settings.ENABLE_TEST_PAYMENT_FLOWS:
        raise HTTPException(status_code=403, detail="Test payment flows are disabled in this environment.")
        
    return await service.process_disbursement(offer_id)
