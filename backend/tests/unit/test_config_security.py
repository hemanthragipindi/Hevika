import pytest
from app.core.config import Settings
from pydantic import ValidationError

def test_production_config_fails_with_default_jwt():
    with pytest.raises(ValidationError) as exc_info:
        Settings(ENVIRONMENT="production")
    
    assert "JWT_SECRET_KEY must be securely configured" in str(exc_info.value)

def test_production_config_fails_with_default_bank_account_hash_key():
    with pytest.raises(ValidationError) as exc_info:
        Settings(
            ENVIRONMENT="production",
            JWT_SECRET_KEY="secure-jwt-key-prod"
        )
    
    assert "BANK_ACCOUNT_HASH_KEY must be securely configured" in str(exc_info.value)

def test_production_config_fails_with_default_bank_account_encryption_key():
    with pytest.raises(ValidationError) as exc_info:
        Settings(
            ENVIRONMENT="production",
            JWT_SECRET_KEY="secure-jwt-key-prod",
            BANK_ACCOUNT_HASH_KEY="secure-hash-key-prod"
        )
    
    assert "BANK_ACCOUNT_ENCRYPTION_KEY must be securely configured" in str(exc_info.value)

def test_production_config_success_with_secure_keys():
    # Should not raise exception when mock providers are used
    settings = Settings(
        ENVIRONMENT="production",
        JWT_SECRET_KEY="secure-jwt-key-prod",
        BANK_ACCOUNT_HASH_KEY="secure-hash-key-prod",
        BANK_ACCOUNT_ENCRYPTION_KEY="secure-encryption-key-prod",
        PAYMENT_PROVIDER="mock",
        PAYOUT_PROVIDER="mock",
        CREDIT_PROVIDER="mock",
        SMS_PROVIDER="mock",
        EMAIL_PROVIDER="mock"
    )
    assert settings.ENVIRONMENT == "production"

def test_production_config_fails_missing_provider_secrets():
    with pytest.raises(ValidationError) as exc_info:
        Settings(
            ENVIRONMENT="production",
            JWT_SECRET_KEY="secure-jwt-key-prod",
            BANK_ACCOUNT_HASH_KEY="secure-hash-key-prod",
            BANK_ACCOUNT_ENCRYPTION_KEY="secure-encryption-key-prod",
            PAYOUT_PROVIDER="razorpayx",
            RAZORPAYX_KEY_ID=None,
            RAZORPAYX_KEY_SECRET=None
        )
    
    assert "RazorpayX credentials required when PAYOUT_PROVIDER is 'razorpayx'" in str(exc_info.value)
    
    with pytest.raises(ValidationError) as exc_info:
        Settings(
            ENVIRONMENT="production",
            JWT_SECRET_KEY="secure-jwt-key-prod",
            BANK_ACCOUNT_HASH_KEY="secure-hash-key-prod",
            BANK_ACCOUNT_ENCRYPTION_KEY="secure-encryption-key-prod",
            PAYMENT_PROVIDER="razorpay",
            RAZORPAY_KEY_ID=None,
            RAZORPAY_KEY_SECRET=None
        )
        
    assert "Razorpay credentials required when PAYMENT_PROVIDER is 'razorpay'" in str(exc_info.value)
    
    with pytest.raises(ValidationError) as exc_info:
        Settings(
            ENVIRONMENT="production",
            JWT_SECRET_KEY="secure-jwt-key-prod",
            BANK_ACCOUNT_HASH_KEY="secure-hash-key-prod",
            BANK_ACCOUNT_ENCRYPTION_KEY="secure-encryption-key-prod",
            PAYMENT_PROVIDER="mock",
            CREDIT_PROVIDER="finbox",
            FINBOX_API_KEY=None
        )
    assert "FinBox API Key required" in str(exc_info.value)

def test_production_config_success_with_provider_secrets():
    settings = Settings(
        ENVIRONMENT="production",
        JWT_SECRET_KEY="secure-jwt-key-prod",
        BANK_ACCOUNT_HASH_KEY="secure-hash-key-prod",
        BANK_ACCOUNT_ENCRYPTION_KEY="secure-encryption-key-prod",
        PAYMENT_PROVIDER="razorpay",
        PAYOUT_PROVIDER="razorpayx",
        RAZORPAY_KEY_ID="test_id",
        RAZORPAY_KEY_SECRET="test_secret",
        RAZORPAY_WEBHOOK_SECRET="test_wh_secret",
        RAZORPAYX_KEY_ID="test_x_id",
        RAZORPAYX_KEY_SECRET="test_x_secret",
        RAZORPAYX_WEBHOOK_SECRET="test_whx_secret",
        RAZORPAYX_ACCOUNT_NUMBER="test_acc_no"
    )
    assert settings.PAYMENT_PROVIDER == "razorpay"
    assert settings.PAYOUT_PROVIDER == "razorpayx"
