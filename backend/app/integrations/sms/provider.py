from abc import ABC, abstractmethod
import httpx
import logging
from app.core.config import settings

logger = logging.getLogger(__name__)

class BaseSMSProvider(ABC):
    @abstractmethod
    async def send_otp_sms(self, phone: str, otp: str) -> bool:
        """
        Sends an OTP via SMS to the specified phone number.
        Returns True if the message was successfully dispatched to the provider.
        """
        pass

class MockSMSProvider(BaseSMSProvider):
    async def send_otp_sms(self, phone: str, otp: str) -> bool:
        # Intentionally removing the raw OTP log from stdout to prevent credential leakage.
        logger.info(f"MockSMSProvider: Dispatched mock OTP to {phone}")
        return True

class MSG91SMSProvider(BaseSMSProvider):
    def __init__(self, auth_key: str, template_id: str):
        self.auth_key = auth_key
        self.template_id = template_id
        # MSG91 v5 OTP endpoint
        self.base_url = "https://control.msg91.com/api/v5/otp"

    async def send_otp_sms(self, phone: str, otp: str) -> bool:
        # MSG91 expects mobile numbers in international format. The user phone should already be normalized.
        # But we strip any '+' just in case as MSG91 usually expects just the digits (e.g. 919999999999).
        normalized_phone = phone.lstrip('+')
        
        headers = {
            "authkey": self.auth_key,
            "Content-Type": "application/json"
        }
        params = {
            "template_id": self.template_id,
            "mobile": normalized_phone,
            "authkey": self.auth_key
        }
        # Define the custom variables matching the MSG91 template placeholders.
        payload = {"otp": otp}

        async with httpx.AsyncClient(timeout=10.0) as client:
            try:
                response = await client.post(self.base_url, headers=headers, params=params, json=payload)
                
                # Check for 4xx/5xx responses
                if response.status_code >= 400 and response.status_code < 500:
                    logger.error(f"MSG91 validation error (4xx): {response.status_code}")
                    return False
                
                if response.status_code >= 500:
                    # Implement a single retry for 5xx errors
                    logger.warning(f"MSG91 returned 5xx error, retrying once...")
                    response = await client.post(self.base_url, headers=headers, params=params, json=payload)
                    if response.status_code >= 400:
                        logger.error(f"MSG91 retry failed: {response.status_code}")
                        return False
                        
                # Check MSG91 success response body format (type="success")
                try:
                    data = response.json()
                    if data.get("type") == "error":
                        logger.error("MSG91 returned error in payload body.")
                        return False
                except Exception:
                    pass
                    
                return True
                
            except httpx.RequestError as e:
                # E.g. connection timeout, connect error. Perform one retry.
                logger.warning(f"Network error dispatching MSG91 OTP: {e}. Retrying once...")
                try:
                    response = await client.post(self.base_url, headers=headers, params=params, json=payload)
                    if response.status_code >= 400:
                        return False
                    return True
                except httpx.RequestError as e2:
                    logger.error(f"Network error on retry dispatching MSG91 OTP.")
                    return False
            except Exception as e:
                logger.error(f"Unexpected error dispatching MSG91 OTP.")
                return False

# Global instance to be initialized
_sms_provider: BaseSMSProvider | None = None

def get_sms_provider() -> BaseSMSProvider:
    global _sms_provider
    if _sms_provider is None:
        if settings.ENVIRONMENT == "test" or not settings.MSG91_AUTH_KEY or not settings.MSG91_OTP_TEMPLATE_ID:
            logger.info("Initializing MockSMSProvider")
            _sms_provider = MockSMSProvider()
        else:
            logger.info("Initializing MSG91SMSProvider")
            _sms_provider = MSG91SMSProvider(
                auth_key=settings.MSG91_AUTH_KEY,
                template_id=settings.MSG91_OTP_TEMPLATE_ID
            )
    return _sms_provider
