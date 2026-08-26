import uuid
from typing import List, Optional
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.repository import BaseRepository
from app.modules.webhooks.model import WebhookEvent


class WebhookEventRepository(BaseRepository[WebhookEvent]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=WebhookEvent, session=session)

    async def get_by_provider_event_id(self, provider: str, event_id: str) -> Optional[WebhookEvent]:
        stmt = select(WebhookEvent).where(
            WebhookEvent.provider == provider,
            WebhookEvent.event_id == event_id,
        )
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def get_for_update(self, pk: uuid.UUID) -> Optional[WebhookEvent]:
        """
        Fetch a WebhookEvent with a row-level lock (SELECT ... FOR UPDATE SKIP LOCKED).

        If another worker already holds the lock on this row (i.e., is actively
        processing it), SKIP LOCKED causes this query to return None immediately
        rather than waiting. The caller treats None as "already being handled —
        skip gracefully."

        This prevents two concurrent workers from both reading status = PENDING
        and executing the business handler twice.
        """
        stmt = (
            select(WebhookEvent)
            .where(WebhookEvent.id == pk)
            .with_for_update(skip_locked=True)
        )
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def get_pending(self, limit: int = 50) -> List[WebhookEvent]:
        stmt = (
            select(WebhookEvent)
            .where(WebhookEvent.status == "PENDING")
            .order_by(WebhookEvent.received_at.asc())
            .limit(limit)
        )
        result = await self.session.execute(stmt)
        return list(result.scalars().all())
