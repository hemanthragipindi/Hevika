import uuid
from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel

class KycVerificationAttemptResponse(BaseModel):
    id: uuid.UUID
    kyc_record_id: uuid.UUID
    provider_id: uuid.UUID
    reference_id: Optional[str] = None
    status: str
    result: Optional[dict] = None
    error_code: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}

class KycRecordResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    kyc_type: str
    status: str
    document_id: Optional[uuid.UUID] = None
    extracted_data: Optional[dict] = None
    match_result: Optional[dict] = None
    verified_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    
    attempts: List[KycVerificationAttemptResponse] = []

    model_config = {"from_attributes": True}

class KycDocumentRequest(BaseModel):
    kyc_type: str
    document_id: uuid.UUID
    provider: str = "MANUAL" # e.g. MANUAL, MOCK
