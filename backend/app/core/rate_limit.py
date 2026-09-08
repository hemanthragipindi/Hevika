import time
import asyncio
from fastapi import Request, HTTPException
from typing import Optional, Callable

class RateLimitExceeded(HTTPException):
    def __init__(self, detail: str = "Too Many Requests"):
        super().__init__(status_code=429, detail=detail)

# A simple in-memory store for rate limiting. 
# In multi-instance production, this should be replaced with a Redis-backed store.
_rate_limit_store: dict[str, list[float]] = {}
_store_lock = asyncio.Lock()

class RateLimiter:
    """
    A simple sliding-window rate limiter dependency for FastAPI.
    """
    def __init__(
        self, 
        requests: int = 5, 
        window: int = 60,
        key_func: Optional[Callable[[Request], str]] = None
    ):
        self.requests = requests
        self.window = window
        self.key_func = key_func

    def _default_key_func(self, request: Request) -> str:
        # Defaults to IP-based rate limiting using the trusted client_ip from state
        client_ip = getattr(request.state, "client_ip", "unknown")
        # Include the path to separate limits per endpoint by default
        return f"{client_ip}:{request.url.path}"

    async def __call__(self, request: Request):
        from app.core.config import settings
        if settings.ENVIRONMENT == "test":
            return

        if self.key_func:
            key = self.key_func(request)
        else:
            key = self._default_key_func(request)

        now = time.time()
        
        async with _store_lock:
            # Get existing timestamps for this key
            timestamps = _rate_limit_store.get(key, [])
            
            # Filter timestamps to keep only those within the window
            valid_timestamps = [t for t in timestamps if now - t < self.window]
            
            if len(valid_timestamps) >= self.requests:
                # We update the store with filtered timestamps even on failure
                # so memory doesn't leak
                _rate_limit_store[key] = valid_timestamps
                # Return a generic 429 without exposing whether an account exists
                raise RateLimitExceeded("Too many requests. Please try again later.")
            
            # Record the new request
            valid_timestamps.append(now)
            _rate_limit_store[key] = valid_timestamps

