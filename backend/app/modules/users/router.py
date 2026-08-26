import uuid
from typing import List
from fastapi import APIRouter, Depends

from app.db.unit_of_work import UnitOfWork
from app.modules.auth.model import User
from app.api.auth_deps import get_current_user
from app.modules.users.schemas import (
    UserProfileResponse, UserProfileUpdate,
    UserAddressResponse, UserAddressCreate, UserAddressUpdate,
    UserEmploymentResponse, UserEmploymentCreate, UserEmploymentUpdate,
    UserBankAccountResponse, UserBankAccountCreate
)
from app.modules.users.service import UserService

router = APIRouter(prefix="/users", tags=["Users"])

def get_user_service() -> UserService:
    return UserService(UnitOfWork())

@router.get("/me/profile", response_model=UserProfileResponse)
async def get_my_profile(
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
):
    """Get the current user's identity profile."""
    return await user_service.get_profile(current_user.id)

@router.put("/me/profile", response_model=UserProfileResponse)
async def update_my_profile(
    data: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
):
    """Update the current user's identity profile."""
    return await user_service.update_profile(current_user.id, data)

@router.get("/me/addresses", response_model=List[UserAddressResponse])
async def get_my_addresses(
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
):
    """Get the current user's addresses."""
    return await user_service.get_addresses(current_user.id)

@router.post("/me/addresses", response_model=UserAddressResponse)
async def add_my_address(
    data: UserAddressCreate,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
):
    """Add a new address for the current user."""
    return await user_service.add_address(current_user.id, data)

@router.put("/me/addresses/{address_id}", response_model=UserAddressResponse)
async def update_my_address(
    address_id: uuid.UUID,
    data: UserAddressUpdate,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
):
    """Update an existing address for the current user."""
    return await user_service.update_address(current_user.id, address_id, data)

@router.get("/me/employments", response_model=List[UserEmploymentResponse])
async def get_my_employments(
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
):
    """Get the current user's employment history."""
    return await user_service.get_employments(current_user.id)

@router.post("/me/employments", response_model=UserEmploymentResponse)
async def add_my_employment(
    data: UserEmploymentCreate,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
):
    """Add a new employment record for the current user."""
    return await user_service.add_employment(current_user.id, data)

@router.put("/me/employments/{employment_id}", response_model=UserEmploymentResponse)
async def update_my_employment(
    employment_id: uuid.UUID,
    data: UserEmploymentUpdate,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
):
    """Update an existing employment record for the current user."""
    return await user_service.update_employment(current_user.id, employment_id, data)

@router.get("/me/bank-accounts", response_model=List[UserBankAccountResponse])
async def get_my_bank_accounts(
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
):
    """Get the current user's bank accounts."""
    return await user_service.get_bank_accounts(current_user.id)

@router.post("/me/bank-accounts", response_model=UserBankAccountResponse)
async def add_my_bank_account(
    data: UserBankAccountCreate,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
):
    """Add a new bank account for the current user."""
    return await user_service.add_bank_account(current_user.id, data)
