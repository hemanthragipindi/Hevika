import uuid
import asyncio

class MockRazorpayXProvider:
    def __init__(self):
        self.state_override = None  # None, 'processing', 'failed', 'timeout', '400', '422', '500', etc.
        self.call_count = 0
        self.last_reference = None
        self.payout_id = f"pout_{uuid.uuid4().hex[:14]}"

    async def create_payout(self, account_id: uuid.UUID, amount: int, reference_id: str, purpose: str, currency: str = "INR"):
        self.call_count += 1
        self.last_reference = reference_id
        
        if self.state_override == 'timeout':
            await asyncio.sleep(0.1)
            raise Exception("Read timeout from provider")
        elif self.state_override in ['400', '422']:
            raise Exception(f"HTTP {self.state_override}: Invalid parameters")
        elif self.state_override == '500':
            raise Exception("HTTP 500: Internal Server Error")
            
        status = self.state_override if self.state_override in ['processing', 'failed', 'processed'] else 'processing'
        
        return {
            "id": self.payout_id,
            "entity": "payout",
            "fund_account_id": f"fa_{account_id.hex[:14]}",
            "amount": amount,
            "currency": currency,
            "status": status,
            "purpose": purpose,
            "reference_id": reference_id
        }

    async def get_payouts_by_reference(self, reference_id: str):
        self.call_count += 1
        self.last_reference = reference_id
        
        if self.state_override == 'timeout':
            await asyncio.sleep(0.1)
            raise Exception("Read timeout from provider")
        elif self.state_override == '500':
            raise Exception("HTTP 500: Internal Server Error")
        
        if self.state_override == 'not_found':
            return {"entity": "collection", "count": 0, "items": []}
            
        status = self.state_override if self.state_override in ['processing', 'failed', 'processed'] else 'processed'
        
        return {
            "entity": "collection",
            "count": 1,
            "items": [
                {
                    "id": self.payout_id,
                    "entity": "payout",
                    "status": status,
                    "reference_id": reference_id
                }
            ]
        }

class MockRazorpayProvider:
    def __init__(self):
        pass
    # For razorpay, we typically mock the webhook verification or the payment link generation
    def verify_webhook_signature(self, payload_body: bytes, signature: str, secret: str) -> bool:
        if signature == "invalid_sig":
            return False
        return True
