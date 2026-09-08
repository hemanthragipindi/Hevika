import uuid
from datetime import datetime, timezone, timedelta
import secrets
import hashlib
import pyotp

from app.db.unit_of_work import UnitOfWork
from app.modules.auth.schemas import RegisterRequest, LoginRequest, TokenResponse, UserMeResponse, SendOTPRequest, VerifyOTPRequest, MobileLoginRequest, ChangePasswordRequest
from app.modules.auth.model import User, RefreshToken, OTPCode, EmailOTPCode
from app.integrations.email.provider import get_email_provider
from app.integrations.email.templates import get_otp_email_template
from app.modules.users.model import UserProfile
from app.core.security import hash_password, verify_password
from app.core.jwt import create_access_token, decode_access_token
from app.core.exceptions import AuthorizationException, ConflictException, NotFoundException, ServiceUnavailableException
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

    async def login(self, req: LoginRequest, user_agent: str = None, ip_address: str = None) -> dict:
        async with self.uow:
            user = await self.uow.users.get_by_email(req.email)
            if not user or not user.password_hash or not verify_password(req.password, user.password_hash):
                raise AuthorizationException("Invalid email or password", status_code=401)
                
            if user.status != "ACTIVE":
                raise AuthorizationException("Account is inactive", status_code=403)
                
            if getattr(user, 'is_2fa_enabled', False):
                temp_token = create_access_token(user_id=user.id, user_type="2fa_temp")
                return {"require_2fa": True, "temp_token": temp_token}

            access_token, refresh_token = await self._create_tokens_for_user(user.id, user.user_type, user_agent=user_agent, ip_address=ip_address)
            return {"access_token": access_token, "refresh_token": refresh_token, "require_2fa": False}

    async def change_password(self, user_id: uuid.UUID, req: ChangePasswordRequest) -> None:
        async with self.uow:
            user = await self.uow.users.get_by_id_or_404(user_id)
            if not user.password_hash or not verify_password(req.current_password, user.password_hash):
                raise AuthorizationException("Invalid current password", status_code=401)
            
            user.password_hash = hash_password(req.new_password)
            await self.uow.session.commit()

    async def _create_tokens_for_user(self, user_id: uuid.UUID, user_type: str, user_agent: str = None, ip_address: str = None) -> tuple[str, str]:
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
            created_at=datetime.now(timezone.utc),
            user_agent=user_agent,
            ip_address=ip_address
        )
        
        return access_token, raw_refresh_token

    async def get_active_sessions(self, user_id: uuid.UUID, current_jti: str) -> list:
        from app.modules.auth.schemas import SessionResponse
        async with self.uow:
            now = datetime.now(timezone.utc)
            stmt = select(RefreshToken).where(
                RefreshToken.user_id == user_id,
                RefreshToken.revoked_at == None,
                RefreshToken.expires_at > now
            ).order_by(RefreshToken.created_at.desc())
            result = await self.uow.session.execute(stmt)
            tokens = result.scalars().all()
            sessions = []
            for t in tokens:
                sessions.append(SessionResponse(
                    jti=t.jti,
                    ip_address=t.ip_address,
                    user_agent=t.user_agent,
                    created_at=t.created_at.isoformat(),
                    is_current=(t.jti == current_jti)
                ))
            return sessions

    async def revoke_session(self, user_id: uuid.UUID, jti: str) -> None:
        from app.core.exceptions import NotFoundException
        async with self.uow:
            stmt = select(RefreshToken).where(
                RefreshToken.user_id == user_id,
                RefreshToken.jti == jti,
                RefreshToken.revoked_at == None
            )
            result = await self.uow.session.execute(stmt)
            token = result.scalars().first()
            if not token:
                raise NotFoundException("Session not found")
            token.revoked_at = datetime.now(timezone.utc)
            await self.uow.session.commit()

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
            
        # Dispatch SMS
        from app.integrations.sms.provider import get_sms_provider
        provider = get_sms_provider()
        success = await provider.send_otp_sms(req.phone, otp)
        
        if not success:
            # We don't rollback the OTP record (it will just expire safely), but we fail the request 
            # so the client knows not to wait for an SMS.
            raise ServiceUnavailableException("Failed to send OTP via SMS provider. Please try again later.")
            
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

    async def mobile_login(self, req: MobileLoginRequest) -> dict:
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
                
            if getattr(user, 'is_2fa_enabled', False):
                temp_token = create_access_token(user_id=user.id, user_type="2fa_temp")
                return {"require_2fa": True, "temp_token": temp_token}

            access_token, refresh_token = await self._create_tokens_for_user(user.id, user.user_type)
            return {"access_token": access_token, "refresh_token": refresh_token, "require_2fa": False}

    async def setup_2fa(self, user_id: uuid.UUID) -> dict:
        async with self.uow:
            user = await self.uow.users.get_by_id_or_404(user_id)
            if getattr(user, 'is_2fa_enabled', False):
                raise ConflictException("2FA is already enabled")
            
            secret = pyotp.random_base32()
            user.totp_secret = secret
            await self.uow.session.commit()
            
            totp = pyotp.totp.TOTP(secret)
            uri = totp.provisioning_uri(name=user.email, issuer_name="FintechApp")
            return {"secret": secret, "provisioning_uri": uri}

    async def enable_2fa(self, user_id: uuid.UUID, code: str) -> None:
        async with self.uow:
            user = await self.uow.users.get_by_id_or_404(user_id)
            if getattr(user, 'is_2fa_enabled', False):
                raise ConflictException("2FA is already enabled")
            if not getattr(user, 'totp_secret', None):
                raise ConflictException("2FA setup not initiated")
                
            totp = pyotp.totp.TOTP(user.totp_secret)
            if not totp.verify(code):
                raise AuthorizationException("Invalid authenticator code", status_code=400)
                
            user.is_2fa_enabled = True
            await self.uow.session.commit()

    async def verify_login_2fa(self, temp_token: str, code: str) -> dict:
        try:
            payload = decode_access_token(temp_token)
        except Exception:
            raise AuthorizationException("Invalid or expired temporary token", status_code=401)
            
        if payload.get("user_type") != "2fa_temp":
            raise AuthorizationException("Invalid token type", status_code=401)
            
        user_id_str = payload.get("sub")
        if not user_id_str:
            raise AuthorizationException("Invalid token payload", status_code=401)
            
        async with self.uow:
            user = await self.uow.users.get_by_id_or_404(uuid.UUID(user_id_str))
            
            if not getattr(user, 'is_2fa_enabled', False) or not getattr(user, 'totp_secret', None):
                raise ConflictException("2FA is not enabled for this user")
                
            totp = pyotp.totp.TOTP(user.totp_secret)
            if not totp.verify(code):
                raise AuthorizationException("Invalid authenticator code", status_code=401)
                
            access_token, refresh_token = await self._create_tokens_for_user(user.id, user.user_type)
            return {"access_token": access_token, "refresh_token": refresh_token, "require_2fa": False}

    async def send_email_otp(self, email: str) -> str:
        """Generate and store an email OTP for registration verification."""
        async with self.uow:
            # Check if email is already in use
            existing_user = await self.uow.users.get_by_email(email)
            if existing_user:
                raise ConflictException("Email already registered")

            otp = generate_otp()
            otp_hash = hash_password(otp)
            expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)

            otp_record = EmailOTPCode(
                email=email,
                otp_hash=otp_hash,
                expires_at=expires_at
            )
            self.uow.session.add(otp_record)
            await self.uow.session.commit()

        # In production, send via email provider (e.g. SendGrid, EmailJS)
        subject, html_body, text_body = get_otp_email_template(otp)
        await get_email_provider().send_email(
            to=email,
            subject=subject,
            html_body=html_body,
            text_body=text_body
        )
        return otp

    async def verify_email_otp(self, email: str, otp: str) -> bool:
        """Verify an email OTP code."""
        async with self.uow:
            stmt = select(EmailOTPCode).where(
                EmailOTPCode.email == email,
                EmailOTPCode.used_at.is_(None)
            ).order_by(EmailOTPCode.created_at.desc())
            result = await self.uow.session.execute(stmt)
            otp_record = result.scalars().first()

            if not otp_record:
                raise AuthorizationException("No active OTP found for this email", status_code=400)

            if otp_record.expires_at < datetime.now(timezone.utc):
                raise AuthorizationException("Email OTP has expired", status_code=400)

            if not verify_password(otp, otp_record.otp_hash):
                raise AuthorizationException("Invalid OTP", status_code=400)

            otp_record.used_at = datetime.now(timezone.utc)
            await self.uow.session.commit()
            return True
