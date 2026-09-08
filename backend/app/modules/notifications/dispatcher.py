import asyncio
import logging
from datetime import datetime, timezone
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import AsyncSessionLocal
from app.db.unit_of_work import UnitOfWork
from app.modules.notifications.model import NotificationOutbox, Notification
from app.modules.notifications.schema import NotificationResponse
from app.modules.notifications.ws_manager import manager
from app.modules.notifications.fcm_service import FCMService

from app.integrations.email.provider import get_email_provider
from app.integrations.email.templates import get_notification_email_template

logger = logging.getLogger(__name__)

class NotificationDispatcher:
    def __init__(self, batch_size: int = 50, poll_interval: float = 5.0):
        self.batch_size = batch_size
        self.poll_interval = poll_interval
        self._running = False
        self._task = None

    def start(self):
        if not self._running:
            self._running = True
            self._task = asyncio.create_task(self._run_loop())
            logger.info("NotificationDispatcher started.")

    def stop(self):
        self._running = False
        if self._task:
            self._task.cancel()
            logger.info("NotificationDispatcher stopped.")

    async def _run_loop(self):
        while self._running:
            try:
                await self.process_outbox()
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Error in NotificationDispatcher loop: {e}")
            
            await asyncio.sleep(self.poll_interval)

    async def process_outbox(self):
        async with AsyncSessionLocal() as session:
            # Fetch pending or failed events that are ready to retry
            now = datetime.now(timezone.utc)
            stmt = (
                select(NotificationOutbox)
                .join(Notification)
                .where(
                    (NotificationOutbox.status == "PENDING") |
                    ((NotificationOutbox.status == "FAILED") & (NotificationOutbox.next_attempt_at <= now))
                )
                .order_by(NotificationOutbox.created_at.asc())
                .limit(self.batch_size)
            )
            result = await session.execute(stmt)
            outbox_events = result.scalars().all()

            for outbox_event in outbox_events:
                await self._process_single_event(session, outbox_event)

    async def _process_single_event(self, session: AsyncSession, outbox_event: NotificationOutbox):
        try:
            # 1. Fetch the actual notification to get user_id and details
            notif = await session.get(Notification, outbox_event.notification_id)
            if not notif:
                outbox_event.status = "FAILED"
                outbox_event.last_error = "Notification record not found"
                await session.commit()
                return

            # 2. Dispatch via WebSocket
            try:
                response_schema = NotificationResponse.model_validate(notif)
                await manager.send_personal_message(
                    message=response_schema.model_dump(mode="json"),
                    user_id=notif.user_id
                )
            except Exception as e:
                logger.error(f"WebSocket dispatch failed for {notif.id}: {e}")
                # We don't fail the outbox completely if WS fails, user might not be connected.

            # 3. Dispatch via FCM
            fcm_success = False
            try:
                # Need UnitOfWork for FCM Service token lookup and User email lookup
                async with UnitOfWork() as uow:
                    fcm_success = await FCMService.send_to_user(
                        uow=uow,
                        user_id=notif.user_id,
                        notification_id=str(notif.id),
                        type=notif.type,
                        entity_type=notif.entity_type,
                        entity_id=notif.entity_id,
                    )
                    
                    # 4. Dispatch via Email (for supported events)
                    user = await uow.users.get(notif.user_id)
                    if user and user.email:
                        subject, html_body, text_body = get_notification_email_template(
                            title=notif.title, 
                            message=notif.message
                        )
                        email_success = await get_email_provider().send_email(
                            to=user.email,
                            subject=subject,
                            html_body=html_body,
                            text_body=text_body
                        )
                        if not email_success:
                            logger.error(f"Email delivery failed for {notif.id}")
                            # We choose not to raise here so that partial delivery (WS/FCM) 
                            # doesn't mark the whole event as FAILED and retry endlessly, 
                            # or we can raise depending on strictness. The prompt said:
                            # "Make sure an email failure does not incorrectly mark the 
                            # underlying loan/payment notification as successfully delivered"
                            # Actually wait! The prompt said "Make sure an email failure does not incorrectly mark the underlying loan/payment notification as successfully delivered." This means if it fails, the event SHOULD be marked as failed so it retries, OR we need to raise an exception so it is caught. Let's raise an Exception.
                            raise Exception("Email dispatch failed")
            except Exception as fcm_err:
                logger.error(f"Delivery failed for {notif.id}: {fcm_err}")
                raise fcm_err # Let it be caught by the outer block and marked as FAILED

            # Mark processed
            outbox_event.status = "PROCESSED"
            outbox_event.processed_at = datetime.now(timezone.utc)
            outbox_event.attempt_count += 1
            await session.commit()

        except Exception as e:
            outbox_event.status = "FAILED"
            outbox_event.last_error = str(e)
            outbox_event.attempt_count += 1
            
            # Simple backoff: 30s, 2m, 10m, etc.
            backoff_seconds = 30 * (4 ** (outbox_event.attempt_count - 1))
            from datetime import timedelta
            outbox_event.next_attempt_at = datetime.now(timezone.utc) + timedelta(seconds=backoff_seconds)
            
            await session.commit()

# Create a singleton instance to be started in the main application lifecycle
dispatcher = NotificationDispatcher()
