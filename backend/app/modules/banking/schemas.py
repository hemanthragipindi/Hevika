from pydantic import BaseModel
from typing import Optional

class BankVerificationResult(BaseModel):
    status: str # "VERIFIED", "PENDING", "FAILED"
    provider_id: Optional[str] = None
    razorpay_fund_account_id: Optional[str] = None
    account_holder_name: Optional[str] = None
    failure_reason: Optional[str] = None
