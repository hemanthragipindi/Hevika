from fastapi import APIRouter, Depends, status
from app.modules.support.schemas import CreateTicketRequest, SupportTicketResponse
from app.modules.support.service import SupportService
from app.api.dependencies import get_uow
from app.api.auth_deps import get_current_user
from app.db.unit_of_work import UnitOfWork
from app.modules.auth.model import User

router = APIRouter(prefix="/support", tags=["support"])


def get_support_service(uow: UnitOfWork = Depends(get_uow)) -> SupportService:
    return SupportService(uow=uow)


@router.post("/tickets", response_model=SupportTicketResponse, status_code=status.HTTP_201_CREATED)
async def create_ticket(
    req: CreateTicketRequest,
    current_user: User = Depends(get_current_user),
    service: SupportService = Depends(get_support_service),
):
    """Submit a new support ticket / contact form."""
    return await service.create_ticket(current_user.id, req)


@router.get("/tickets", response_model=list[SupportTicketResponse])
async def get_my_tickets(
    current_user: User = Depends(get_current_user),
    service: SupportService = Depends(get_support_service),
):
    """Get all support tickets submitted by the current user."""
    return await service.get_my_tickets(current_user.id)
