import logging
import uuid
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.exc import IntegrityError

from app.modules.notifications.model import Notification
from app.modules.notifications.schema import NotificationCreate, NotificationResponse
from app.modules.notifications.ws_manager import manager

logger = logging.getLogger(__name__)


import uuid6
from app.modules.notifications.model import Notification, NotificationOutbox

class NotificationService:
    @staticmethod
    def create_notification(
        db: AsyncSession,
        user_id: uuid.UUID,
        type: str,
        title: str,
        message: str,
        entity_type: Optional[str] = None,
        entity_id: Optional[uuid.UUID] = None,
        metadata_data: Optional[dict] = None,
        deduplication_key: Optional[str] = None,
    ) -> Notification:
        """
        Creates a notification in the database along with an outbox event.
        Does NOT commit. It relies on the caller's transaction to commit.
        """
        notif_id = uuid6.uuid7()
        
        db_notif = Notification(
            id=notif_id,
            user_id=user_id,
            type=type,
            title=title,
            message=message,
            entity_type=entity_type,
            entity_id=entity_id,
            metadata_data=metadata_data,
            deduplication_key=deduplication_key,
        )
        db.add(db_notif)
        
        outbox = NotificationOutbox(
            notification_id=notif_id,
            event_type=type,
            payload={
                "title": title,
                "message": message,
                "entity_type": entity_type,
                "entity_id": str(entity_id) if entity_id else None,
                "metadata_data": metadata_data
            }
        )
        db.add(outbox)
        
        # We don't try to catch IntegrityError for dedup here because we don't commit.
        # If dedup fails, the whole transaction will rollback, which might be bad if 
        # it's part of a business transaction.
        # However, deduplication_key is rarely used in these transactional outboxes, 
        # or we should check for its existence before adding.
        
        return db_notif
