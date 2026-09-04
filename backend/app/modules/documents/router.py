from typing import List
from fastapi import APIRouter, Depends, Body

import uuid
from app.db.unit_of_work import UnitOfWork
from app.modules.auth.model import User
from app.api.auth_deps import get_current_user
from app.modules.documents.schemas import (
    DocumentResponse, 
    DocumentTypeResponse,
    PresignedUrlRequest,
    PresignedUrlResponse,
    UploadConfirmRequest
)
from app.modules.documents.service import DocumentService

router = APIRouter(prefix="/documents", tags=["Documents"])

from app.core.s3 import s3_service

def get_document_service() -> DocumentService:
    return DocumentService(UnitOfWork(), s3_service)

@router.get("/types", response_model=List[DocumentTypeResponse])
async def get_document_types(
    document_service: DocumentService = Depends(get_document_service)
):
    """Get all active document types."""
    return await document_service.get_active_document_types()

@router.get("/", response_model=List[DocumentResponse])
async def get_my_documents(
    current_user: User = Depends(get_current_user),
    document_service: DocumentService = Depends(get_document_service)
):
    """Get all documents uploaded by the current user."""
    return await document_service.get_user_documents(current_user.id)

@router.post("/presigned-url", response_model=PresignedUrlResponse)
async def get_presigned_url(
    request: PresignedUrlRequest = Body(...),
    current_user: User = Depends(get_current_user),
    document_service: DocumentService = Depends(get_document_service)
):
    """Initiate an upload and generate an S3 presigned URL for direct upload."""
    return await document_service.initiate_upload(
        user_id=current_user.id,
        request=request
    )

@router.post("/confirm-upload", response_model=DocumentResponse)
async def confirm_upload(
    request: UploadConfirmRequest = Body(...),
    current_user: User = Depends(get_current_user),
    document_service: DocumentService = Depends(get_document_service)
):
    """Confirm a direct upload to S3. Verifies via S3 HEAD object."""
    return await document_service.confirm_upload(
        user_id=current_user.id,
        request=request
    )

@router.get("/{document_id}/view", response_model=dict)
async def view_document(
    document_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    document_service: DocumentService = Depends(get_document_service)
):
    """Get a short-lived presigned URL to view a specific document securely."""
    url, mime_type = await document_service.get_presigned_view_url_for_user(
        document_id=document_id,
        user_id=current_user.id
    )
    return {"url": url, "mime_type": mime_type}

from fastapi import UploadFile, File, Form

@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    document_type_code: str = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    document_service: DocumentService = Depends(get_document_service)
):
    """Directly upload a document to S3 via the backend (bypasses browser CORS)."""
    return await document_service.direct_upload(
        user_id=current_user.id,
        document_type_code=document_type_code,
        file=file
    )
