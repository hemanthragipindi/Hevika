import uuid
from decimal import Decimal
from typing import List
from datetime import datetime

from app.db.unit_of_work import UnitOfWork
from app.core.exceptions import NotFoundException, ValidationException
from app.modules.payments.model import PaymentIntent, PaymentAttempt
from app.modules.payments.schemas import AddMoneyIntentRequest, WithdrawIntentRequest
from app.modules.payments.provider import MockPaymentProvider
from app.modules.wallet.service import WalletService

class PaymentService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow
        self.provider = MockPaymentProvider()

    async def get_intent(self, intent_id: uuid.UUID, user_id: uuid.UUID) -> PaymentIntent:
        async with self.uow:
            intent = await self.uow.payment_intents.get_by_id(intent_id)
            if not intent or intent.user_id != user_id:
                raise NotFoundException("Payment Intent not found")
            return intent

    async def initiate_add_money(self, user_id: uuid.UUID, data: AddMoneyIntentRequest, return_url: str) -> PaymentIntent:
        # Create Intent
        intent = PaymentIntent(
            user_id=user_id,
            amount=data.amount,
            currency=data.currency,
            type="ADD_MONEY",
            status="PROCESSING"
        )
        self.uow.session.add(intent)
        await self.uow.session.flush()

        # Call Provider
        provider_resp = await self.provider.create_payment_intent(data.amount, data.currency, return_url)
        
        # Create Attempt
        attempt = PaymentAttempt(
            intent_id=intent.id,
            provider="MOCK",
            provider_order_id=provider_resp.get("provider_order_id"),
            status="PROCESSING",
            idempotency_key=f"att_{uuid.uuid4().hex}"
        )
        self.uow.session.add(attempt)
        await self.uow.commit()

        # We return the intent with an attached extra attribute for the redirect URL just for the frontend
        # In a real app this might be in the schema
        intent.redirect_url = provider_resp.get("redirect_url")
        return intent

    async def verify_add_money(self, intent_id: uuid.UUID, user_id: uuid.UUID, provider_payment_id: str) -> PaymentIntent:
        # This acts as the webhook/sync verifier
        async with self.uow:
            intent = await self.uow.payment_intents.get_by_id(intent_id)
            if not intent or intent.user_id != user_id:
                raise NotFoundException("Payment Intent not found")
            
            if intent.status != "PROCESSING":
                raise ValidationException(f"Intent is already {intent.status}")

            provider_resp = await self.provider.verify_payment(provider_payment_id)
            if provider_resp.get("status") == "SUCCEEDED":
                # Find the processing attempt
                # For simplicity, we just grab the first processing attempt
                # and mark it success
                
                # Update intent status
                intent.status = "SUCCEEDED"
                
                # Atomically credit wallet
                wallet_service = WalletService(self.uow)
                await wallet_service.credit_from_payment(
                    user_id=user_id,
                    payment_id=intent.id,
                    amount=intent.amount
                )
                
            else:
                intent.status = "FAILED"
                
            await self.uow.commit()
            await self.uow.session.refresh(intent)
            return intent

    async def initiate_withdraw(self, user_id: uuid.UUID, data: WithdrawIntentRequest) -> PaymentIntent:
        from app.core.config import settings
        
        if data.bank_account_id == "mock_bank_account" and not settings.ENABLE_TEST_PAYMENT_FLOWS:
            raise ValidationException("mock_bank_account is not allowed when test payment flows are disabled.")
            
        # Reserve funds first
        wallet_service = WalletService(self.uow)
        
        # Create intent
        intent = PaymentIntent(
            user_id=user_id,
            amount=data.amount,
            currency=data.currency,
            type="WITHDRAWAL",
            status="PROCESSING"
        )
        self.uow.session.add(intent)
        await self.uow.session.flush()

        # Reserve funds
        await wallet_service.reserve_funds(user_id, data.amount, idempotency_key=f"res_{intent.id}")

        # Call Provider
        provider_resp = await self.provider.initiate_payout(data.amount, data.bank_account_id)
        
        attempt = PaymentAttempt(
            intent_id=intent.id,
            provider="MOCK",
            provider_payment_id=provider_resp.get("provider_payout_id"),
            status="PROCESSING",
            idempotency_key=f"att_{uuid.uuid4().hex}"
        )
        self.uow.session.add(attempt)
        await self.uow.commit()

        # In a mock setup, we might auto-resolve the withdrawal in a background task
        # But we can also expose an endpoint to simulate the webhook.
        return intent

    async def webhook_simulate_withdraw_success(self, intent_id: uuid.UUID) -> None:
        async with self.uow:
            intent = await self.uow.payment_intents.get_by_id(intent_id)
            if not intent or intent.type != "WITHDRAWAL":
                return
            
            if intent.status != "PROCESSING":
                return

            intent.status = "SUCCEEDED"
            wallet_service = WalletService(self.uow)
            await wallet_service.debit_from_reservation(
                user_id=intent.user_id,
                amount=intent.amount,
                idempotency_key=f"deb_{intent.id}",
                tx_type="WITHDRAWAL",
                reference=str(intent.id)
            )
            await self.uow.commit()

    async def webhook_simulate_withdraw_fail(self, intent_id: uuid.UUID) -> None:
        async with self.uow:
            intent = await self.uow.payment_intents.get_by_id(intent_id)
            if not intent or intent.type != "WITHDRAWAL":
                return
            
            if intent.status != "PROCESSING":
                return

            intent.status = "FAILED"
            wallet_service = WalletService(self.uow)
            await wallet_service.release_reservation(
                user_id=intent.user_id,
                amount=intent.amount,
                idempotency_key=f"rel_{intent.id}"
            )
            await self.uow.commit()

    async def create_emi_order(self, user_id: uuid.UUID, data: "CreateEmiOrderRequest"):
        from app.modules.loan_servicing.model import LoanAccount
        
        async with self.uow:
            account = await self.uow.loan_accounts.get(data.loan_account_id)
            if not account or account.user_id != user_id:
                raise NotFoundException("Loan account not found")
            
            if account.status != "ACTIVE":
                raise ValidationException("Cannot create payment order for non-active account")

            # Create Intent
            intent = PaymentIntent(
                user_id=user_id,
                loan_account_id=data.loan_account_id,
                amount=data.amount,
                currency="INR",
                type="EMI_PAYMENT",
                status="PROCESSING"
            )
            self.uow.session.add(intent)
            await self.uow.session.flush()

            # Call Provider to create Order
            # For simplicity, using the mock provider's intent creation as an order creation
            provider_resp = await self.provider.create_payment_intent(data.amount, "INR", "http://localhost:3000/loans")
            
            attempt = PaymentAttempt(
                intent_id=intent.id,
                provider="MOCK",
                provider_order_id=provider_resp.get("provider_order_id"),
                status="PROCESSING",
                idempotency_key=f"att_{uuid.uuid4().hex}"
            )
            self.uow.session.add(attempt)
            await self.uow.commit()

            return {
                "id": intent.id,
                "provider_order_id": provider_resp.get("provider_order_id", f"order_{uuid.uuid4().hex[:14]}"),
                "amount": intent.amount,
                "currency": intent.currency
            }
