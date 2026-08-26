import uuid
from fastapi import APIRouter, Depends, status

from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.api.auth_deps import get_current_user
from app.modules.auth.model import User
from app.modules.eligibility.schemas import EligibilityResponse, EligibilityPreviewRequest
from app.modules.eligibility.service import EligibilityEngine

router = APIRouter(prefix="/eligibility", tags=["Eligibility"])

def get_eligibility_engine(uow: UnitOfWork = Depends(get_uow)) -> EligibilityEngine:
    return EligibilityEngine(uow)

@router.post("/preview", response_model=EligibilityResponse)
async def preview_eligibility(
    request: EligibilityPreviewRequest,
    current_user: User = Depends(get_current_user),
    engine: EligibilityEngine = Depends(get_eligibility_engine)
):
    """
    Evaluate eligibility for the current user against a specific loan product.
    This is a read-only preview endpoint.
    """
    return await engine.evaluate(current_user.id, request.loan_product_id)
