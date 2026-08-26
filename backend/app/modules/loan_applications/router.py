import uuid
from typing import List
from fastapi import APIRouter, Depends, status

from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.api.auth_deps import get_current_user
from app.modules.auth.model import User
from app.modules.loan_applications.schemas import (
    LoanApplicationCreate,
    LoanApplicationUpdate,
    LoanApplicationResponse,
    DocumentAttachmentRequest
)
from app.modules.loan_applications.service import LoanApplicationService

router = APIRouter(prefix="/loan-applications", tags=["Loan Applications"])

def get_service(uow: UnitOfWork = Depends(get_uow)) -> LoanApplicationService:
    return LoanApplicationService(uow)


@router.post("", response_model=LoanApplicationResponse, status_code=status.HTTP_201_CREATED)
async def create_application(
    data: LoanApplicationCreate,
    current_user: User = Depends(get_current_user),
    service: LoanApplicationService = Depends(get_service)
):
    """
    Create a new loan application in DRAFT state.
    """
    return await service.create_application(current_user.id, data)


@router.get("", response_model=List[LoanApplicationResponse])
async def list_applications(
    current_user: User = Depends(get_current_user),
    service: LoanApplicationService = Depends(get_service)
):
    """
    List all loan applications for the authenticated user.
    """
    return await service.get_user_applications(current_user.id)


@router.get("/{application_id}", response_model=LoanApplicationResponse)
async def get_application(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    service: LoanApplicationService = Depends(get_service)
):
    """
    Get a specific loan application.
    """
    return await service.get_application(application_id, current_user.id)


@router.put("/{application_id}", response_model=LoanApplicationResponse)
async def update_application(
    application_id: uuid.UUID,
    data: LoanApplicationUpdate,
    current_user: User = Depends(get_current_user),
    service: LoanApplicationService = Depends(get_service)
):
    """
    Update a DRAFT loan application.
    """
    return await service.update_application(application_id, current_user.id, data)


@router.post("/{application_id}/documents", status_code=status.HTTP_204_NO_CONTENT)
async def attach_documents(
    application_id: uuid.UUID,
    data: DocumentAttachmentRequest,
    current_user: User = Depends(get_current_user),
    service: LoanApplicationService = Depends(get_service)
):
    """
    Attach documents to a DRAFT loan application.
    """
    await service.attach_documents(application_id, current_user.id, data)


@router.post("/{application_id}/submit", response_model=LoanApplicationResponse)
async def submit_application(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    service: LoanApplicationService = Depends(get_service)
):
    """
    Submit a loan application. This triggers the EligibilityEngine.
    If ineligible, the application remains in DRAFT and history metadata records the failure.
    If eligible, the status changes to SUBMITTED.
    """
    return await service.submit_application(application_id, current_user.id)


@router.post("/{application_id}/withdraw", response_model=LoanApplicationResponse)
async def withdraw_application(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    service: LoanApplicationService = Depends(get_service)
):
    """
    Withdraw a DRAFT or SUBMITTED loan application.
    """
    return await service.withdraw_application(application_id, current_user.id)
