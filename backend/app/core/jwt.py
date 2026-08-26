import jwt
from datetime import datetime, timedelta, timezone
from typing import Any
import uuid

from app.core.config import settings

# In production, these should be securely loaded from environment variables
SECRET_KEY = "dummy-secret-key-for-development-change-me"
ALGORITHM = "HS256"

def create_access_token(user_id: uuid.UUID, user_type: str, expires_delta: timedelta | None = None) -> str:
    """Creates a short-lived JWT access token."""
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    # We include `jti` for unique token identification
    to_encode = {
        "sub": str(user_id),
        "user_type": user_type,
        "exp": expire,
        "jti": str(uuid.uuid4())
    }
    
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> dict[str, Any]:
    """Decodes and validates a JWT access token."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        from app.core.exceptions import AuthorizationException
        raise AuthorizationException("Token has expired", status_code=401)
    except jwt.InvalidTokenError:
        from app.core.exceptions import AuthorizationException
        raise AuthorizationException("Could not validate credentials", status_code=401)
