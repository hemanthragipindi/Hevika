from pydantic import BaseModel
from typing import Any, Dict, Optional
import uuid
from datetime import datetime


class WebhookIngestRequest(BaseModel):
    provider: str
    event_id: str
    event_type: str
    payload: Dict[str, Any]


class WebhookEventResponse(BaseModel):
    id: uuid.UUID
    provider: str
    event_id: str
    event_type: str
    status: str
    retry_count: int
    received_at: datetime
    processed_at: Optional[datetime] = None
    error_message: Optional[str] = None

    model_config = {"from_attributes": True}
