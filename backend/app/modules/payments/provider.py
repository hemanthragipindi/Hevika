import uuid
import asyncio
import httpx
import base64
import logging
from decimal import Decimal
from typing import Dict, Any

from app.core.config import settings

logger = logging.getLogger(__name__)

class BasePaymentProvider:
    async def create_payment_intent(self, amount: Decimal, currency: str, return_url: str) -> Dict[str, Any]:
        raise NotImplementedError

    async def verify_payment(self, provider_payment_id: str) -> Dict[str, Any]:
        raise NotImplementedError

    async def initiate_payout(self, amount: Decimal, bank_account_id: str) -> Dict[str, Any]:
        raise NotImplementedError

    async def create_order(self, amount: Decimal, receipt_id: str, notes: Dict[str, str] = None) -> Dict[str, Any]:
        """Create an order for checkout."""
        raise NotImplementedError


class MockPaymentProvider(BasePaymentProvider):
    async def create_payment_intent(self, amount: Decimal, currency: str, return_url: str) -> Dict[str, Any]:
        return {
            "provider_order_id": f"mock_order_{uuid.uuid4().hex[:8]}",
            "redirect_url": f"{return_url}?mock_success=true"
        }

    async def verify_payment(self, provider_payment_id: str) -> Dict[str, Any]:
        return {
            "status": "SUCCEEDED",
            "provider_transaction_id": f"mock_txn_{uuid.uuid4().hex[:8]}"
        }

    async def initiate_payout(self, amount: Decimal, bank_account_id: str) -> Dict[str, Any]:
        return {
            "provider_payout_id": f"mock_payout_{uuid.uuid4().hex[:8]}",
            "status": "PROCESSING"
        }

    async def create_order(self, amount: Decimal, receipt_id: str, notes: Dict[str, str] = None) -> Dict[str, Any]:
        return {
            "order_id": f"mock_order_{uuid.uuid4().hex[:14]}",
            "amount": amount,
            "currency": "INR"
        }


class RazorpayPaymentProvider(BasePaymentProvider):
    def __init__(self, key_id: str, key_secret: str):
        self.key_id = key_id
        self.key_secret = key_secret
        self.base_url = "https://api.razorpay.com/v1"
        auth_str = base64.b64encode(f"{self.key_id}:{self.key_secret}".encode()).decode()
        self.headers = {
            "Authorization": f"Basic {auth_str}",
            "Content-Type": "application/json"
        }

    async def create_order(self, amount: Decimal, receipt_id: str, notes: Dict[str, str] = None) -> Dict[str, Any]:
        from app.core.exceptions import ValidationException
        
        async with httpx.AsyncClient(base_url=self.base_url, timeout=10.0) as client:
            order_payload = {
                "amount": int(amount * 100),  # Amount in paise
                "currency": "INR",
                "receipt": receipt_id,
            }
            if notes:
                order_payload["notes"] = notes

            try:
                order_res = await client.post("/orders", json=order_payload, headers=self.headers)
                order_res.raise_for_status()
                order_data = order_res.json()

                return {
                    "order_id": order_data["id"],
                    "amount": amount,
                    "currency": "INR"
                }
            except httpx.HTTPStatusError as e:
                logger.error(f"Razorpay HTTP error creating order: {e.response.status_code}")
                raise ValidationException(f"Payment provider error: Unable to create order.")
            except httpx.RequestError as e:
                logger.error(f"Razorpay network error creating order: {str(e)}")
                raise ValidationException("Payment provider network error. Please try again.")
            except Exception as e:
                logger.error("Unexpected error creating Razorpay order.")
                raise ValidationException("Unexpected error during payment initialization.")

    # Other methods (create_payment_intent, etc.) can be migrated later if needed.
    # For now, we only move what the audit and instructions explicitly authorized.
    
    async def create_payment_intent(self, amount: Decimal, currency: str, return_url: str) -> Dict[str, Any]:
        raise NotImplementedError("Not yet migrated to RazorpayPaymentProvider")

    async def verify_payment(self, provider_payment_id: str) -> Dict[str, Any]:
        raise NotImplementedError("Not yet migrated to RazorpayPaymentProvider")

    async def initiate_payout(self, amount: Decimal, bank_account_id: str) -> Dict[str, Any]:
        raise NotImplementedError("Payouts are handled by RazorpayXPayoutProvider")


# Global instance
_payment_provider: BasePaymentProvider | None = None

def get_payment_provider() -> BasePaymentProvider:
    global _payment_provider
    if _payment_provider is None:
        if settings.ENABLE_TEST_PAYMENT_FLOWS or not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
            logger.info("Initializing MockPaymentProvider")
            _payment_provider = MockPaymentProvider()
        else:
            logger.info("Initializing RazorpayPaymentProvider")
            _payment_provider = RazorpayPaymentProvider(
                key_id=settings.RAZORPAY_KEY_ID,
                key_secret=settings.RAZORPAY_KEY_SECRET
            )
    return _payment_provider
