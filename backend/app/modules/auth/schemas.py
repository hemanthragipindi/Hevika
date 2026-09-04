from pydantic import BaseModel, EmailStr
from typing import Optional
import uuid

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "Bearer"

class RefreshRequest(BaseModel):
    pass

class MobileTokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"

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
