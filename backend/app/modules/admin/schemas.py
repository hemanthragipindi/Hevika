import uuid
from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel

class KycApplicationSummaryResponse(BaseModel):
    user_id: uuid.UUID
    email: str
    first_name: Optional[str]
    last_name: Optional[str]
    kyc_status: str
    submitted_at: datetime

    model_config = {"from_attributes": True}

class KycDocumentDetail(BaseModel):
    id: uuid.UUID
    kyc_type: str
    status: str
    document_id: Optional[uuid.UUID]
    extracted_data: Optional[Dict[str, Any]]
    match_result: Optional[Dict[str, Any]]
    verified_at: Optional[datetime]
    created_at: datetime
    
    model_config = {"from_attributes": True}

class KycApplicationDetailResponse(BaseModel):
    user_id: uuid.UUID
    email: str
    first_name: Optional[str]
    last_name: Optional[str]
    dob: Optional[datetime]
    gender: Optional[str]
    kyc_status: str
    documents: List[KycDocumentDetail] = []
    
    model_config = {"from_attributes": True}

class KycDocumentDecisionRequest(BaseModel):
    decision: str # VERIFIED or REJECTED
    reason: Optional[str] = None

class KycApplicationDecisionRequest(BaseModel):
    decision: str # APPROVED or REJECTED
    reason: Optional[str] = None
