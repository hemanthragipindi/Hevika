from fastapi import APIRouter, Depends, status
from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.modules.webhooks.service import WebhookEventService
from app.modules.webhooks.schemas import WebhookIngestRequest, WebhookEventResponse

router = APIRouter(prefix="/webhooks", tags=["Webhooks"])


def get_service(uow: UnitOfWork = Depends(get_uow)) -> WebhookEventService:
    return WebhookEventService(uow)


@router.post(
    "/ingest",
    response_model=WebhookEventResponse,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Ingest an inbound webhook event (idempotent)",
)
async def ingest_webhook(
    data: WebhookIngestRequest,
    service: WebhookEventService = Depends(get_service),
):
    """
    Record and process a webhook event.

    The endpoint is idempotent: sending the same (provider, event_id)
    again simply returns the already-stored record and does NOT re-execute
    any business logic.
    """
    event = await service.ingest(
        provider=data.provider,
        event_id=data.event_id,
        event_type=data.event_type,
        payload=data.payload,
    )
    # Process synchronously for now (could be async worker in prod)
    event = await service.process_event(event)
    return event
