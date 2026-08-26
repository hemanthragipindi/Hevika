import uuid
from typing import List
from fastapi import APIRouter, Depends, status

from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.api.auth_deps import get_current_user, get_current_lender_id
from app.modules.auth.model import User
from app.modules.lender_matching.schemas import LenderResponseRequest, LenderMatchResponse, LoanOfferResponse
from app.modules.lender_matching.offer_service import LoanOfferService

router = APIRouter(prefix="/loan-offers", tags=["Loan Offers"])

def get_offer_service(uow: UnitOfWork = Depends(get_uow)) -> LoanOfferService:
    return LoanOfferService(uow)

@router.post("/match/{match_id}/respond", response_model=LenderMatchResponse)
async def respond_to_match(
    match_id: uuid.UUID,
    data: LenderResponseRequest,
    current_user: User = Depends(get_current_user),
    lender_id: uuid.UUID = Depends(get_current_lender_id),
    service: LoanOfferService = Depends(get_offer_service)
):
    """
    Lender responds to a match (ACCEPT or REJECT).
    If ACCEPT, automatically creates a LoanOffer atomically.
    """
    return await service.respond_to_match(match_id, lender_id, current_user.id, data)

@router.post("/{offer_id}/accept", response_model=LoanOfferResponse)
async def accept_offer(
    offer_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    service: LoanOfferService = Depends(get_offer_service)
):
    """
    Borrower accepts an offer.
    """
    return await service.accept_offer(offer_id, current_user.id)

@router.get("/application/{application_id}", response_model=List[LoanOfferResponse])
async def get_application_offers(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    service: LoanOfferService = Depends(get_offer_service)
):
    """
    Borrower gets all offers for their application.
    """
    return await service.get_application_offers(application_id, current_user.id)
