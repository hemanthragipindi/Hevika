from decimal import Decimal
import uuid
import httpx
import logging
from app.modules.credit.provider import CreditProvider, CreditBureauResult
from app.core.config import settings

logger = logging.getLogger(__name__)

class FinBoxCreditProvider(CreditProvider):
    @property
    def provider_code(self) -> str:
        return "FINBOX"

    async def fetch_credit_profile(self, user_id: uuid.UUID, pan: str, mobile: str, consent_version: str) -> CreditBureauResult:
        if not settings.FINBOX_API_KEY or not settings.FINBOX_BASE_URL:
            # Fallback to avoid breaking if credentials aren't set
            logger.warning("FinBox credentials not configured. Returning PROVIDER_ERROR.")
            return CreditBureauResult(
                result_code="PROVIDER_ERROR",
                raw_data={"error": "FinBox API credentials not configured"}
            )
            
        try:
            # This is a stub implementation representing the FinBox BureauConnect API
            # Since we are not doing a real call yet, this will just return an error
            # when actually executed, but shows the intended HTTP structure.
            async with httpx.AsyncClient() as client:
                headers = {
                    "Authorization": f"Bearer {settings.FINBOX_API_KEY}",
                    "Content-Type": "application/json"
                }
                
                payload = {
                    "pan": pan,
                    "mobile": mobile,
                    "consent": True, # Hardcoded per integration requirements
                    "consent_version": consent_version,
                    "reference_id": str(user_id)
                }
                
                response = await client.post(
                    f"{settings.FINBOX_BASE_URL}/v1/bureau/fetch",
                    json=payload,
                    headers=headers,
                    timeout=30.0
                )
                
                response.raise_for_status()
                data = response.json()
                
                # Normalize FinBox response
                # Assuming FinBox returns {"status": "SUCCESS", "score": 750, ...}
                score = data.get("score")
                if score is not None:
                    return CreditBureauResult(
                        result_code="SUCCESS",
                        bureau_score=score,
                        existing_monthly_emi=Decimal(str(data.get("existing_emi", 0))),
                        total_outstanding_debt=Decimal(str(data.get("total_debt", 0))),
                        raw_data=data
                    )
                else:
                    return CreditBureauResult(
                        result_code="REPORT_UNAVAILABLE",
                        raw_data=data
                    )
                    
        except httpx.HTTPStatusError as e:
            logger.error(f"FinBox HTTP error: {e.response.status_code} - {e.response.text}")
            return CreditBureauResult(
                result_code="PROVIDER_ERROR",
                raw_data={"error": "HTTP_ERROR", "status_code": e.response.status_code, "body": e.response.text}
            )
        except Exception as e:
            logger.exception("FinBox unexpected error")
            return CreditBureauResult(
                result_code="PROVIDER_ERROR",
                raw_data={"error": "INTERNAL_ERROR", "details": str(e)}
            )
