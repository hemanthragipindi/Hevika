import uuid
from typing import Optional, List
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.repository import BaseRepository
from app.modules.documents.model import DocumentType, Document, DocumentVersion, DocumentVerification

class DocumentTypeRepository(BaseRepository[DocumentType]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=DocumentType, session=session)

    async def get_by_code(self, code: str) -> Optional[DocumentType]:
        stmt = select(DocumentType).where(DocumentType.code == code)
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def get_active(self) -> List[DocumentType]:
        stmt = select(DocumentType).where(DocumentType.is_active == True)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

class DocumentRepository(BaseRepository[Document]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=Document, session=session)
    async def get_by_user_id(self, user_id: uuid.UUID) -> List[Document]:
        stmt = select(Document).where(Document.user_id == user_id).options(selectinload(Document.versions))
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

    async def get_by_user_and_type(self, user_id: uuid.UUID, document_type_id: uuid.UUID) -> Optional[Document]:
        stmt = select(Document).where(
            Document.user_id == user_id,
            Document.document_type_id == document_type_id
        )
        result = await self.session.execute(stmt)
        return result.scalars().first()

class DocumentVersionRepository(BaseRepository[DocumentVersion]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=DocumentVersion, session=session)

class DocumentVerificationRepository(BaseRepository[DocumentVerification]):
    def __init__(self, session: AsyncSession):
        super().__init__(model=DocumentVerification, session=session)
