import uuid
from decimal import Decimal
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from pydantic import BaseModel

class CreditBureauResult(BaseModel):
    result_code: str # SUCCESS, PROVIDER_ERROR, REPORT_UNAVAILABLE
    bureau_score: Optional[int] = None
    existing_monthly_emi: Decimal = Decimal("0.00")
    total_outstanding_debt: Decimal = Decimal("0.00")
    raw_data: Dict[str, Any] = {}

class CreditProvider(ABC):
    """
    Abstract base class for all credit bureau integrations.
    """
    @property
    @abstractmethod
    def provider_code(self) -> str:
        pass

    @abstractmethod
    async def fetch_credit_profile(self, user_id: uuid.UUID, pan: str, mobile: str, consent_version: str) -> CreditBureauResult:
        """
        Fetch credit data for a user.
        """
        pass

def get_credit_provider() -> CreditProvider:
    from app.core.config import settings
    
    if settings.CREDIT_PROVIDER.lower() == "finbox":
        from app.modules.credit.finbox_provider import FinBoxCreditProvider
        return FinBoxCreditProvider()
    else:
        from app.modules.credit.mock_provider import MockCreditBureau
        return MockCreditBureau()
