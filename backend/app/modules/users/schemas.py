from typing import Optional, Dict, Any, List
from datetime import date, datetime
import uuid
from pydantic import BaseModel, Field

# Profile Schemas
class UserProfileUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1)
    middle_name: Optional[str] = None
    last_name: Optional[str] = Field(None, min_length=1)
    dob: Optional[date] = None
    gender: Optional[str] = None
    metadata_: Optional[Dict[str, Any]] = None

class UserProfileResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    dob: Optional[date] = None
    gender: Optional[str] = None
    kyc_status: str
    metadata_: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

# Address Schemas
class UserAddressCreate(BaseModel):
    address_type: str = Field(..., description="e.g. PERMANENT, CURRENT")
    address_line1: str = Field(..., min_length=1)
    address_line2: Optional[str] = None
    city: str = Field(..., min_length=1)
    state: str = Field(..., min_length=1)
    postal_code: str = Field(..., min_length=1)
    country: str = Field(default="IN", min_length=1)
    is_current: bool = True

class UserAddressUpdate(BaseModel):
    address_type: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None
    is_current: Optional[bool] = None

class UserAddressResponse(UserAddressCreate):
    id: uuid.UUID
    user_id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

# Employment Schemas
class UserEmploymentCreate(BaseModel):
    employment_type: str = Field(..., description="e.g. SALARIED, SELF_EMPLOYED")
    employer_name: Optional[str] = None
    monthly_income: Optional[float] = Field(None, ge=0)
    start_date: Optional[date] = None
    is_current: bool = True

class UserEmploymentUpdate(BaseModel):
    employment_type: Optional[str] = None
    employer_name: Optional[str] = None
    monthly_income: Optional[float] = Field(None, ge=0)
    start_date: Optional[date] = None
    is_current: Optional[bool] = None

class UserEmploymentResponse(UserEmploymentCreate):
    id: uuid.UUID
    user_id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

# Bank Account Schemas
class UserBankAccountCreate(BaseModel):
    account_holder_name: str = Field(..., min_length=1)
    account_number: str = Field(..., min_length=5, description="Plaintext account number to be encrypted")
    ifsc_code: str = Field(..., pattern=r"^[A-Z]{4}0[A-Z0-9]{6}$", description="11-character Indian IFSC code")
    bank_name: str = Field(..., min_length=1)

class UserBankAccountResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    account_holder_name: str
    account_number_masked: str
    ifsc_code: str
    bank_name: str
    is_verified: bool
    verification_status: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
