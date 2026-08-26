import logging
import firebase_admin
from firebase_admin import credentials, messaging
from app.core.config import settings

logger = logging.getLogger(__name__)

_is_initialized = False

def initialize_firebase():
    global _is_initialized
    if _is_initialized:
        return

    if not all([settings.FIREBASE_PROJECT_ID, settings.FIREBASE_CLIENT_EMAIL, settings.FIREBASE_PRIVATE_KEY]):
        logger.warning("Firebase credentials missing. FCM will be disabled.")
        return

    try:
        # Reformat private key to ensure proper newlines
        private_key = settings.FIREBASE_PRIVATE_KEY.replace('\\n', '\n')

        cred = credentials.Certificate({
            "project_id": settings.FIREBASE_PROJECT_ID,
            "private_key": private_key,
            "client_email": settings.FIREBASE_CLIENT_EMAIL,
            "type": "service_account",
            "auth_uri": "https://accounts.google.com/o/oauth2/auth",
            "token_uri": "https://oauth2.googleapis.com/token",
        })
        
        firebase_admin.initialize_app(cred)
        _is_initialized = True
        logger.info("Firebase Admin SDK initialized successfully.")
    except Exception as e:
        logger.error(f"Failed to initialize Firebase Admin SDK: {e}")

def is_firebase_initialized() -> bool:
    return _is_initialized
