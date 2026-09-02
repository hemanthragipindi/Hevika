import sys
import asyncio
if sys.platform == 'win32':
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

from fastapi import FastAPI
import app.db.models # Ensure all models are loaded
from app.api.router import api_router
from app.core.exception_handlers import add_exception_handlers

from contextlib import asynccontextmanager
from app.core.firebase import initialize_firebase
from app.modules.notifications.dispatcher import dispatcher

from app.core.logging import setup_logging, SENSITIVE_KEYS
from app.core.middleware import RequestContextMiddleware, request_id_var
from app.core.config import settings

# 1. Setup Structured Logging
setup_logging()

# 2. Setup Sentry (if configured)
if settings.SENTRY_DSN:
    import sentry_sdk
    from sentry_sdk.integrations.fastapi import FastApiIntegration

    def before_send(event, hint):
        # Redact sensitive data from Sentry events
        request_info = event.get("request", {})
        if request_info and "data" in request_info:
            data = request_info["data"]
            if isinstance(data, dict):
                for k in data.keys():
                    if any(s in k.lower() for s in SENSITIVE_KEYS):
                        data[k] = "[REDACTED]"
        
        # Inject request_id
        req_id = request_id_var.get("unknown")
        if req_id != "unknown":
            event.setdefault("tags", {})["request_id"] = req_id
            
        return event

    sentry_sdk.init(
        dsn=settings.SENTRY_DSN,
        integrations=[FastApiIntegration()],
        traces_sample_rate=1.0,
        before_send=before_send,
    )

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize Firebase Admin SDK
    initialize_firebase()
    
    # Start background task workers
    dispatcher.start()
    
    yield
    
    # Shutdown background workers
    dispatcher.stop()

app = FastAPI(
    title="Fintech Backend API",
    version="1.0.0",
    lifespan=lifespan,
)

from fastapi.middleware.cors import CORSMiddleware

# 3. Add Request Context Middleware (MUST be before CORS/others so it wraps them)
app.add_middleware(RequestContextMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "https://hevikafunds.vercel.app",
        "https://hevikafunds.in",
        "https://www.hevikafunds.in",
    ], # Ideally from settings.ALLOWED_ORIGINS
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

add_exception_handlers(app)

app.include_router(api_router, prefix="/api/v1")

import os
from app.modules.auth.router import router as auth_router
from app.modules.users.router import router as users_router
from app.modules.kyc.router import router as kyc_router
from app.modules.documents.router import router as documents_router
from app.modules.admin.router import router as admin_router
from app.modules.credit.router import router as credit_router

# 4. Metrics Endpoint
from prometheus_client import make_asgi_app
# This endpoint should be restricted at the deployment layer (e.g., Nginx, ALB) in M7
# For M5, we expose it directly so Prometheus can scrape it locally.
metrics_app = make_asgi_app()
app.mount("/metrics", metrics_app)

# Static files are no longer served locally (migrated to S3/Object Storage)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
