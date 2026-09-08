from fastapi import APIRouter, Depends, Header, status, Response, Request, HTTPException
from typing import Optional
from app.modules.auth.schemas import (
    RegisterRequest, LoginRequest, TokenResponse, RefreshRequest,
    MobileTokenResponse, MobileRefreshRequest, UserMeResponse,
    SendOTPRequest, VerifyOTPRequest, MobileLoginRequest, ChangePasswordRequest,
    Setup2FAResponse, Enable2FARequest, Verify2FARequest, SessionResponse
)
from app.modules.auth.service import AuthService
from app.api.dependencies import get_uow
from app.db.unit_of_work import UnitOfWork
from app.core.config import settings


def _is_mobile(client_type: Optional[str]) -> bool:
    return client_type is not None and client_type.lower() == "mobile"


def set_refresh_cookie(response: Response, refresh_token: str):
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=settings.ENVIRONMENT == "production",
        samesite="none" if settings.ENVIRONMENT == "production" else "lax",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
    )

router = APIRouter()

def get_auth_service(uow: UnitOfWork = Depends(get_uow)) -> AuthService:
    return AuthService(uow=uow)

def get_client_ip(request: Request) -> str:
    """Extract the real client IP, checking X-Forwarded-For first (set by proxies/load balancers)."""
    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip.strip()
    return request.client.host if request.client else "Unknown"


@router.post("/register", response_model=UserMeResponse, status_code=status.HTTP_201_CREATED)
async def register(req: RegisterRequest, auth_service: AuthService = Depends(get_auth_service)):
    return await auth_service.register(req)

@router.post("/login")
async def login(
    req: LoginRequest,
    request: Request,
    response: Response,
    auth_service: AuthService = Depends(get_auth_service),
    x_client_type: Optional[str] = Header(None),
):
    user_agent = request.headers.get("user-agent")
    ip_address = get_client_ip(request)
    result = await auth_service.login(req, user_agent=user_agent, ip_address=ip_address)
    
    if result.get("require_2fa"):
        if _is_mobile(x_client_type):
            return MobileTokenResponse(require_2fa=True, temp_token=result["temp_token"])
        return TokenResponse(require_2fa=True, temp_token=result["temp_token"])

    access_token = result["access_token"]
    refresh_token = result["refresh_token"]

    if _is_mobile(x_client_type):
        # Mobile: return both tokens in JSON body (no cookie)
        return MobileTokenResponse(access_token=access_token, refresh_token=refresh_token)
    else:
        # Web: refresh token goes in HttpOnly cookie
        set_refresh_cookie(response, refresh_token)
        return TokenResponse(access_token=access_token)

@router.post("/send-otp", status_code=status.HTTP_200_OK)
async def send_otp(req: SendOTPRequest, auth_service: AuthService = Depends(get_auth_service)):
    otp = await auth_service.send_otp(req)
    return {"message": "OTP sent successfully", "otp": otp}

@router.post("/verify-otp", status_code=status.HTTP_200_OK)
async def verify_otp(req: VerifyOTPRequest, auth_service: AuthService = Depends(get_auth_service)):
    await auth_service.verify_otp(req)
    return {"message": "OTP verified successfully"}

from pydantic import BaseModel, EmailStr

class SendEmailOTPRequest(BaseModel):
    email: str

class VerifyEmailOTPRequest(BaseModel):
    email: str
    otp: str

@router.post("/send-email-otp", status_code=status.HTTP_200_OK)
async def send_email_otp(req: SendEmailOTPRequest, auth_service: AuthService = Depends(get_auth_service)):
    """Send a 6-digit OTP to the provided email for registration verification."""
    otp = await auth_service.send_email_otp(req.email)
    return {"message": "OTP sent to email", "otp": otp}  # otp returned for dev/testing

@router.post("/verify-email-otp", status_code=status.HTTP_200_OK)
async def verify_email_otp(req: VerifyEmailOTPRequest, auth_service: AuthService = Depends(get_auth_service)):
    """Verify the email OTP code."""
    await auth_service.verify_email_otp(req.email, req.otp)
    return {"message": "Email verified successfully"}

@router.post("/login/mobile")
async def login_mobile(
    req: MobileLoginRequest,
    response: Response,
    auth_service: AuthService = Depends(get_auth_service),
    x_client_type: Optional[str] = Header(None),
):
    result = await auth_service.mobile_login(req)

    if result.get("require_2fa"):
        if _is_mobile(x_client_type):
            return MobileTokenResponse(require_2fa=True, temp_token=result["temp_token"])
        return TokenResponse(require_2fa=True, temp_token=result["temp_token"])
        
    access_token = result["access_token"]
    refresh_token = result["refresh_token"]

    if _is_mobile(x_client_type):
        return MobileTokenResponse(access_token=access_token, refresh_token=refresh_token)
    else:
        set_refresh_cookie(response, refresh_token)
        return TokenResponse(access_token=access_token)

