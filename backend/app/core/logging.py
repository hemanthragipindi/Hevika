import logging
import sys
import structlog
from app.core.middleware import request_id_var

# Fields that should be redacted from structured logs
SENSITIVE_KEYS = {
    "password", "token", "access_token", "refresh_token", 
    "jwt", "secret", "otp", "ifsc", "account_number", "kyc_document",
    "pan", "aadhaar", "firebase_private_key", "payment_credential",
    "private_key", "credit_card", "upi", "card_number"
}

def redact_sensitive_data(logger, method_name, event_dict):
    """Redact sensitive fields from the log event."""
    for key in list(event_dict.keys()):
        lower_key = key.lower()
        if any(sensitive in lower_key for sensitive in SENSITIVE_KEYS):
            event_dict[key] = "[REDACTED]"
            
        # If it's a nested dictionary (e.g., payload), we could recursively redact,
        # but for M5 we keep it simple or stringify it safely.
        if isinstance(event_dict[key], dict):
            for sub_key in list(event_dict[key].keys()):
                if any(sensitive in sub_key.lower() for sensitive in SENSITIVE_KEYS):
                    event_dict[key][sub_key] = "[REDACTED]"
                    
    return event_dict

def add_request_id(logger, method_name, event_dict):
    """Add the request_id to every log event."""
    request_id = request_id_var.get("unknown")
    if request_id and request_id != "unknown":
        event_dict["request_id"] = request_id
    return event_dict

def setup_logging():
    """Configure structlog and standard logging."""
    
    # Configure structlog
    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.stdlib.add_logger_name,
            structlog.stdlib.add_log_level,
            structlog.stdlib.PositionalArgumentsFormatter(),
            add_request_id,
            redact_sensitive_data,
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.processors.StackInfoRenderer(),
            structlog.processors.format_exc_info,
            # Output JSON for production
            structlog.processors.JSONRenderer()
        ],
        context_class=dict,
        logger_factory=structlog.stdlib.LoggerFactory(),
        wrapper_class=structlog.stdlib.BoundLogger,
        cache_logger_on_first_use=True,
    )
    
    # Configure standard library logging to pipe into structlog
    formatter = structlog.stdlib.ProcessorFormatter(
        processor=structlog.processors.JSONRenderer(),
    )
    
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(formatter)
    
    root_logger = logging.getLogger()
    root_logger.addHandler(handler)
    root_logger.setLevel(logging.INFO)
    
    # Prevent duplicate logging from uvicorn/fastapi if needed
    # for _log in ["uvicorn", "uvicorn.error", "uvicorn.access", "fastapi"]:
    #     l = logging.getLogger(_log)
    #     l.handlers = [handler]
    #     l.propagate = False

# Provide a configured logger to use across the app
logger = structlog.get_logger()
