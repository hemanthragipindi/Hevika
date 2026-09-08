from decimal import Decimal
import uuid
import asyncio

from app.modules.credit.provider import CreditProvider, CreditBureauResult

class MockCreditBureau(CreditProvider):
    @property
    def provider_code(self) -> str:
        return "MOCK"

    async def fetch_credit_profile(self, user_id: uuid.UUID, pan: str, mobile: str, consent_version: str) -> CreditBureauResult:
        """
        Deterministic synthetic logic for development purposes based on PAN.
        This does not represent actual bureau calculations.
        """
        # Simulate network delay
        await asyncio.sleep(0.5)
        
        # Test hook to force errors or missing data based on PAN value
        if pan.startswith("FAIL"):
            return CreditBureauResult(
                result_code="PROVIDER_ERROR",
                bureau_score=None,
                raw_data={"provider": "MOCK", "error": "Simulated provider failure"}
            )
            
        if pan.startswith("NOINFO"):
            return CreditBureauResult(
                result_code="REPORT_UNAVAILABLE",
                bureau_score=None,
                raw_data={"provider": "MOCK", "note": "Simulated report unavailable"}
            )

        # Synthetic scoring based on first character
        score = 700
        first_char = pan[0].upper() if pan else "Z"
        
        if first_char == "A":
            score = 750
        elif first_char == "B":
            score = 680
        elif first_char == "C":
            score = 620
            
        return CreditBureauResult(
            result_code="SUCCESS",
            bureau_score=score,
            existing_monthly_emi=Decimal('5000'),
            total_outstanding_debt=Decimal('100000'),
            raw_data={
                "provider": "MOCK",
                "note": "Synthetic deterministic score",
                "synthetic_pan": pan
            }
        )
