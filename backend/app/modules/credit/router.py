from fastapi import APIRouter, Depends, HTTPException, status
from typing import List

from app.api.auth_deps import get_current_user
from app.api.deps import get_uow
from app.db.unit_of_work import UnitOfWork
from app.modules.auth.model import User
from app.core.config import settings
from app.core.exceptions import ValidationException
from sqlalchemy import select

from app.modules.credit.schemas import MockBureauFixtureRequest, CreditAssessmentResponse
from app.modules.credit.service import CreditService
from app.modules.credit.mock_provider import MockCreditBureau
from app.modules.credit.model import MockBureauFixture

router = APIRouter(prefix="/credit", tags=["credit"])
dev_router = APIRouter(prefix="/dev/credit", tags=["dev"])

def get_credit_service(uow: UnitOfWork = Depends(get_uow)) -> CreditService:
    provider = MockCreditBureau(uow)
    return CreditService(uow, provider)

@router.post("/evaluate", response_model=CreditAssessmentResponse)
async def evaluate_credit(
    user: User = Depends(get_current_user),
    service: CreditService = Depends(get_credit_service)
):
    try:
        assessment = await service.evaluate_eligibility(user.id)
        return assessment
    except ValidationException as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/assessment", response_model=CreditAssessmentResponse)
async def get_latest_assessment(
    user: User = Depends(get_current_user),
    service: CreditService = Depends(get_credit_service)
):
    assessment = await service.get_latest_assessment(user.id)
    if not assessment:
        raise HTTPException(status_code=404, detail="No credit assessment found for this user.")
    return assessment

@router.get("/offers")
async def get_offers(
    user: User = Depends(get_current_user),
    service: CreditService = Depends(get_credit_service)
):
    # This will be fully implemented when Loan Products exist
    return {"offers": []}

@dev_router.post("/mock-bureau-pull")
async def set_mock_bureau_fixture(
    fixture_data: MockBureauFixtureRequest,
    user: User = Depends(get_current_user),
    uow: UnitOfWork = Depends(get_uow)
):
    """
    Development ONLY endpoint to explicitly set credit mock data.
    """
    if not settings.ENABLE_TEST_PAYMENT_FLOWS:
        raise HTTPException(status_code=403, detail="Mock endpoints are disabled in this environment.")
    
    async with uow:
        stmt = select(MockBureauFixture).where(MockBureauFixture.user_id == user.id)
        result = await uow.session.execute(stmt)
        fixture = result.scalar_one_or_none()

        if not fixture:
            fixture = MockBureauFixture(user_id=user.id)
            uow.session.add(fixture)
        
        fixture.bureau_score = fixture_data.bureau_score
        fixture.bureau_status = fixture_data.bureau_status
        fixture.monthly_income = fixture_data.monthly_income
        fixture.existing_monthly_emi = fixture_data.existing_monthly_emi
        fixture.total_outstanding_debt = fixture_data.total_outstanding_debt

        await uow.commit()

    return {"status": "success", "message": "Mock bureau fixture updated."}
