from fastapi import APIRouter, Depends, status, Response, Request, HTTPException
from app.modules.auth.schemas import RegisterRequest, LoginRequest, TokenResponse, RefreshRequest, UserMeResponse
from app.modules.auth.service import AuthService
from app.api.dependencies import get_uow
from app.db.unit_of_work import UnitOfWork
from app.core.config import settings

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

@router.post("/login", response_model=TokenResponse)
async def login(req: LoginRequest, response: Response, auth_service: AuthService = Depends(get_auth_service)):
    access_token, refresh_token = await auth_service.login(req)
    set_refresh_cookie(response, refresh_token)
    return TokenResponse(access_token=access_token)

@router.post("/refresh", response_model=TokenResponse)
async def refresh(request: Request, response: Response, auth_service: AuthService = Depends(get_auth_service)):
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(status_code=401, detail="Refresh token missing")
    access_token, new_refresh_token = await auth_service.refresh_token(refresh_token)
    set_refresh_cookie(response, new_refresh_token)
    return TokenResponse(access_token=access_token)

@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(request: Request, response: Response, auth_service: AuthService = Depends(get_auth_service)):
    refresh_token = request.cookies.get("refresh_token")
    if refresh_token:
        await auth_service.logout(refresh_token)
    response.delete_cookie("refresh_token")

from app.api.auth_deps import get_current_user
from app.modules.auth.model import User

@router.get("/me", response_model=UserMeResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserMeResponse(
        id=current_user.id,
        email=current_user.email,
        user_type=current_user.user_type,
        roles=[r.name for r in current_user.roles],
        permissions=[p.code for r in current_user.roles for p in r.permissions]
    )
