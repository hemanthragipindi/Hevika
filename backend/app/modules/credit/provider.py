import uuid
from decimal import Decimal
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from pydantic import BaseModel

class CreditBureauResult(BaseModel):
    bureau_score: Optional[int]
    bureau_status: str
    existing_monthly_emi: Decimal
    total_outstanding_debt: Decimal
    raw_data: Dict[str, Any]

class CreditProvider(ABC):
    """
    Abstract base class for all credit bureau integrations.
    """
    @abstractmethod
    async def fetch_credit_profile(self, user_id: uuid.UUID, user_data: Dict[str, Any]) -> CreditBureauResult:
        """
        Fetch credit data for a user.
        user_data includes details like PAN, phone number, etc. needed to query the bureau.
        """
        pass
