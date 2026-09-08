from pydantic import BaseModel, EmailStr
from typing import Optional
import uuid

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: Optional[str] = None
    token_type: str = "Bearer"
    require_2fa: bool = False
    temp_token: Optional[str] = None

class RefreshRequest(BaseModel):
    pass

class MobileTokenResponse(BaseModel):
    access_token: Optional[str] = None
    refresh_token: Optional[str] = None
    token_type: str = "Bearer"
    require_2fa: bool = False
    temp_token: Optional[str] = None

class MobileRefreshRequest(BaseModel):
    refresh_token: str

class SendOTPRequest(BaseModel):
    phone: str
    purpose: str = "LOGIN"

class VerifyOTPRequest(BaseModel):
    phone: str
    otp: str

class MobileLoginRequest(BaseModel):
    phone: str
    otp: str

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    phone: str
    user_type: str = "BORROWER"

class UserMeResponse(BaseModel):
    id: uuid.UUID
    email: str
    user_type: str
    roles: list[str] = []
    permissions: list[str] = []
    kyc_status: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

class Setup2FAResponse(BaseModel):
    secret: str
    provisioning_uri: str

class Enable2FARequest(BaseModel):
    code: str

class Verify2FARequest(BaseModel):
    temp_token: str
    code: str

class SessionResponse(BaseModel):
    jti: str
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: str
    is_current: bool = False

    class Config:
        from_attributes = True

