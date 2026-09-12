import uuid
import hashlib
from typing import List, Dict, Any
from fastapi import UploadFile
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload

from app.db.unit_of_work import UnitOfWork
from app.modules.documents.model import Document, DocumentVersion
from app.core.exceptions import NotFoundException, ValidationException
from app.core.storage import ObjectStorage
from app.modules.documents.schemas import PresignedUrlRequest, PresignedUrlResponse, UploadConfirmRequest

MAX_FILE_SIZE = 10 * 1024 * 1024 # 10 MB
ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "application/pdf"]

class DocumentService:
    def __init__(self, uow: UnitOfWork, storage: ObjectStorage):
        self.uow = uow
        self.storage = storage

    async def get_user_documents(self, user_id: uuid.UUID) -> List[Document]:
        async with self.uow:
            return await self.uow.documents.get_by_user_id(user_id)

    async def get_active_document_types(self):
        async with self.uow:
            return await self.uow.document_types.get_active()

    async def initiate_upload(self, user_id: uuid.UUID, request: PresignedUrlRequest) -> PresignedUrlResponse:
        if request.content_type not in ALLOWED_MIME_TYPES:
            raise ValidationException(f"Invalid file type. Allowed: {ALLOWED_MIME_TYPES}")
        
        if request.file_size_bytes > MAX_FILE_SIZE:
            raise ValidationException("File too large. Maximum size is 10MB.")
            
        async with self.uow:
            doc_type = await self.uow.document_types.get_by_code(request.document_type_code)
            if not doc_type:
                import uuid
                from app.modules.documents.model import DocumentType
                doc_type = DocumentType(id=uuid.uuid4(), code=request.document_type_code, name=f'{request.document_type_code} Document')
                self.uow.document_types.add(doc_type)
                await self.uow.session.flush()
            
            # Check if document already exists
            document = await self.uow.documents.get_by_user_and_type(user_id, doc_type.id)
            if not document:
                document = Document(
                    user_id=user_id,
                    document_type_id=doc_type.id,
                    status="INITIATED"
                )
                self.uow.documents.add(document)
                await self.uow.session.flush() # Flush to get document.id
                version_number = 1
            else:
                document.status = "INITIATED"
                stmt = select(func.max(DocumentVersion.version_number)).where(DocumentVersion.document_id == document.id)
                result = await self.uow.session.execute(stmt)
                max_version = result.scalar() or 0
                version_number = max_version + 1

            # Generate structured S3 key
            version_id = uuid.uuid4()
            storage_key = f"documents/{user_id}/{document.id}/{version_id}/original"
            
            # Create document version as INITIATED (no checksum yet, will get from S3 later if needed, or leave null)
            version = DocumentVersion(
                id=version_id,
                document_id=document.id,
                version_number=version_number,
                storage_provider="s3",
                storage_key=storage_key,
                original_filename=request.filename,
                mime_type=request.content_type,
                file_size_bytes=request.file_size_bytes,
                checksum=None,
                uploaded_by=user_id
            )
            self.uow.document_versions.add(version)
            await self.uow.commit()
            
            # Generate presigned URL
            expires_in = 900 # 15 minutes
            presigned_url = self.storage.generate_presigned_put_url(
                storage_key=storage_key,
                content_type=request.content_type,
                expires_in=expires_in
            )
            
            return PresignedUrlResponse(
                document_id=document.id,
                version_id=version.id,
                storage_key=storage_key,
                presigned_url=presigned_url,
                expires_in=expires_in
            )

    async def confirm_upload(self, user_id: uuid.UUID, request: UploadConfirmRequest) -> Document:
        async with self.uow:
            # Verify the version belongs to the user
            stmt = select(DocumentVersion).where(
                DocumentVersion.id == request.version_id,
                DocumentVersion.document_id == request.document_id,
                DocumentVersion.uploaded_by == user_id
            )
            result = await self.uow.session.execute(stmt)
            version = result.scalar_one_or_none()
            
            if not version:
                raise NotFoundException("Document version not found")
                
            # Call storage provider to verify the file was actually uploaded
            try:
                s3_metadata = self.storage.head_object(version.storage_key)
                s3_size = s3_metadata.get('ContentLength', 0)
                
                # Check size matches what was promised (or at least within limit)
                if s3_size > MAX_FILE_SIZE:
                    raise ValidationException("Uploaded file exceeds maximum allowed size.")
                    
                # Update DB size just in case they uploaded a differently sized file
                version.file_size_bytes = s3_size
                
                # S3 might provide ETag (MD5) or ChecksumSHA256 if configured
                # version.checksum = s3_metadata.get('ETag', '').strip('"')
            except Exception as e:
                raise ValidationException("Failed to verify upload with storage provider.")
            
            # Update Document status
            stmt_doc = select(Document).where(Document.id == request.document_id)
            result_doc = await self.uow.session.execute(stmt_doc)
            document = result_doc.scalar_one()
            
            document.status = "UPLOADED"
            await self.uow.session.flush()
            
            stmt_refresh = select(Document).where(Document.id == document.id).options(selectinload(Document.versions))
            res = await self.uow.session.execute(stmt_refresh)
            return res.scalar_one()




    async def direct_upload(self, user_id: uuid.UUID, document_type_code: str, file: UploadFile) -> Document:
        if file.content_type not in ALLOWED_MIME_TYPES:
            raise ValidationException(f"Invalid file type. Allowed: {ALLOWED_MIME_TYPES}")
            
        file.file.seek(0, 2)
        size = file.file.tell()
        file.file.seek(0)
        
        if size > MAX_FILE_SIZE:
            raise ValidationException("File too large. Maximum size is 10MB.")
            
        async with self.uow:
            doc_type = await self.uow.document_types.get_by_code(document_type_code)
            if not doc_type:
                # Auto-create the document type if missing (e.g. seed wasn't run)
                import uuid
                from app.modules.documents.model import DocumentType
                doc_type = DocumentType(id=uuid.uuid4(), code=document_type_code, name=f'{document_type_code} Document')
                self.uow.document_types.add(doc_type)
                await self.uow.session.flush()
            
            document = await self.uow.documents.get_by_user_and_type(user_id, doc_type.id)
            if not document:
                document = Document(
                    user_id=user_id,
                    document_type_id=doc_type.id,
                    status="UPLOADED"
                )
                self.uow.documents.add(document)
                await self.uow.session.flush()
                version_number = 1
            else:
                document.status = "UPLOADED"
                stmt = select(func.max(DocumentVersion.version_number)).where(DocumentVersion.document_id == document.id)
                result = await self.uow.session.execute(stmt)
                max_version = result.scalar() or 0
                version_number = max_version + 1

            version_id = uuid.uuid4()
            storage_key = f"documents/{user_id}/{document.id}/{version_id}/original"
            
            self.storage.upload_fileobj(file.file, storage_key, file.content_type)
            
            version = DocumentVersion(
                id=version_id,
                document_id=document.id,
                version_number=version_number,
                storage_provider="s3",
                storage_key=storage_key,
                original_filename=file.filename,
                mime_type=file.content_type,
                file_size_bytes=size,
                checksum=None,
                uploaded_by=user_id
            )
            self.uow.document_versions.add(version)
            await self.uow.commit()
            
            stmt_refresh = select(Document).where(Document.id == document.id).options(selectinload(Document.versions))
            res = await self.uow.session.execute(stmt_refresh)
            return res.scalar_one()

    async def get_presigned_view_url(self, document_id: uuid.UUID):
        async with self.uow:
            # Get the latest version of the document
            stmt = select(DocumentVersion).where(DocumentVersion.document_id == document_id).order_by(DocumentVersion.version_number.desc()).limit(1)
            result = await self.uow.session.execute(stmt)
            version = result.scalar_one_or_none()
            
            if not version:
                raise NotFoundException("Document not found")
                
            url = self.storage.generate_presigned_get_url(
                storage_key=version.storage_key,
                expires_in=3600
            )
            return url, version.mime_type

    async def get_presigned_view_url_for_user(self, document_id: uuid.UUID, user_id: uuid.UUID):
        """Get a presigned view URL, strictly ensuring the document belongs to the requesting user."""
        async with self.uow:
            # Check ownership
            stmt = select(Document).where(Document.id == document_id, Document.user_id == user_id)
            result = await self.uow.session.execute(stmt)
            document = result.scalar_one_or_none()
            
            if not document:
                raise NotFoundException("Document not found or access denied")
                
        # Now use the existing method which fetches the latest version
        return await self.get_presigned_view_url(document_id)
