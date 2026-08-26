import logging
import uuid
from typing import Dict, Any, Optional
from firebase_admin import messaging
from firebase_admin.exceptions import FirebaseError

from app.core.firebase import is_firebase_initialized
from app.db.unit_of_work import UnitOfWork

logger = logging.getLogger(__name__)


class FCMService:
    @staticmethod
    async def send_to_user(
        uow: UnitOfWork,
        user_id: uuid.UUID,
        notification_id: str,
        type: str,
        entity_type: Optional[str] = None,
        entity_id: Optional[uuid.UUID] = None,
    ) -> bool:
        """
        Sends an FCM notification to all active tokens for a user.
        Uses a minimalist payload as per architectural guidelines.
        """
        if not is_firebase_initialized():
            return False

        active_tokens = await uow.push_tokens.get_active_tokens_for_user(user_id)
        if not active_tokens:
            return False

        # Build minimalist payload
        data: Dict[str, str] = {
            "notification_id": str(notification_id),
            "type": type,
        }
        if entity_type:
            data["entity_type"] = entity_type
        if entity_id:
            data["entity_id"] = str(entity_id)

        # Message objects for each token
        messages = [
            messaging.Message(
                data=data,
                token=pt.token
            )
            for pt in active_tokens
        ]

        if not messages:
            return False

        try:
            # SendAll uses batch sending (up to 500 messages)
            # In a real app, if len(messages) > 500, we should chunk it, but usually a user has a few devices
            response = messaging.send_each(messages)
            
            logger.info(f"FCM batch sent for user {user_id}. Success count: {response.success_count}, Failure count: {response.failure_count}")

            # Handle failures, such as unregistered tokens
            if response.failure_count > 0:
                for idx, result in enumerate(response.responses):
                    if not result.success:
                        # e.g., error_code 'NOT_FOUND', 'INVALID_ARGUMENT' or messaging.UnregisteredError
                        # We will deactivate tokens that are no longer valid
                        exception = result.exception
                        if isinstance(exception, messaging.UnregisteredError) or getattr(exception, 'code', None) == 'NOT_FOUND':
                            invalid_token = active_tokens[idx].token
                            logger.info(f"Deactivating invalid FCM token: {invalid_token}")
                            # Start nested transaction/savepoint if needed, or just run query
                            # We can just fire a background deactivate or use the repo directly
                            await uow.push_tokens.deactivate_token(invalid_token)
            
            return response.success_count > 0
            
        except FirebaseError as e:
            logger.error(f"FCM delivery error for user {user_id}: {e}")
            return False
        except Exception as e:
            logger.error(f"Unexpected FCM delivery error for user {user_id}: {e}")
            return False
