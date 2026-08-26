import uuid
from typing import Optional, List
from pydantic import BaseModel, Field

class LenderCreate(BaseModel):
    code: str
    legal_name: str
    display_name: str
    lender_type: str
    contact_email: Optional[str] = None
    lender_metadata: Optional[dict] = None

class LenderResponse(BaseModel):
    id: uuid.UUID
    code: str
    legal_name: str
    display_name: str
    lender_type: str
    status: str
    contact_email: Optional[str]
    lender_metadata: Optional[dict]

    model_config = {"from_attributes": True}

class PublicLenderResponse(BaseModel):
    id: uuid.UUID
    name: str = Field(alias="display_name", validation_alias="display_name")

    model_config = {"from_attributes": True, "populate_by_name": True}

class LenderUserCreate(BaseModel):
    user_id: uuid.UUID
    lender_id: uuid.UUID
    is_active: bool = True

class LenderUserResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    lender_id: uuid.UUID
    is_active: bool

    model_config = {"from_attributes": True}
