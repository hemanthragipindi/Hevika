from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field
import os

class Settings(BaseSettings):
    # This expects DATABASE_URL from .env or environment variable
    DATABASE_URL: str = Field(..., description="PostgreSQL database URL")
    DB_ECHO: bool = Field(False, description="Enable SQLAlchemy echo for SQL logging")
    ENVIRONMENT: str = Field("development", description="Environment (development/production)")
    
    # JWT Settings
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(15, description="Access token expiration in minutes")
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(7, description="Refresh token expiration in days")

    # Security Settings
    BANK_ACCOUNT_HASH_KEY: str = Field("default_hash_key_for_dev_only", description="HMAC key for hashing bank accounts")
    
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
    RAZORPAYX_WEBHOOK_SECRET: str | None = Field(None, description="RazorpayX Webhook Secret for HMAC verification")
    RAZORPAYX_ACCOUNT_NUMBER: str | None = Field(None, description="RazorpayX Account Number")
    PAYMENT_PROVIDER: str = Field("mock", description="Payment provider (mock or razorpayx)")
    
    # Observability & Audit Settings (M5)
    TRUST_PROXY_HEADERS: bool = Field(False, description="Trust X-Forwarded-For headers")
    SENTRY_DSN: str | None = Field(None, description="Sentry DSN for error tracking")
    SLACK_WEBHOOK_URL: str | None = Field(None, description="Slack Webhook URL for financial safety alerts")
    
    # Resend Email Settings
    RESEND_API_KEY: str | None = Field(None, description="Resend API Key for sending emails")
    RESEND_TEST_EMAIL: str | None = Field(None, description="Test email address for development")
    
    # SMS Settings (MSG91)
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
