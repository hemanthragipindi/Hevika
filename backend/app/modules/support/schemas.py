from pydantic import BaseModel
from typing import Optional
import uuid
from datetime import datetime


class CreateTicketRequest(BaseModel):
    subject: str
    message: str
    category: str = "GENERAL"  # GENERAL, ACCOUNT, LOAN, PAYMENT, OTHER
    priority: str = "MEDIUM"   # LOW, MEDIUM, HIGH


class TicketMessageResponse(BaseModel):
    id: uuid.UUID
    sender_type: str
    message: str
    created_at: datetime

    class Config:
        from_attributes = True


class SupportTicketResponse(BaseModel):
    id: uuid.UUID
    subject: str
    status: str
    priority: str
    category: Optional[str] = None
    created_at: datetime
    messages: list[TicketMessageResponse] = []

    class Config:
        from_attributes = True
