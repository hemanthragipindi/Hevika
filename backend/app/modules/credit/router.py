import uuid
from fastapi import APIRouter, Depends, HTTPException
from typing import Optional

from app.db.unit_of_work import UnitOfWork
from app.api.auth_deps import get_current_user, require_borrower
from app.modules.auth.model import User
from app.modules.credit.schemas import CreditAccountResponse
from app.modules.credit.service import CreditService

router = APIRouter(
    prefix="/credit",
    tags=["Credit"]
)

def get_credit_service() -> CreditService:
    return CreditService(UnitOfWork())

@router.get("/account", response_model=CreditAccountResponse)
async def get_credit_account(
    current_user: User = Depends(require_borrower),
    credit_service: CreditService = Depends(get_credit_service)
):
    """
    Get the borrower's credit account details, including approved limit, 
    outstanding exposure, and available credit.
    """
    account = await credit_service.get_credit_account(current_user.id)
    if not account:
        raise HTTPException(status_code=404, detail="Credit account not found. Please complete KYC and await admin approval.")
    
    # We must explicitly set available_credit because it's a property on the SQLAlchemy model
    # and Pydantic might not serialize it by default if we use from_attributes without care,
    # but with property it should work if it's in the schema. Just to be safe, let's construct it.
    
    return account
