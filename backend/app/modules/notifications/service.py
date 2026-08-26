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


class NotificationService:
    @staticmethod
    async def create_notification(
        db: AsyncSession,
        user_id: uuid.UUID,
        type: str,
        title: str,
        message: str,
        entity_type: Optional[str] = None,
        entity_id: Optional[uuid.UUID] = None,
        metadata_data: Optional[dict] = None,
        deduplication_key: Optional[str] = None,
    ) -> Optional[NotificationResponse]:
        """
        Creates a notification in the database. If successful and not a duplicate,
        it sends it over the WebSocket to the user.
        """
        try:
            # 1. Create DB record
            db_notif = Notification(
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
            await db.commit()
            await db.refresh(db_notif)
            
            # 2. Convert to response schema for WS
            response_schema = NotificationResponse.model_validate(db_notif)
            
            # 3. Deliver via WebSocket
            await manager.send_personal_message(
                message=response_schema.model_dump(mode="json"),
                user_id=user_id
            )
            
            # 4. Deliver via FCM
            try:
                from app.modules.notifications.fcm_service import FCMService
                from app.db.unit_of_work import UnitOfWork
                
                # We need a new session or UOW for the token lookup so we don't interfere with this one,
                # or we could just use a new UOW instance for this operation since we already committed db_notif.
                async with UnitOfWork() as uow:
                    await FCMService.send_to_user(
                        uow=uow,
                        user_id=user_id,
                        notification_id=str(db_notif.id),
                        type=type,
                        entity_type=entity_type,
                        entity_id=entity_id,
                    )
            except Exception as fcm_err:
                logger.error(f"FCM delivery failed internally, but notification exists: {fcm_err}")
            
            return response_schema
            
        except IntegrityError as e:
            # Handle deduplication unique constraint violation safely
            await db.rollback()
            logger.info(f"Duplicate notification ignored for user {user_id}, key: {deduplication_key}")
            return None
        except Exception as e:
            await db.rollback()
            logger.error(f"Failed to create notification: {str(e)}")
            raise
