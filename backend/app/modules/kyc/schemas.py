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
    created_at: datetime

    model_config = {"from_attributes": True}

class KycRecordResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    kyc_type: str
    status: str
    verified_at: Optional[datetime]
    expires_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    attempts: List[KycVerificationAttemptResponse] = []

    model_config = {"from_attributes": True}

class KycVerificationRequest(BaseModel):
    kyc_type: str
    document_type_code: str
    document_id: uuid.UUID
