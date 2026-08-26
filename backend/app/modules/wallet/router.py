import uuid
from typing import List
from fastapi import APIRouter, Depends
from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.api.auth_deps import get_current_user
from app.modules.auth.model import User
from app.modules.wallet.schemas import (
    WalletResponse,
    WalletTransactionResponse
)
from app.modules.wallet.service import WalletService
from app.core.exceptions import NotFoundException

router = APIRouter(prefix="/wallet", tags=["Wallet"])

def get_service(uow: UnitOfWork = Depends(get_uow)) -> WalletService:
    return WalletService(uow)

@router.get("", response_model=WalletResponse)
async def get_wallet(
    current_user: User = Depends(get_current_user),
    service: WalletService = Depends(get_service)
):
    """
    Get the current user's wallet and balance.
    """
    return await service.get_wallet(current_user.id)

@router.get("/transactions", response_model=List[WalletTransactionResponse])
async def get_transactions(
    current_user: User = Depends(get_current_user),
    service: WalletService = Depends(get_service)
):
    """
    Get the current user's wallet transactions.
    """
    return await service.get_transactions(current_user.id)

@router.get("/transactions/{transaction_id}", response_model=WalletTransactionResponse)
async def get_transaction(
    transaction_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    uow: UnitOfWork = Depends(get_uow)
):
    """
    Get a specific transaction.
    """
    async with uow:
        wallet = await uow.wallets.get_by_user_id(current_user.id)
        if not wallet:
            raise NotFoundException("Wallet not found")
            
        tx = await uow.wallet_transactions.get_by_id(transaction_id)
        if not tx or tx.wallet_id != wallet.id:
            raise NotFoundException("Transaction not found")
        return tx