@router.post("/refresh")
async def refresh(
    request: Request,
    response: Response,
    auth_service: AuthService = Depends(get_auth_service),
    x_client_type: Optional[str] = Header(None),
    body: Optional[MobileRefreshRequest] = None,
):
    if _is_mobile(x_client_type):
        # Mobile: refresh token comes from the request body
        if not body or not body.refresh_token:
            raise HTTPException(status_code=401, detail="Refresh token missing")
        refresh_token = body.refresh_token
    else:
        # Web: refresh token comes from HttpOnly cookie
        refresh_token = request.cookies.get("refresh_token")
        if not refresh_token:
            raise HTTPException(status_code=401, detail="Refresh token missing")

    access_token, new_refresh_token = await auth_service.refresh_token(refresh_token)

    if _is_mobile(x_client_type):
        return MobileTokenResponse(access_token=access_token, refresh_token=new_refresh_token)
    else:
        set_refresh_cookie(response, new_refresh_token)
        return TokenResponse(access_token=access_token)

@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    request: Request,
    response: Response,
    auth_service: AuthService = Depends(get_auth_service),
    x_client_type: Optional[str] = Header(None),
    body: Optional[MobileRefreshRequest] = None,
):
    if _is_mobile(x_client_type):
        # Mobile: refresh token from request body
        if body and body.refresh_token:
            await auth_service.logout(body.refresh_token)
    else:
        # Web: refresh token from cookie
        refresh_token = request.cookies.get("refresh_token")
        if refresh_token:
            await auth_service.logout(refresh_token)
        response.delete_cookie("refresh_token")

from app.api.auth_deps import get_current_user, calculate_kyc_status
from app.modules.auth.model import User

@router.get("/me", response_model=UserMeResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserMeResponse(
        id=current_user.id,
        email=current_user.email,
        user_type=current_user.user_type,
        roles=[r.name for r in current_user.roles],
        permissions=[p.code for r in current_user.roles for p in r.permissions],
        kyc_status=calculate_kyc_status(current_user),
        first_name=current_user.profile.first_name if current_user.profile else None,
        last_name=current_user.profile.last_name if current_user.profile else None
    )

@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
async def change_password(
    req: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    auth_service: AuthService = Depends(get_auth_service)
):
    """Change the current user's password."""
    await auth_service.change_password(current_user.id, req)

@router.post("/login/2fa")
async def login_2fa(
    req: Verify2FARequest,
    response: Response,
    auth_service: AuthService = Depends(get_auth_service),
    x_client_type: Optional[str] = Header(None),
):
    result = await auth_service.verify_login_2fa(req.temp_token, req.code)
    
    access_token = result["access_token"]
    refresh_token = result["refresh_token"]

    if _is_mobile(x_client_type):
        return MobileTokenResponse(access_token=access_token, refresh_token=refresh_token)
    else:
        set_refresh_cookie(response, refresh_token)
        return TokenResponse(access_token=access_token)

@router.post("/2fa/setup", response_model=Setup2FAResponse)
async def setup_2fa(
    current_user: User = Depends(get_current_user),
    auth_service: AuthService = Depends(get_auth_service)
):
    return await auth_service.setup_2fa(current_user.id)

@router.post("/2fa/enable", status_code=status.HTTP_204_NO_CONTENT)
async def enable_2fa(
    req: Enable2FARequest,
    current_user: User = Depends(get_current_user),
    auth_service: AuthService = Depends(get_auth_service)
):
    await auth_service.enable_2fa(current_user.id, req.code)

@router.get("/sessions", response_model=list[SessionResponse])
async def list_sessions(
    request: Request,
    current_user: User = Depends(get_current_user),
    auth_service: AuthService = Depends(get_auth_service)
):
    """List all active sessions for the current user."""
    from app.core.jwt import decode_access_token
    auth_header = request.headers.get("Authorization", "")
    current_jti = ""
    if auth_header.startswith("Bearer "):
        try:
            payload = decode_access_token(auth_header[7:])
            current_jti = payload.get("jti", "")
        except Exception:
            pass
    return await auth_service.get_active_sessions(current_user.id, current_jti)

@router.delete("/sessions/{jti}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_session(
    jti: str,
    current_user: User = Depends(get_current_user),
    auth_service: AuthService = Depends(get_auth_service)
):
    """Revoke a specific session by JTI."""
    await auth_service.revoke_session(current_user.id, jti)
