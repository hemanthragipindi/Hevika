"""
Razorpay-specific webhook endpoint with HMAC-SHA256 signature verification.

Razorpay signs every webhook POST with:
  X-Razorpay-Signature: hmac_sha256(raw_body, RAZORPAY_WEBHOOK_SECRET)

We verify before any processing. Invalid signatures return 400.
Duplicate events (same razorpay_payment_id) are idempotent — 200 returned,
no business logic re-executed.
"""
import hashlib
import hmac
import json
import logging
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status

from app.core.config import settings
from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.modules.webhooks.service import WebhookEventService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/webhooks/razorpay", tags=["Razorpay Webhooks"])


def _verify_signature(raw_body: bytes, signature: str, secret: str | None = None) -> bool:
    """
    Verify Razorpay HMAC-SHA256 webhook signature.

    Rules:
      - If secret is provided: always verify. Reject on mismatch.
      - If secret is not provided AND test mode is on: allow through
        with a warning (so local dev works without configuring webhooks).
      - If neither: reject.
    """
    if secret is None:
        secret = settings.RAZORPAY_WEBHOOK_SECRET

    if secret:
        # Secret is configured — enforce strictly, even in test mode.
        expected = hmac.new(
            secret.encode("utf-8"),
            raw_body,
            "sha256",
        ).hexdigest()
        return hmac.compare_digest(expected, signature)

    # No secret configured
    if settings.ENABLE_TEST_PAYMENT_FLOWS:
        logger.warning(
            "Webhook secret not set — accepting webhook in test mode. "
            "Set this secret before going to production."
        )
        return True

    # Production with no secret: reject
    logger.error("Webhook secret not configured and not in test mode — rejecting webhook")
    return False


def get_service(uow: UnitOfWork = Depends(get_uow)) -> WebhookEventService:
    return WebhookEventService(uow)


@router.post(
    "/payment",
    status_code=status.HTTP_200_OK,
    summary="Razorpay payment webhook (signature-verified, idempotent)",
)
async def razorpay_payment_webhook(
    request: Request,
    x_razorpay_signature: str = Header(..., alias="X-Razorpay-Signature"),
    x_razorpay_event_id: str = Header(None, alias="X-Razorpay-Event-Id"),
    service: WebhookEventService = Depends(get_service),
):
    """
    Receives Razorpay standard payments webhooks. (payment.captured, payment.failed, etc.).

    Security:
      - Verifies HMAC-SHA256 signature before any processing.
      - Invalid signatures → 400 Bad Request (no info leaked).

    Idempotency:
      - Duplicate events with the same razorpay_payment_id are a no-op.
      - DB unique constraint on (provider, event_id) is the final guard.
    """
    raw_body = await request.body()

    # 1. Verify signature — reject before parsing body
    if not _verify_signature(raw_body, x_razorpay_signature):
        logger.warning("Razorpay webhook: invalid signature rejected")
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    # 2. Parse
    try:
        payload: dict[str, Any] = json.loads(raw_body)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JSON body")

    event_type = payload.get("event", "unknown")
    payment_entity = payload.get("payload", {}).get("payment", {}).get("entity", {})
    payment_id = payment_entity.get("id")

    if not payment_id:
        raise HTTPException(status_code=400, detail="Missing payment ID in payload")

    if not x_razorpay_event_id:
        x_razorpay_event_id = f"{event_type}_{payment_id}"

    # 3. Idempotent ingest → process
    event = await service.ingest(
        provider="RAZORPAY",
        event_id=x_razorpay_event_id,
        event_type=event_type,
        payload=payload,
    )
    event = await service.process_event(event)
    return {"status": "ok", "event_id": str(event.id)}


@router.post(
    "/payout",
    status_code=status.HTTP_200_OK,
    summary="RazorpayX payout webhook (signature-verified, idempotent)",
)
async def razorpay_payout_webhook(
    request: Request,
    x_razorpay_signature: str = Header(..., alias="X-Razorpay-Signature"),
    x_razorpay_event_id: str = Header(None, alias="X-Razorpay-Event-Id"),
    service: WebhookEventService = Depends(get_service),
):
    """
    Receives RazorpayX payout events (payout.processed, payout.failed, payout.reversed).

    Failure/Reversal handling:
      - payout.failed → Disbursement.status = FAILED, credit NOT updated.
      - payout.reversed → Disbursement.status = REVERSED, credit NOT updated.
      - No false financial update on failure paths.
    """
    raw_body = await request.body()

    if not _verify_signature(raw_body, x_razorpay_signature, secret=settings.RAZORPAYX_WEBHOOK_SECRET):
        logger.warning("RazorpayX payout webhook: invalid signature rejected")
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    try:
        payload: dict[str, Any] = json.loads(raw_body)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JSON body")

    event_type = payload.get("event", "unknown")
    payout_entity = payload.get("payload", {}).get("payout", {}).get("entity", {})
    payout_id = payout_entity.get("id")
    payout_reference = payout_entity.get("reference_id") or payout_id

    if not payout_id:
        raise HTTPException(status_code=400, detail="Missing payout ID in payload")

    if not x_razorpay_event_id:
        x_razorpay_event_id = f"{event_type}_{payout_id}"

    event = await service.ingest(
        provider="RAZORPAYX",
        event_id=x_razorpay_event_id,
        event_type=event_type,
        payload=payload,
    )
    event = await service.process_event(event)
    return {"status": "ok", "event_id": str(event.id)}

@router.post(
    "/bank-validation",
    status_code=status.HTTP_200_OK,
    summary="Razorpay Bank Validation webhook",
)
async def razorpay_bank_validation_webhook(
    request: Request,
    x_razorpay_signature: str = Header(..., alias="X-Razorpay-Signature"),
    x_razorpay_event_id: str = Header(None, alias="X-Razorpay-Event-Id"),
    service: WebhookEventService = Depends(get_service),
):
    raw_body = await request.body()

    if not _verify_signature(raw_body, x_razorpay_signature, secret=settings.RAZORPAY_WEBHOOK_SECRET):
        logger.warning("Razorpay bank validation webhook: invalid signature rejected")
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    try:
        payload: dict[str, Any] = json.loads(raw_body)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JSON body")

    event_type = payload.get("event", "unknown")
    validation_entity = payload.get("payload", {}).get("fund_account.validation", {}).get("entity", {})
    validation_id = validation_entity.get("id")

    if not validation_id:
        raise HTTPException(status_code=400, detail="Missing validation ID in payload")

    if not x_razorpay_event_id:
        x_razorpay_event_id = f"{event_type}_{validation_id}"

    event = await service.ingest(
        provider="RAZORPAY",
        event_id=x_razorpay_event_id,
        event_type=event_type,
        payload=payload,
    )
    event = await service.process_event(event)
    return {"status": "ok", "event_id": str(event.id)}

