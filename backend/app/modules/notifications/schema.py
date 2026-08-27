from datetime import datetime
from typing import Optional
import uuid
from pydantic import BaseModel, ConfigDict


class NotificationBase(BaseModel):
    type: str
    title: str
    message: str
    entity_type: Optional[str] = None
    entity_id: Optional[uuid.UUID] = None
    metadata_data: Optional[dict] = None
    deduplication_key: Optional[str] = None


class NotificationCreate(NotificationBase):
    user_id: uuid.UUID


class NotificationResponse(NotificationBase):
    id: uuid.UUID
    user_id: uuid.UUID
    is_read: bool
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class WSTicketRequest(BaseModel):
    pass


class WSTicketResponse(BaseModel):
    ticket: str


class UnreadCountResponse(BaseModel):
    count: int

class PushTokenRequest(BaseModel):
    token: str
    platform: str
    device_name: Optional[str] = None
    device_id: Optional[str] = None
    app_version: Optional[str] = None

class PushTokenResponse(BaseModel):
    token: str
    platform: str
    is_active: bool
    created_at: datetime
    last_seen_at: datetime
    
    model_config = ConfigDict(from_attributes=True)
