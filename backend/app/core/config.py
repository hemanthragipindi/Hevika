from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, model_validator
import os

class Settings(BaseSettings):
    # This expects DATABASE_URL from .env or environment variable
    DATABASE_URL: str = Field(..., description="PostgreSQL database URL")
    DB_ECHO: bool = Field(False, description="Enable SQLAlchemy echo for SQL logging")
    ENVIRONMENT: str = Field("development", description="Environment (development/production)")
    
    # JWT Settings
    JWT_SECRET_KEY: str = Field("dummy-secret-key-for-development-change-me", description="Secret key for signing JWTs")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(15, description="Access token expiration in minutes")
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(7, description="Refresh token expiration in days")

    # Security Settings
    BANK_ACCOUNT_HASH_KEY: str = Field("default_hash_key_for_dev_only", description="HMAC key for hashing bank accounts")
    BANK_ACCOUNT_ENCRYPTION_KEY: str = Field("aGV2aWthZGV2ZWxvcG1lbnRrZXkyMDI0MDAwMDAwMDA=", description="Base64 encoded AES key for encrypting bank accounts")
    
    # Feature Flags
    ENABLE_TEST_PAYMENT_FLOWS: bool = Field(False, description="Enable test payment webhooks and mock flows")
    
    # AWS S3 Settings
    AWS_ACCESS_KEY_ID: str | None = Field(None, description="AWS Access Key ID")
    AWS_SECRET_ACCESS_KEY: str | None = Field(None, description="AWS Secret Access Key")
    AWS_REGION: str | None = Field(None, description="AWS Region")
    AWS_S3_BUCKET: str | None = Field(None, description="AWS S3 Bucket Name")
    
    # Firebase Settings
    FIREBASE_PROJECT_ID: str | None = Field(None, description="Firebase Project ID")
    FIREBASE_CLIENT_EMAIL: str | None = Field(None, description="Firebase Client Email")
    FIREBASE_PRIVATE_KEY: str | None = Field(None, description="Firebase Private Key")
    
    # Razorpay Settings
    RAZORPAY_KEY_ID: str | None = Field(None, description="Razorpay Key ID")
    RAZORPAY_KEY_SECRET: str | None = Field(None, description="Razorpay Key Secret")
    RAZORPAY_WEBHOOK_SECRET: str | None = Field(None, description="Razorpay Webhook Secret for HMAC verification")
    
    # RazorpayX Settings
    RAZORPAYX_KEY_ID: str | None = Field(None, description="RazorpayX Key ID")
    RAZORPAYX_KEY_SECRET: str | None = Field(None, description="RazorpayX Key Secret")
    RAZORPAYX_WEBHOOK_SECRET: str | None = Field(None, description="RazorpayX Webhook Secret for HMAC verification")
    RAZORPAYX_ACCOUNT_NUMBER: str | None = Field(None, description="RazorpayX Account Number")
    
    PAYMENT_PROVIDER: str = Field("mock", description="Payment provider (mock or razorpay)")
    PAYOUT_PROVIDER: str = Field("mock", description="Payout provider (mock or razorpayx)")
    
    # Observability & Audit Settings (M5)
    TRUST_PROXY_HEADERS: bool = Field(False, description="Trust X-Forwarded-For headers")
    SENTRY_DSN: str | None = Field(None, description="Sentry DSN for error tracking")
    SLACK_WEBHOOK_URL: str | None = Field(None, description="Slack Webhook URL for financial safety alerts")
    
    # Resend Email Settings
    EMAIL_PROVIDER: str = Field("mock", description="Email provider (mock or resend)")
    RESEND_API_KEY: str | None = Field(None, description="Resend API Key for sending emails")
    RESEND_TEST_EMAIL: str | None = Field(None, description="Test email address for development")
    
    # SMS Settings (MSG91)
    SMS_PROVIDER: str = Field("mock", description="SMS provider (mock or msg91)")
    MSG91_AUTH_KEY: str | None = Field(None, description="MSG91 Authentication Key")
    MSG91_OTP_TEMPLATE_ID: str | None = Field(None, description="MSG91 Template ID for OTPs")
    
    # Credit Bureau Settings
    CREDIT_PROVIDER: str = Field("mock", description="Credit Bureau provider (mock or finbox)")
    CREDIT_REPORT_CACHE_TTL_DAYS: int = Field(30, description="Number of days to cache a credit report")
    FINBOX_API_KEY: str | None = Field(None, description="FinBox API Key")
    FINBOX_BASE_URL: str | None = Field(None, description="FinBox Base URL")
    
    # Configure Pydantic to load from .env file
    # We resolve the path assuming .env is in the backend/ directory
    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )
    
    @model_validator(mode="after")
    def validate_production_secrets(self):
        if self.ENVIRONMENT == "production":
            # 1. Core required secrets
            if self.JWT_SECRET_KEY == "dummy-secret-key-for-development-change-me":
                raise ValueError("JWT_SECRET_KEY must be securely configured in production.")
            if self.BANK_ACCOUNT_HASH_KEY == "default_hash_key_for_dev_only":
                raise ValueError("BANK_ACCOUNT_HASH_KEY must be securely configured in production.")
            if self.BANK_ACCOUNT_ENCRYPTION_KEY == "aGV2aWthZGV2ZWxvcG1lbnRrZXkyMDI0MDAwMDAwMDA=":
                raise ValueError("BANK_ACCOUNT_ENCRYPTION_KEY must be securely configured in production.")

            # 2. Provider-specific secrets
            if self.PAYMENT_PROVIDER == "razorpay":
                if not self.RAZORPAY_KEY_ID or not self.RAZORPAY_KEY_SECRET:
                    raise ValueError("Razorpay credentials required when PAYMENT_PROVIDER is 'razorpay'.")
                if not self.RAZORPAY_WEBHOOK_SECRET:
                    raise ValueError("Razorpay webhook secret required when PAYMENT_PROVIDER is 'razorpay'.")
                    
            if self.PAYOUT_PROVIDER == "razorpayx":
                if not self.RAZORPAYX_KEY_ID or not self.RAZORPAYX_KEY_SECRET:
                    raise ValueError("RazorpayX credentials required when PAYOUT_PROVIDER is 'razorpayx'.")
                if not self.RAZORPAYX_WEBHOOK_SECRET:
                    raise ValueError("RazorpayX webhook secret required when PAYOUT_PROVIDER is 'razorpayx'.")
                if not self.RAZORPAYX_ACCOUNT_NUMBER:
                    raise ValueError("RazorpayX account number required when PAYOUT_PROVIDER is 'razorpayx'.")
            
            if self.CREDIT_PROVIDER == "finbox":
                if not self.FINBOX_API_KEY:
                    raise ValueError("FinBox API Key required when CREDIT_PROVIDER is 'finbox'.")
                    
            if self.SMS_PROVIDER == "msg91":
                if not self.MSG91_AUTH_KEY or not self.MSG91_OTP_TEMPLATE_ID:
                    raise ValueError("MSG91 credentials and template ID required when SMS_PROVIDER is 'msg91'.")
                    
            if self.EMAIL_PROVIDER == "resend":
                if not self.RESEND_API_KEY:
                    raise ValueError("Resend API Key required when EMAIL_PROVIDER is 'resend'.")
                    
        return self

    @property
    def async_database_url(self) -> str:
        """
        Ensures the connection string uses the psycopg driver, 
        which is the async PostgreSQL driver being used by this project.
        """
        if self.DATABASE_URL.startswith("postgresql://"):
            return self.DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)
        elif self.DATABASE_URL.startswith("postgres://"):
            return self.DATABASE_URL.replace("postgres://", "postgresql+psycopg://", 1)
        elif self.DATABASE_URL.startswith("postgresql+asyncpg://"):
            return self.DATABASE_URL.replace("postgresql+asyncpg://", "postgresql+psycopg://", 1)
        return self.DATABASE_URL

settings = Settings()
