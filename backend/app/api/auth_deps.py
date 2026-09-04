import uuid
from typing import Optional
from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.modules.auth.model import User
from app.core.jwt import decode_access_token
from app.core.exceptions import AuthorizationException

# OAuth2PasswordBearer is a FastAPI utility that extracts the token from the Authorization header
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    uow: UnitOfWork = Depends(get_uow)
) -> User:
    """Extracts the user ID from the token and fetches the full User object."""
    payload = decode_access_token(token)
    user_id_str = payload.get("sub")
    if not user_id_str:
        raise AuthorizationException("Token missing subject", status_code=401)
        
    user_id = uuid.UUID(user_id_str)
    
    async with uow:
        # We need the user with roles and permissions eager-loaded.
        # It's already configured as lazy="selectin" in the model, so we can just use the repository.
        # However, to be safe or if we need lender_associations, we might want a specific query.
        # But get_by_id_or_404 uses standard get() which will trigger selectinload for roles.
        stmt = select(User).options(
            selectinload(User.roles),
            selectinload(User.lender_associations),
            selectinload(User.kyc_records),
            selectinload(User.profile)
        ).where(User.id == user_id)
        
        result = await uow.session.execute(stmt)
        user = result.scalars().first()
        
        if not user:
            raise AuthorizationException("User not found", status_code=401)
            
        if user.status != "ACTIVE":
            raise AuthorizationException("Account is inactive", status_code=403)
            
        return user

def require_permission(permission_code: str):
    """
    Dependency generator for RBAC.
    Usage: @router.get(..., dependencies=[Depends(require_permission("READ_LOAN"))])
    """
    async def _require_permission(current_user: User = Depends(get_current_user)) -> User:
        # User roles are eagerly loaded. Each role has permissions eagerly loaded.
        for role in current_user.roles:
            for perm in role.permissions:
                if perm.code == permission_code:
                    return current_user
                    
        raise AuthorizationException(f"Missing required permission: {permission_code}", status_code=403)
        
    return _require_permission

async def get_current_lender_id(current_user: User = Depends(get_current_user)) -> uuid.UUID:
    """
    Dependency that ensures the user is associated with a lender and returns the lender_id.
    This enforces lender isolation.
    """
    if not current_user.lender_associations:
        raise AuthorizationException("User is not associated with any lender", status_code=403)
        
    # Assuming one lender per user for now, or pick the active one
    # If multiple lenders are supported per user, the API would need to specify which one is active.
    # We will just take the first association for this architecture.
    return current_user.lender_associations[0].lender_id

def calculate_kyc_status(user: User) -> str:
    """Helper to calculate KYC status from UserProfile."""
    if not user.profile:
        return "NONE"
    
    return user.profile.kyc_status

async def require_kyc_approved(current_user: User = Depends(get_current_user)) -> User:
    """
    Dependency that ensures a BORROWER has an APPROVED KYC status.
    Platform or Lender users bypass this check.
    """
    if current_user.user_type == "BORROWER":
        kyc_status = calculate_kyc_status(current_user)
        if kyc_status != "APPROVED":
            raise AuthorizationException(
                f"KYC not approved. Current status: {kyc_status}", 
                status_code=403
            )
    return current_user

async def require_borrower(current_user: User = Depends(get_current_user)) -> User:
    """
    Dependency that ensures the user is a BORROWER.
    """
    if current_user.user_type != "BORROWER":
        raise AuthorizationException("Borrower access required", status_code=403)
    return current_user

async def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """
    Dependency that ensures the user has the ADMIN role.
    """
    is_admin = any(role.name == "ADMIN" for role in current_user.roles)
    if not is_admin and current_user.user_type != "ADMIN" and current_user.user_type != "PLATFORM_STAFF":
        raise AuthorizationException("Admin access required", status_code=403)
    return current_user
