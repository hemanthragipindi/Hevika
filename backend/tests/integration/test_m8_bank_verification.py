import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.modules.users.model import UserBankAccount
from app.modules.webhooks.model import WebhookEvent
import json

@pytest.fixture
async def sample_user_bank_headers(client: AsyncClient, get_auth_headers) -> dict:
    # First register and login to get headers
    headers = await get_auth_headers("9876543212")
    return headers

@pytest.mark.asyncio
async def test_add_bank_account_success(client: AsyncClient, sample_user_bank_headers, db: AsyncSession):
    payload = {
        "account_holder_name": "John Doe",
        "account_number": "1234567890", # Should trigger VERIFIED in mock provider
        "ifsc_code": "SBIN0000001",
        "bank_name": "State Bank of India"
    }
    
    response = await client.post("/me/bank-accounts", json=payload, headers=sample_user_bank_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["verification_status"] == "VERIFIED"
    
    # Check duplicate
    response2 = await client.post("/me/bank-accounts", json=payload, headers=sample_user_bank_headers)
    assert response2.status_code == 400
    assert "already been added" in response2.json()["detail"]

@pytest.mark.asyncio
async def test_add_bank_account_failed(client: AsyncClient, sample_user_bank_headers, db: AsyncSession):
    payload = {
        "account_holder_name": "John Doe",
        "account_number": "9999123456", # Should trigger FAILED in mock provider
        "ifsc_code": "HDFC0000001",
        "bank_name": "HDFC Bank"
    }
    
    response = await client.post("/me/bank-accounts", json=payload, headers=sample_user_bank_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["verification_status"] == "FAILED"

@pytest.mark.asyncio
async def test_add_bank_account_pending_webhook(client: AsyncClient, sample_user_bank_headers, db: AsyncSession):
    payload = {
        "account_holder_name": "John Doe",
        "account_number": "8888123456", # Should trigger PENDING in mock provider
        "ifsc_code": "ICIC0000001",
        "bank_name": "ICICI Bank"
    }
    
    response = await client.post("/me/bank-accounts", json=payload, headers=sample_user_bank_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["verification_status"] == "PENDING"
    
    # Get the bank account id to find validation_id
    stmt = select(UserBankAccount).where(UserBankAccount.id == data["id"])
    account = await db.scalar(stmt)
    validation_id = account.verification_provider_id
    
    # Now send webhook
    webhook_payload = {
        "event": "fund_account.validation.completed",
        "payload": {
            "fund_account.validation": {
                "entity": {
                    "id": validation_id,
                    "fund_account": {
                        "id": "fa_12345"
                    },
                    "results": {
                        "account_status": "active",
                        "registered_name": "John Webhook Doe"
                    }
                }
            }
        }
    }
    
    # Needs valid signature but we bypass in testing config if we want, or we can use the secret
    import hmac, hashlib
    from app.core.config import settings
    secret = settings.RAZORPAY_WEBHOOK_SECRET.encode()
    signature = hmac.new(secret, json.dumps(webhook_payload).encode(), hashlib.sha256).hexdigest()
    
    wh_response = await client.post(
        "/webhooks/razorpay/bank-validation", 
        json=webhook_payload, 
        headers={"X-Razorpay-Signature": signature}
    )
    assert wh_response.status_code == 200
    
    await db.refresh(account)
    assert account.verification_status == "VERIFIED"
    assert account.razorpay_fund_account_id == "fa_12345"
    assert account.verified_account_holder_name == "John Webhook Doe"
