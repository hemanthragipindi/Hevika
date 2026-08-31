import uuid
import hashlib
from typing import List, Dict, Any
from fastapi import UploadFile

from app.db.unit_of_work import UnitOfWork
from app.modules.documents.model import Document, DocumentVersion
from app.core.exceptions import NotFoundException, ValidationException
from app.core.s3 import s3_service
from app.modules.documents.schemas import PresignedUrlRequest, PresignedUrlResponse, UploadConfirmRequest

MAX_FILE_SIZE = 10 * 1024 * 1024 # 10 MB
ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "application/pdf"]

class DocumentService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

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
                raise NotFoundException("Document type not found")
            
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
                from sqlalchemy import select, func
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
            presigned_url = s3_service.generate_presigned_put_url(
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
            from sqlalchemy import select
            stmt = select(DocumentVersion).where(
                DocumentVersion.id == request.version_id,
                DocumentVersion.document_id == request.document_id,
                DocumentVersion.uploaded_by == user_id
            )
            result = await self.uow.session.execute(stmt)
            version = result.scalar_one_or_none()
            
            if not version:
                raise NotFoundException("Document version not found")
                
            # Call S3 to verify the file was actually uploaded
            try:
                s3_metadata = s3_service.head_object(version.storage_key)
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
            await self.uow.commit()
            
            await self.uow.session.refresh(document, ["versions"])
            return document


    # Keep for backward compatibility during migration
    async def upload_document(self, user_id: uuid.UUID, document_type_code: str, file: UploadFile) -> Document:
        if file.content_type not in ALLOWED_MIME_TYPES:
            raise ValidationException(f"Invalid file type. Allowed: {ALLOWED_MIME_TYPES}")
        
        # Read file to calculate SHA-256 and check size
        content = await file.read()
        file_size = len(content)
        
        if file_size > MAX_FILE_SIZE:
            raise ValidationException("File too large. Maximum size is 10MB.")
        
        checksum = hashlib.sha256(content).hexdigest()
        
        # MOCK S3 UPLOAD
        storage_provider = "s3_mock"
        storage_key = f"{user_id}/{document_type_code}/{uuid.uuid4()}_{file.filename}"
        
        async with self.uow:
            doc_type = await self.uow.document_types.get_by_code(document_type_code)
            if not doc_type:
                raise NotFoundException("Document type not found")
            
            # Check if document already exists
            document = await self.uow.documents.get_by_user_and_type(user_id, doc_type.id)
            if not document:
                document = Document(
                    user_id=user_id,
                    document_type_id=doc_type.id,
                    status="UPLOADED"
                )
                self.uow.documents.add(document)
                await self.uow.session.flush() # Flush to get document.id
                version_number = 1
            else:
                # Update status
                document.status = "UPLOADED"
                # To calculate version number accurately we should count existing, but for simplicity here we assume we can query it or just increment
                from sqlalchemy import select, func
                stmt = select(func.max(DocumentVersion.version_number)).where(DocumentVersion.document_id == document.id)
                result = await self.uow.session.execute(stmt)
                max_version = result.scalar() or 0
                version_number = max_version + 1

            # Create document version
            version = DocumentVersion(
                document_id=document.id,
                version_number=version_number,
                storage_provider=storage_provider,
                storage_key=storage_key,
                original_filename=file.filename or "unknown",
                mime_type=file.content_type,
                file_size_bytes=file_size,
                checksum=checksum,
                uploaded_by=user_id
            )
            self.uow.document_versions.add(version)
            await self.uow.commit()
            
            # Refresh to get versions if needed
            await self.uow.session.refresh(document, ["versions"])
            return document

    async def get_presigned_view_url(self, document_id: uuid.UUID) -> str:
        from sqlalchemy import select, func
        async with self.uow:
            # Get the latest version of the document
            stmt = select(DocumentVersion).where(DocumentVersion.document_id == document_id).order_by(DocumentVersion.version_number.desc()).limit(1)
            result = await self.uow.session.execute(stmt)
            version = result.scalar_one_or_none()
            
            if not version:
                raise NotFoundException("Document not found")
                
            return s3_service.generate_presigned_get_url(
                storage_key=version.storage_key,
                expires_in=3600
            )
