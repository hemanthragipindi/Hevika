import logging
from typing import Optional
from app.core.config import settings

logger = logging.getLogger(__name__)

class BaseEmailProvider:
    async def send_email(self, to: str, subject: str, html_body: str, text_body: Optional[str] = None) -> bool:
        """Send an email."""
        raise NotImplementedError()


class MockEmailProvider(BaseEmailProvider):
    async def send_email(self, to: str, subject: str, html_body: str, text_body: Optional[str] = None) -> bool:
        logger.info(f"[MOCK EMAIL] To: {to} | Subject: {subject}")
        logger.info(f"[MOCK EMAIL BODY]\n{text_body or html_body}")
        return True


class ResendEmailProvider(BaseEmailProvider):
    def __init__(self, api_key: str):
        import resend
        self.api_key = api_key
        resend.api_key = self.api_key
        # We can use the default test sender from Resend for development
        self.sender = "onboarding@resend.dev"

    async def send_email(self, to: str, subject: str, html_body: str, text_body: Optional[str] = None) -> bool:
        import resend
        try:
            params = {
                "from": self.sender,
                "to": [to],
                "subject": subject,
                "html": html_body,
            }
            if text_body:
                params["text"] = text_body

            email_response = resend.Emails.send(params)
            logger.info(f"Resend email sent successfully: {email_response}")
            return True
        except Exception as e:
            logger.error(f"Failed to send email via Resend: {str(e)}")
            return False


_email_provider: Optional[BaseEmailProvider] = None

def get_email_provider() -> BaseEmailProvider:
    global _email_provider
    if _email_provider is None:
        if settings.RESEND_API_KEY:
            logger.info("Initializing Resend Email Provider")
            _email_provider = ResendEmailProvider(api_key=settings.RESEND_API_KEY)
        else:
            logger.info("Initializing Mock Email Provider")
            _email_provider = MockEmailProvider()
    return _email_provider
