from typing import Optional, List
from datetime import datetime
import uuid
from pydantic import BaseModel, Field

class DocumentTypeResponse(BaseModel):
    id: uuid.UUID
    code: str
    name: str
    description: Optional[str]
    is_active: bool

    model_config = {"from_attributes": True}

class DocumentVersionResponse(BaseModel):
    id: uuid.UUID
    document_id: uuid.UUID
    version_number: int
    original_filename: str
    mime_type: str
    file_size_bytes: int
    created_at: datetime

    model_config = {"from_attributes": True}

class DocumentResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    document_type_id: uuid.UUID
    status: str
    created_at: datetime
    updated_at: datetime
    
    # Let's include versions for completeness in the response
    versions: List[DocumentVersionResponse] = []

    model_config = {"from_attributes": True}

class PresignedUrlRequest(BaseModel):
    filename: str
    document_type_code: str
    file_size_bytes: int
    content_type: str

class PresignedUrlResponse(BaseModel):
    document_id: uuid.UUID
    version_id: uuid.UUID
    storage_key: str
    presigned_url: str
    expires_in: int

class UploadConfirmRequest(BaseModel):
    document_id: uuid.UUID
    version_id: uuid.UUID
