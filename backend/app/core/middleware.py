import uuid
from contextvars import ContextVar
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from app.core.config import settings

# Context variable to store the request_id for structured logging and Sentry
request_id_var: ContextVar[str] = ContextVar("request_id", default="unknown")

class RequestContextMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Generate or extract request ID
        req_id = request.headers.get("X-Request-ID")
        if not req_id:
            req_id = str(uuid.uuid4())
            
        request_id_var.set(req_id)
        
        # We attach the generated req_id to the request state
        request.state.request_id = req_id

        # Determine true client IP securely
        # Default: TRUST_PROXY_HEADERS=false (direct ASGI client IP)
        client_ip = request.client.host if request.client else "unknown"
        
        if getattr(settings, "TRUST_PROXY_HEADERS", False):
            forwarded_for = request.headers.get("X-Forwarded-For")
            if forwarded_for:
                # Take the first IP from the list
                client_ip = forwarded_for.split(",")[0].strip()
        
        request.state.client_ip = client_ip

        # Call the next middleware/route handler
        response = await call_next(request)
        
        # Inject the request ID back into the response headers
        response.headers["X-Request-ID"] = req_id
        
        return response
