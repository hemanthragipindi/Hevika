from fastapi import APIRouter, Depends, Header, status, Response, Request, HTTPException
from typing import Optional
from app.modules.auth.schemas import (
    RegisterRequest, LoginRequest, TokenResponse, RefreshRequest,
    MobileTokenResponse, MobileRefreshRequest, UserMeResponse,
    SendOTPRequest, VerifyOTPRequest, MobileLoginRequest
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

@router.post("/register", response_model=UserMeResponse, status_code=status.HTTP_201_CREATED)
async def register(req: RegisterRequest, auth_service: AuthService = Depends(get_auth_service)):
    return await auth_service.register(req)

@router.post("/login")
async def login(
    req: LoginRequest,
    response: Response,
    auth_service: AuthService = Depends(get_auth_service),
    x_client_type: Optional[str] = Header(None),
):
    access_token, refresh_token = await auth_service.login(req)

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

@router.post("/login/mobile")
async def login_mobile(
    req: MobileLoginRequest,
    response: Response,
    auth_service: AuthService = Depends(get_auth_service),
    x_client_type: Optional[str] = Header(None),
):
    access_token, refresh_token = await auth_service.mobile_login(req)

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
        kyc_status=calculate_kyc_status(current_user)
    )
