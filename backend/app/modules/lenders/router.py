import uuid
from typing import List
from fastapi import APIRouter, Depends, status

from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.api.auth_deps import require_permission
from app.modules.lenders.schemas import LenderCreate, LenderResponse, LenderUserCreate, LenderUserResponse, PublicLenderResponse
from app.modules.lenders.service import LenderService

router = APIRouter(prefix="/lenders", tags=["Lenders"])

def get_lender_service(uow: UnitOfWork = Depends(get_uow)) -> LenderService:
    return LenderService(uow)

@router.get("", response_model=List[LenderResponse], dependencies=[Depends(require_permission("ADMIN_LENDER"))])
async def list_lenders(
    service: LenderService = Depends(get_lender_service)
):
    """
    List all lenders. Requires ADMIN_LENDER permission.
    """
    return await service.get_all_lenders()

@router.get("/public", response_model=List[PublicLenderResponse])
async def get_public_lenders(
    service: LenderService = Depends(get_lender_service)
):
    """
    List all active lenders with safe public information.
    """
    return await service.get_public_lenders()

@router.get("/{lender_id}", response_model=LenderResponse, dependencies=[Depends(require_permission("ADMIN_LENDER"))])
async def get_lender(
    lender_id: uuid.UUID,
    service: LenderService = Depends(get_lender_service)
):
    """
    Get a specific lender. Requires ADMIN_LENDER permission.
    """
    return await service.get_lender(lender_id)

@router.post("", response_model=LenderResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_permission("ADMIN_LENDER"))])
async def create_lender(
    data: LenderCreate,
    service: LenderService = Depends(get_lender_service)
):
    """
    Create a new lender. Requires ADMIN_LENDER permission.
    """
    return await service.create_lender(data)

@router.get("/{lender_id}/users", response_model=List[LenderUserResponse], dependencies=[Depends(require_permission("ADMIN_LENDER"))])
async def list_lender_users(
    lender_id: uuid.UUID,
    service: LenderService = Depends(get_lender_service)
):
    """
    List users associated with a lender. Requires ADMIN_LENDER permission.
    """
    return await service.get_lender_users(lender_id)

@router.post("/{lender_id}/users", response_model=LenderUserResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_permission("ADMIN_LENDER"))])
async def add_lender_user(
    lender_id: uuid.UUID,
    data: LenderUserCreate,
    service: LenderService = Depends(get_lender_service)
):
    """
    Associate a user with a lender. Requires ADMIN_LENDER permission.
    """
    return await service.add_lender_user(lender_id, data)
