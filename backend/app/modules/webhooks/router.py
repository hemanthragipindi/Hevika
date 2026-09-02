from fastapi import APIRouter, Depends, status
from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.modules.webhooks.service import WebhookEventService
from app.modules.webhooks.schemas import WebhookIngestRequest, WebhookEventResponse

router = APIRouter(prefix="/webhooks", tags=["Webhooks"])


def get_service(uow: UnitOfWork = Depends(get_uow)) -> WebhookEventService:
    return WebhookEventService(uow)


import hmac
import hashlib
import json
import logging
from fastapi import Request, HTTPException

logger = logging.getLogger(__name__)

def verify_razorpay_signature(body_bytes: bytes, signature: str, secret: str) -> bool:
    if not secret:
        return False
    expected_mac = hmac.new(secret.encode(), body_bytes, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected_mac, signature)

def extract_event_id(provider: str, payload: dict, request: Request) -> str:
    """
    Extracts the unique event ID from native Razorpay webhooks.
    """
    # 1. Prefer the native header sent by Razorpay
    header_id = request.headers.get("x-razorpay-event-id")
    if header_id:
        return header_id
        
    # 2. Fallback to extracting from the payload entity
    event_type = payload.get("event", "")
    created_at = payload.get("created_at", "0")
    
    if provider == "razorpayx":
        entity_id = payload.get("payload", {}).get("payout", {}).get("entity", {}).get("id")
    else:
        entity_id = payload.get("payload", {}).get("payment", {}).get("entity", {}).get("id")
        
    if entity_id:
        # Fallback: combine entity ID, event type, and creation timestamp
        # This prevents collisions between different events for the same entity
        return f"fallback_{entity_id}_{event_type}_{created_at}"
        
    # 3. If genuinely cannot be obtained, raise error
    raise ValueError(f"Cannot reliably extract event ID for {provider} webhook")


@router.post(
    "/ingest",
    response_model=WebhookEventResponse,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Ingest an inbound webhook event (idempotent)",
)
async def ingest_webhook(
    request: Request,
    service: WebhookEventService = Depends(get_service),
):
    """
    Record and process a webhook event with signature verification.
    """
    body_bytes = await request.body()
    try:
        payload = json.loads(body_bytes)
    except json.JSONDecodeError:
        logger.warning("Malformed JSON in webhook request")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Malformed JSON")

    # Compatibility layer: check if this is our internal structure or native Razorpay
    signature = request.headers.get("x-razorpay-signature")
    provider = payload.get("provider")

    if provider and not payload.get("event"):
        # Legacy internal test format
        from app.core.config import settings
        if not settings.ENABLE_TEST_PAYMENT_FLOWS:
            logger.warning("Test webhook mock format received but ENABLE_TEST_PAYMENT_FLOWS is disabled")
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Test mocks disabled in production")
            
        event_id = payload.get("event_id")
        event_type = payload.get("event_type")
        event_payload = payload.get("payload", {})

        if not event_id or not event_type:
             raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing required fields")
    else:
        # Native Razorpay webhook
        event_type = payload.get("event")
        if not event_type:
            logger.warning("Missing event field in webhook")
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing event field")

        if event_type.startswith("payout."):
            provider = "razorpayx"
            from app.core.config import settings
            secret = settings.RAZORPAYX_WEBHOOK_SECRET
        else:
            provider = "razorpay"
            from app.core.config import settings
            secret = settings.RAZORPAY_WEBHOOK_SECRET

        if not signature:
            logger.warning(f"Missing X-Razorpay-Signature header for provider {provider}")
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing signature")
        
        if not secret:
            logger.error(f"Webhook secret not configured for provider {provider}")
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid signature")

        if not verify_razorpay_signature(body_bytes, signature, secret):
            logger.warning(f"Invalid signature for provider {provider}, event_type {event_type}")
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid signature")

        try:
            event_id = extract_event_id(provider, payload, request)
        except ValueError as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
            
        event_payload = payload

    event = await service.ingest(
        provider=provider,
        event_id=event_id,
        event_type=event_type,
        payload=event_payload,
    )
    
    event = await service.process_event(event)
    return event
