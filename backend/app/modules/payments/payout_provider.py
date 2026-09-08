import uuid
from decimal import Decimal
from typing import Dict, Any

class BasePayoutProvider:
    async def initiate_payout(self, amount: Decimal, bank_account_id: str, reference_id: str, user_name: str, account_number: str, ifsc: str, razorpay_fund_account_id: str | None = None) -> Dict[str, Any]:
        """
        Initiates a payout to a verified bank account.
        Returns a dictionary containing provider_payout_id, status, and optionally fund_account_id.
        """
        raise NotImplementedError

    async def get_payouts_by_reference(self, reference_id: str) -> Dict[str, Any]:
        """
        Retrieves payouts by the merchant reference_id.
        Returns a dictionary containing count and items.
        """
        raise NotImplementedError

class MockRazorpayXProvider(BasePayoutProvider):
    async def initiate_payout(self, amount: Decimal, bank_account_id: str, reference_id: str, user_name: str, account_number: str, ifsc: str, razorpay_fund_account_id: str | None = None) -> Dict[str, Any]:
        """
        Simulates initiating a RazorpayX payout.
        """
        return {
            "provider_payout_id": f"pout_{uuid.uuid4().hex[:14]}",
            "status": "PROCESSING",
            "reference_id": reference_id,
            "fund_account_id": razorpay_fund_account_id or f"fa_{uuid.uuid4().hex[:14]}"
        }

    async def get_payouts_by_reference(self, reference_id: str) -> Dict[str, Any]:
        """
        Simulates retrieving payouts by reference_id.
        """
        return {
            "count": 0,
            "items": []
        }

class RazorpayXPayoutProvider(BasePayoutProvider):
    async def initiate_payout(self, amount: Decimal, bank_account_id: str, reference_id: str, user_name: str, account_number: str, ifsc: str, razorpay_fund_account_id: str | None = None) -> Dict[str, Any]:
        """
        Real integration with RazorpayX using httpx.
        """
        import httpx
        from app.core.config import settings
        import base64
        import logging
        logger = logging.getLogger(__name__)

        key_id = settings.RAZORPAYX_KEY_ID
        key_secret = settings.RAZORPAYX_KEY_SECRET

        if not key_id or not key_secret:
            raise ValueError("RazorpayX credentials are not configured")
            
        payout_account = getattr(settings, "RAZORPAYX_ACCOUNT_NUMBER", None)
        if not payout_account:
            raise ValueError("RAZORPAYX_ACCOUNT_NUMBER is not configured")

        auth_str = base64.b64encode(f"{key_id}:{key_secret}".encode()).decode()
        headers = {
            "Authorization": f"Basic {auth_str}",
            "Content-Type": "application/json"
        }

        async with httpx.AsyncClient(base_url="https://api.razorpay.com/v1") as client:
            try:
                fund_account_id = razorpay_fund_account_id
                
                if not fund_account_id:
                    # 1. Create Contact
                    contact_payload = {
                        "name": user_name,
                        "type": "customer",
                        "reference_id": str(bank_account_id)
                    }
                    contact_res = await client.post("/contacts", json=contact_payload, headers=headers)
                    contact_res.raise_for_status()
                    contact_id = contact_res.json()["id"]
    
                    # 2. Create Fund Account
                    fund_account_payload = {
                        "contact_id": contact_id,
                        "account_type": "bank_account",
                        "bank_account": {
                            "name": user_name,
                            "ifsc": ifsc,
                            "account_number": account_number
                        }
                    }
                    fund_res = await client.post("/fund_accounts", json=fund_account_payload, headers=headers)
                    fund_res.raise_for_status()
                    fund_account_id = fund_res.json()["id"]

                # 3. Create Payout
                payout_payload = {
                    "account_number": payout_account, # RazorpayX virtual account number
                    "fund_account_id": fund_account_id,
                    "amount": int(amount * 100), # Razorpay uses paise
                    "currency": "INR",
                    "mode": "IMPS",
                    "purpose": "payout",
                    "reference_id": reference_id
                }
                
                payout_res = await client.post("/payouts", json=payout_payload, headers=headers)
                payout_res.raise_for_status()
                payout_data = payout_res.json()

                return {
                    "provider_payout_id": payout_data["id"],
                    "status": "PROCESSING",
                    "reference_id": reference_id,
                    "fund_account_id": fund_account_id
                }

            except httpx.HTTPStatusError as e:
                logger.error(f"Razorpay API Error: {e.response.text}")
                raise Exception(f"Payment provider error: {e.response.status_code}")
            except Exception as e:
                logger.error(f"Razorpay unexpected error: {str(e)}")
                raise

    async def get_payouts_by_reference(self, reference_id: str) -> Dict[str, Any]:
        """
        Retrieves payouts from RazorpayX by reference_id.
        """
        import httpx
        from app.core.config import settings
        import base64
        import logging
        logger = logging.getLogger(__name__)

        key_id = settings.RAZORPAYX_KEY_ID
        key_secret = settings.RAZORPAYX_KEY_SECRET

        if not key_id or not key_secret:
            raise ValueError("RazorpayX credentials are not configured")

        auth_str = base64.b64encode(f"{key_id}:{key_secret}".encode()).decode()
        headers = {
            "Authorization": f"Basic {auth_str}",
            "Content-Type": "application/json"
        }

        async with httpx.AsyncClient(base_url="https://api.razorpay.com/v1") as client:
            try:
                res = await client.get(f"/payouts", params={"reference_id": reference_id}, headers=headers)
                res.raise_for_status()
                return res.json()
            except httpx.HTTPStatusError as e:
                logger.error(f"Razorpay API Error fetching payout: {e.response.text}")
                raise
            except Exception as e:
                logger.error(f"Razorpay unexpected error fetching payout: {str(e)}")
                raise

def get_payout_provider() -> BasePayoutProvider:
    import os
    from app.core.config import settings
    provider_name = getattr(settings, "PAYOUT_PROVIDER", "mock").lower()
    if provider_name == "razorpayx":
        return RazorpayXPayoutProvider()
    return MockRazorpayXProvider()
