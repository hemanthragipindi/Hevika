import uuid
from typing import Sequence
from sqlalchemy import select, update, delete
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, timezone

from app.modules.notifications.push_token_model import PushToken

class PushTokenRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def get_active_tokens_for_user(self, user_id: uuid.UUID) -> Sequence[PushToken]:
        stmt = select(PushToken).where(
            PushToken.user_id == user_id,
            PushToken.is_active == True
        )
        result = await self.session.execute(stmt)
        return result.scalars().all()

    async def register_token(
        self, 
        user_id: uuid.UUID, 
        token: str, 
        platform: str, 
        device_name: str | None = None,
        device_id: str | None = None,
        app_version: str | None = None
    ) -> PushToken:
        # Check if token exists
        stmt = select(PushToken).where(PushToken.token == token)
        result = await self.session.execute(stmt)
        push_token = result.scalar_one_or_none()

        if push_token:
            # Update existing token
            push_token.user_id = user_id
            push_token.is_active = True
            push_token.last_seen_at = datetime.now(timezone.utc)
            push_token.platform = platform
            push_token.device_name = device_name
            push_token.device_id = device_id
            push_token.app_version = app_version
        else:
            # Create new token
            push_token = PushToken(
                user_id=user_id,
                token=token,
                platform=platform,
                device_name=device_name,
                device_id=device_id,
                app_version=app_version,
                is_active=True,
            )
            self.session.add(push_token)
        
        await self.session.commit()
        await self.session.refresh(push_token)
        return push_token

    async def deactivate_token(self, token: str) -> bool:
        stmt = update(PushToken).where(
            PushToken.token == token
        ).values(
            is_active=False
        )
        result = await self.session.execute(stmt)
        await self.session.commit()
        return result.rowcount > 0

    async def delete_token(self, token: str, user_id: uuid.UUID) -> bool:
        stmt = delete(PushToken).where(
            PushToken.token == token,
            PushToken.user_id == user_id
        )
        result = await self.session.execute(stmt)
        await self.session.commit()
        return result.rowcount > 0
