import uuid
from typing import Dict, Any
from fastapi import APIRouter, Depends, BackgroundTasks
from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.api.auth_deps import get_current_user
from app.modules.auth.model import User
from app.modules.payments.schemas import (
    PaymentIntentResponse,
    AddMoneyIntentRequest,
    WithdrawIntentRequest,
    VerifyPaymentRequest
)
from app.modules.payments.service import PaymentService
import asyncio

router = APIRouter(prefix="/payments", tags=["Payments"])

def get_service(uow: UnitOfWork = Depends(get_uow)) -> PaymentService:
    return PaymentService(uow)

@router.get("/{intent_id}", response_model=PaymentIntentResponse)
async def get_intent(
    intent_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    service: PaymentService = Depends(get_service)
):
    return await service.get_intent(intent_id, current_user.id)

@router.post("/add-money")
async def add_money(
    data: AddMoneyIntentRequest,
    current_user: User = Depends(get_current_user),
    service: PaymentService = Depends(get_service)
):
    # Returns Dict because we dynamically attach redirect_url
    intent = await service.initiate_add_money(current_user.id, data, return_url="http://localhost:3000/wallet/add-money/verify")
    return {
        "id": intent.id,
        "amount": intent.amount,
        "status": intent.status,
        "redirect_url": getattr(intent, "redirect_url", None)
    }

@router.post("/{intent_id}/verify", response_model=PaymentIntentResponse)
async def verify_add_money(
    intent_id: uuid.UUID,
    data: VerifyPaymentRequest,
    current_user: User = Depends(get_current_user),
    service: PaymentService = Depends(get_service)
):
    return await service.verify_add_money(intent_id, current_user.id, data.provider_payment_id)

@router.post("/withdraw", response_model=PaymentIntentResponse)
async def withdraw(
    data: WithdrawIntentRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    service: PaymentService = Depends(get_service),
    uow: UnitOfWork = Depends(get_uow)
):
    intent = await service.initiate_withdraw(current_user.id, data)
    
    from app.core.config import settings
    if settings.ENABLE_TEST_PAYMENT_FLOWS:
        # Simulate an external webhook completing the withdrawal after 2 seconds
        async def simulate_webhook(intent_id: uuid.UUID):
            await asyncio.sleep(2)
            # We need a new UoW/Session for background task
            from app.db.session import SessionLocal
            async with SessionLocal() as session:
                bg_uow = UnitOfWork(session)
                bg_service = PaymentService(bg_uow)
                await bg_service.webhook_simulate_withdraw_success(intent_id)
                
        background_tasks.add_task(simulate_webhook, intent.id)
    
    return intent

from app.modules.payments.schemas import CreateEmiOrderRequest, CreateEmiOrderResponse

@router.post("/create-emi-order", response_model=CreateEmiOrderResponse)
async def create_emi_order(
    data: CreateEmiOrderRequest,
    current_user: User = Depends(get_current_user),
    service: PaymentService = Depends(get_service)
):
    """Create a Razorpay order for an EMI payment."""
    return await service.create_emi_order(current_user.id, data)
