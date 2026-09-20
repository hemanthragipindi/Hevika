import asyncio
import sys
sys.path.insert(0, '.')
from app.integrations.email.provider import get_email_provider
from app.core.config import settings

async def test_resend():
    provider = get_email_provider()
    # Attempt to send a test email to the configured test email
    to_email = settings.RESEND_TEST_EMAIL or "delivered@resend.dev"
    print(f"Attempting to send test email to {to_email} via {provider.__class__.__name__}")
    
    success = await provider.send_email(
        to=to_email,
        subject="Test from Hevika Local Development",
        html_body="<p>This is a test to verify Resend is working.</p>"
    )
    if success:
        print("Successfully dispatched to Resend!")
    else:
        print("Failed to dispatch to Resend. Check logs.")

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(test_resend())
