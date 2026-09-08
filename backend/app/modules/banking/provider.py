import httpx
import base64
import uuid
import logging
from typing import Optional
from app.core.config import settings
from app.modules.banking.schemas import BankVerificationResult

logger = logging.getLogger(__name__)

class BaseBankVerificationProvider:
    async def verify_bank_account(self, account_holder_name: str, account_number: str, ifsc: str) -> BankVerificationResult:
        """
        Initiates a bank account verification.
        Returns a BankVerificationResult.
        """
        raise NotImplementedError

class MockBankVerificationProvider(BaseBankVerificationProvider):
    async def verify_bank_account(self, account_holder_name: str, account_number: str, ifsc: str) -> BankVerificationResult:
        # Mock behavior for testing
        if account_number.startswith("9999"): # Fails specifically
            return BankVerificationResult(
                status="FAILED",
                failure_reason="Simulated failure"
            )
        elif account_number.startswith("8888"): # Pending for webhook simulation
            return BankVerificationResult(
                status="PENDING",
                provider_id=f"fav_{uuid.uuid4().hex[:14]}"
            )
        else: # Success
            return BankVerificationResult(
                status="VERIFIED",
                provider_id=f"fav_{uuid.uuid4().hex[:14]}",
                razorpay_fund_account_id=f"fa_{uuid.uuid4().hex[:14]}",
                account_holder_name=account_holder_name
            )

class RazorpayBankVerificationProvider(BaseBankVerificationProvider):
    async def verify_bank_account(self, account_holder_name: str, account_number: str, ifsc: str) -> BankVerificationResult:
        key_id = settings.RAZORPAY_KEY_ID
        key_secret = settings.RAZORPAY_KEY_SECRET
        payout_account = getattr(settings, "RAZORPAYX_ACCOUNT_NUMBER", None)

        if not key_id or not key_secret:
            raise ValueError("Razorpay credentials are not configured")
        if not payout_account:
            raise ValueError("RAZORPAYX_ACCOUNT_NUMBER is not configured")

        auth_str = base64.b64encode(f"{key_id}:{key_secret}".encode()).decode()
        headers = {
            "Authorization": f"Basic {auth_str}",
            "Content-Type": "application/json"
        }

        # Composite Account Validation
        payload = {
            "account_number": payout_account,
            "fund_account": {
                "account_type": "bank_account",
                "bank_account": {
                    "name": account_holder_name,
                    "ifsc": ifsc,
                    "account_number": account_number
                }
            },
            "amount": 100, # INR 1 (100 paise)
            "currency": "INR",
            "notes": {
                "purpose": "Bank Account Verification"
            }
        }

        async with httpx.AsyncClient(base_url="https://api.razorpay.com/v1") as client:
            try:
                res = await client.post("/fund_accounts/validations", json=payload, headers=headers)
                res.raise_for_status()
                data = res.json()
                
                status = data.get("status")
                validation_id = data.get("id")
                fund_account = data.get("fund_account", {})
                fund_account_id = fund_account.get("id")
                
                if status == "completed":
                    results = data.get("results", {})
                    acc_status = results.get("account_status")
                    if acc_status == "active":
                        return BankVerificationResult(
                            status="VERIFIED",
                            provider_id=validation_id,
                            razorpay_fund_account_id=fund_account_id,
                            account_holder_name=results.get("registered_name") or account_holder_name
                        )
                    else:
                        return BankVerificationResult(
                            status="FAILED",
                            provider_id=validation_id,
                            failure_reason=f"Account status: {acc_status}"
                        )
                elif status == "failed" or status == "rejected":
                    return BankVerificationResult(
                        status="FAILED",
                        provider_id=validation_id,
                        failure_reason="Validation failed immediately"
                    )
                else:
                    return BankVerificationResult(
                        status="PENDING",
                        provider_id=validation_id,
                        razorpay_fund_account_id=fund_account_id
                    )

            except httpx.HTTPError as e:
                logger.error(f"Razorpay Account Validation API Error: {str(e)}")
                raise

def get_bank_verification_provider() -> BaseBankVerificationProvider:
    if getattr(settings, "ENABLE_TEST_PAYMENT_FLOWS", False):
        return MockBankVerificationProvider()
    return RazorpayBankVerificationProvider()
