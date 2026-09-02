import httpx
import asyncio
from app.core.config import settings
from app.core.logging import logger

class AlertManager:
    """
    Manages alerting for financial and operational safety.
    Alerts are logged as structured JSON, and optionally sent to a Slack webhook.
    """
    
    @classmethod
    def trigger(cls, level: str, title: str, message: str, context: dict = None):
        """
        Triggers an alert asynchronously.
        Must NOT be awaited inside a financial DB transaction.
        """
        context = context or {}
        
        # Always log the alert with high severity
        alert_payload = {
            "alert_level": level,
            "alert_title": title,
            "alert_message": message,
            "alert_context": context
        }
        
        if level == "CRITICAL":
            logger.critical("FINANCIAL_ALERT", **alert_payload)
        else:
            logger.warning("FINANCIAL_ALERT", **alert_payload)
            
        # Dispatch to Slack if configured
        if settings.SLACK_WEBHOOK_URL:
            # We fire and forget this in the background to avoid blocking the caller
            asyncio.create_task(cls._send_slack(level, title, message, context))
            
    @classmethod
    async def _send_slack(cls, level: str, title: str, message: str, context: dict):
        emoji = "🔴" if level == "CRITICAL" else "🟡"
        
        text = f"{emoji} *{level} ALERT: {title}*\n{message}"
        if context:
            text += f"\n`{context}`"
            
        payload = {"text": text}
        try:
            async with httpx.AsyncClient() as client:
                await client.post(settings.SLACK_WEBHOOK_URL, json=payload, timeout=5.0)
        except Exception as e:
            # If alert dispatch fails, we just log it. The main transaction is unaffected.
            logger.error("Failed to send Slack alert", error=str(e))
