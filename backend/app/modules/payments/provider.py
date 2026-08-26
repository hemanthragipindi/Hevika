import uuid
import asyncio
from decimal import Decimal
from typing import Dict, Any

class BasePaymentProvider:
    async def create_payment_intent(self, amount: Decimal, currency: str, return_url: str) -> Dict[str, Any]:
        raise NotImplementedError

    async def verify_payment(self, provider_payment_id: str) -> Dict[str, Any]:
        raise NotImplementedError

    async def initiate_payout(self, amount: Decimal, bank_account_id: str) -> Dict[str, Any]:
        raise NotImplementedError

class MockPaymentProvider(BasePaymentProvider):
    async def create_payment_intent(self, amount: Decimal, currency: str, return_url: str) -> Dict[str, Any]:
        # Simulates creating an order on a payment gateway
        return {
            "provider_order_id": f"mock_order_{uuid.uuid4().hex[:8]}",
            "redirect_url": f"{return_url}?mock_success=true"
        }

    async def verify_payment(self, provider_payment_id: str) -> Dict[str, Any]:
        # Simulates verifying payment status
        return {
            "status": "SUCCEEDED",
            "provider_transaction_id": f"mock_txn_{uuid.uuid4().hex[:8]}"
        }

    async def initiate_payout(self, amount: Decimal, bank_account_id: str) -> Dict[str, Any]:
        # Simulates initiating a payout to a bank account
        return {
            "provider_payout_id": f"mock_payout_{uuid.uuid4().hex[:8]}",
            "status": "PROCESSING"
        }
