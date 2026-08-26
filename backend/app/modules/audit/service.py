import uuid
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.audit.model import AuditLog


class AuditService:
    """
    Thin helper for writing immutable audit entries.
    Must be called within an active UnitOfWork session so the
    write is part of the same transaction as the business operation.
    """

    def __init__(self, session: AsyncSession):
        self.session = session

    async def log(
        self,
        action: str,
        entity_type: str,
        entity_id: uuid.UUID,
        actor_id: Optional[uuid.UUID] = None,
        actor_role: Optional[str] = None,
        old_values: Optional[dict] = None,
        new_values: Optional[dict] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> AuditLog:
        entry = AuditLog(
            actor_id=actor_id,
            actor_role=actor_role,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            old_values=old_values,
            new_values=new_values,
            ip_address=ip_address,
            user_agent=user_agent,
        )
        self.session.add(entry)
        return entry
