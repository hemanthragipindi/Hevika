import uuid
from datetime import datetime, timezone, timedelta
import secrets
import hashlib

from app.db.unit_of_work import UnitOfWork
from app.modules.auth.schemas import RegisterRequest, LoginRequest, TokenResponse, UserMeResponse, SendOTPRequest, VerifyOTPRequest, MobileLoginRequest
from app.modules.auth.model import User, RefreshToken, OTPCode
from app.modules.users.model import UserProfile
from app.core.security import hash_password, verify_password
from app.core.jwt import create_access_token, decode_access_token
from app.core.exceptions import AuthorizationException, ConflictException, NotFoundException
from app.core.config import settings
from app.utils.otp import generate_otp
from sqlalchemy import select

class AuthService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def register(self, req: RegisterRequest) -> UserMeResponse:
        async with self.uow:
            existing_user = await self.uow.users.get_by_email(req.email)
            if existing_user:
                raise ConflictException("Email already registered")
                
            existing_phone = await self.uow.users.get_by_phone(req.phone)
            if existing_phone:
                raise ConflictException("Phone number already registered")
                
            user = await self.uow.users.create(
                email=req.email,
                phone=req.phone,
                password_hash=hash_password(req.password),
                user_type=req.user_type,
            )
            
            await self.uow.user_profiles.create(
                user_id=user.id,
                first_name=req.first_name,
                last_name=req.last_name
            )
            
            # Commit happens automatically when exiting __aenter__ successfully
            
            return UserMeResponse(
                id=user.id,
                email=user.email,
                user_type=user.user_type,
                roles=[],
                permissions=[],
                kyc_status="NONE"
            )

    async def login(self, req: LoginRequest) -> tuple[str, str]:
        async with self.uow:
            user = await self.uow.users.get_by_email(req.email)
            if not user or not user.password_hash or not verify_password(req.password, user.password_hash):
                raise AuthorizationException("Invalid email or password", status_code=401)
                
            if user.status != "ACTIVE":
                raise AuthorizationException("Account is inactive", status_code=403)
                
            access_token, refresh_token = await self._create_tokens_for_user(user.id, user.user_type)
            return access_token, refresh_token

    async def _create_tokens_for_user(self, user_id: uuid.UUID, user_type: str) -> tuple[str, str]:
        access_token = create_access_token(user_id=user_id, user_type=user_type)
        
        # Decode it to get the jti
        decoded_access = decode_access_token(access_token)
        access_jti = decoded_access["jti"]
        
        # Generate secure random refresh token
        raw_refresh_token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(raw_refresh_token.encode()).hexdigest()
        
        expires_at = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        
        await self.uow.refresh_tokens.create(
            user_id=user_id,
            token_hash=token_hash,
            jti=access_jti,
            expires_at=expires_at,
            created_at=datetime.now(timezone.utc)
        )
        
        return access_token, raw_refresh_token

    async def refresh_token(self, refresh_token: str) -> tuple[str, str]:
        token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
        
        async with self.uow:
            # We need a get_by_hash function, let's just write the query here or add to repo
            # It's better in repo, but for brevity we can use select if needed, or add it to repo
            from sqlalchemy import select
            stmt = select(RefreshToken).where(RefreshToken.token_hash == token_hash)
            result = await self.uow.session.execute(stmt)
            db_token = result.scalars().first()
            
            if not db_token:
                raise AuthorizationException("Invalid refresh token", status_code=401)
                
            if db_token.revoked_at:
                # Potential account takeover! Revoked token reused.
                # Here we could revoke all tokens for this user.
                raise AuthorizationException("Token revoked", status_code=401)
                
            if db_token.expires_at < datetime.now(timezone.utc):
                raise AuthorizationException("Token expired", status_code=401)
                
            # Valid token. Revoke it.
            await self.uow.refresh_tokens.update(db_token, revoked_at=datetime.now(timezone.utc))
            
            user = await self.uow.users.get_by_id_or_404(db_token.user_id)
            
            # Issue new tokens
            new_access_token, new_refresh_token = await self._create_tokens_for_user(user.id, user.user_type)
            
            # Link the new token (we'd need to find it by jti or something, we can do it after creation)
            # Find the new refresh token by access_jti
            new_access_jti = decode_access_token(new_access_token)["jti"]
            new_stmt = select(RefreshToken).where(RefreshToken.jti == new_access_jti)
            new_result = await self.uow.session.execute(new_stmt)
            new_db_token = new_result.scalars().first()
            
            if new_db_token:
                await self.uow.refresh_tokens.update(db_token, replaced_by_token_id=new_db_token.id)
                
            return new_access_token, new_refresh_token

    async def logout(self, refresh_token: str) -> None:
        token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
        async with self.uow:
            stmt = select(RefreshToken).where(RefreshToken.token_hash == token_hash)
            result = await self.uow.session.execute(stmt)
            db_token = result.scalars().first()
            
            if db_token and not db_token.revoked_at:
                db_token.revoked_at = datetime.now(timezone.utc)
                await self.uow.session.commit()

    async def send_otp(self, req: SendOTPRequest) -> str:
        async with self.uow:
            stmt = select(User).where(User.phone == req.phone)
            result = await self.uow.session.execute(stmt)
            user = result.scalars().first()
            
            if req.purpose == "LOGIN":
                if not user:
                    raise NotFoundException("User with this phone number not found")
                if user.status != "ACTIVE":
                    raise AuthorizationException("Account is inactive", status_code=403)
            elif req.purpose == "REGISTER":
                if user:
                    raise ConflictException("User with this phone number already exists")
                    
            otp = generate_otp()
            otp_hash = hash_password(otp)
            expires_at = datetime.now(timezone.utc) + timedelta(minutes=5)
            
            otp_record = OTPCode(phone=req.phone, otp_hash=otp_hash, expires_at=expires_at)
            self.uow.session.add(otp_record)
            await self.uow.session.commit()
            
        # In a real app, send via SMS here.
        print(f"Mock SMS to {req.phone}: Your OTP is {otp}", flush=True)
        return otp

    async def verify_otp(self, req: VerifyOTPRequest) -> bool:
        async with self.uow:
            stmt = select(OTPCode).where(
                OTPCode.phone == req.phone, 
                OTPCode.used_at.is_(None)
            ).order_by(OTPCode.created_at.desc())
            result = await self.uow.session.execute(stmt)
            otp_record = result.scalars().first()
            
            if not otp_record:
                raise AuthorizationException("No active OTP found for this number", status_code=400)
                
            if otp_record.expires_at < datetime.now(timezone.utc):
                raise AuthorizationException("OTP expired", status_code=400)
                
            if not verify_password(req.otp, otp_record.otp_hash):
                raise AuthorizationException("Invalid OTP", status_code=400)
                
            otp_record.used_at = datetime.now(timezone.utc)
            await self.uow.session.commit()
            return True

    async def mobile_login(self, req: MobileLoginRequest) -> tuple[str, str]:
        # First verify OTP
        await self.verify_otp(VerifyOTPRequest(phone=req.phone, otp=req.otp))
        
        async with self.uow:
            # Since users might have phone without country code or with, we do exact match for now
            stmt = select(User).where(User.phone == req.phone)
            result = await self.uow.session.execute(stmt)
            user = result.scalars().first()
            
            if not user:
                raise AuthorizationException("User with this phone number not found", status_code=404)
                
            if user.status != "ACTIVE":
                raise AuthorizationException("Account is inactive", status_code=403)
                
            return await self._create_tokens_for_user(user.id, user.user_type)
