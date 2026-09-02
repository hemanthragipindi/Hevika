import pytest
import uuid
import hmac
import hashlib
import json
from decimal import Decimal
from httpx import AsyncClient, ASGITransport
from sqlalchemy import select
import asyncio

from app.main import app
from app.db.session import AsyncSessionLocal
from app.core.config import settings

@pytest.fixture
def webhook_secret():
    old_secret = settings.RAZORPAY_WEBHOOK_SECRET
    settings.RAZORPAY_WEBHOOK_SECRET = "test_secret"
    yield "test_secret"
    settings.RAZORPAY_WEBHOOK_SECRET = old_secret

def generate_signature(payload: dict, secret: str) -> str:
    body = json.dumps(payload, separators=(',', ':'))
    return hmac.new(
        secret.encode('utf-8'),
        body.encode('utf-8'),
        hashlib.sha256
    ).hexdigest()

@pytest.mark.asyncio
async def test_razorpayx_withdrawal_and_webhooks(webhook_secret):
    from app.modules.auth.model import User
    from app.modules.users.model import UserProfile, UserBankAccount
    from app.modules.credit.model import CreditAccount, CreditWithdrawal
    
    # 1. Setup User and Credit
    borrower_email = f"borrower_payout_{uuid.uuid4().hex[:6]}@example.com"
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Register
        resp = await client.post("/api/v1/auth/register", json={
            "email": borrower_email,
            "password": "SecurePassword123!",
            "role": "BORROWER",
            "first_name": "Test",
            "last_name": "Payout",
            "user_type": "BORROWER",
            "phone": str(uuid.uuid4().int)[:10]
        }, headers={"X-Client-Type": "mobile"})
        assert resp.status_code == 201

        # Login
        resp = await client.post("/api/v1/auth/login", json={
            "email": borrower_email,
            "password": "SecurePassword123!"
        }, headers={"X-Client-Type": "mobile"})
        token = resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Bypass DB to setup KYC and Credit
        async with AsyncSessionLocal() as db:
            result = await db.execute(select(User).where(User.email == borrower_email))
            user = result.scalars().first()
            
            result_profile = await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))
            profile = result_profile.scalars().first()
            profile.kyc_status = 'APPROVED'
            
            credit = CreditAccount(
                user_id=profile.user_id,
                approved_limit=Decimal("50000.00"),
                approved_by=user.id
            )
            db.add(credit)

            bank = UserBankAccount(
                user_id=profile.user_id,
                account_holder_name="Test Borrower",
                account_number_encrypted="1234567890",
                ifsc_code="HDFC0001234",
                bank_name="HDFC Bank",
                is_verified=True,
                is_primary=True
            )
            db.add(bank)
            await db.commit()
            await db.refresh(bank)
            bank_account_id = bank.id

        # 2. Test Invalid Signature
        invalid_payload = {"event": "payout.processed"}
        resp = await client.post(
            "/api/v1/webhooks/razorpay/payout",
            json=invalid_payload,
            headers={"X-Razorpay-Signature": "invalid_sig"}
        )
        assert resp.status_code == 400

        # 3. Request Withdrawal
        # First check available credit
        resp = await client.get("/api/v1/credit/account", headers=headers)
        assert resp.json()["available_credit"] == "50000.00"

        # Request withdrawal (mock provider will set it to PROCESSING)
        resp = await client.post("/api/v1/credit/withdraw", json={
            "amount": 5000,
            "bank_account_id": str(bank_account_id)
        }, headers=headers)
        assert resp.status_code == 200
        withdrawal_data = resp.json()
        assert withdrawal_data["status"] == "PROCESSING"
        assert withdrawal_data["amount"] == "5000.00"
        
        withdrawal_id = withdrawal_data["id"]
        # The mock provider sets provider_payout_id to a mock value, but reference_id is withdrawal_id

        # Wait a moment for background task? (Withdrawal is sync now, so no wait needed)

        # Check exposure - should still be 0!
        resp = await client.get("/api/v1/credit/account", headers=headers)
        assert resp.json()["outstanding_exposure"] == "0.00"
        assert resp.json()["available_credit"] == "50000.00"

        # 4. Successful Webhook (payout.processed)
        processed_payload = {
            "entity": "event",
            "event": "payout.processed",
            "payload": {
                "payout": {
                    "entity": {
                        "id": withdrawal_id # The webhook handler expects reference_id here if provider passes it
                    }
                }
            }
        }
        sig = generate_signature(processed_payload, webhook_secret)
        resp = await client.post(
            "/api/v1/webhooks/razorpay/payout",
            content=json.dumps(processed_payload, separators=(',', ':')).encode('utf-8'),
            headers={
                "X-Razorpay-Signature": sig,
                "Content-Type": "application/json"
            }
        )
        assert resp.status_code == 200

        # Wait a tiny bit for async background task in ingest to finish
        await asyncio.sleep(0.5)

        # Check exposure - should now be updated!
        resp = await client.get("/api/v1/credit/account", headers=headers)
        assert resp.json()["outstanding_exposure"] == "5000.00"
        assert resp.json()["available_credit"] == "45000.00"

        # 5. Duplicate Webhook (Idempotency)
        resp = await client.post(
            "/api/v1/webhooks/razorpay/payout",
            content=json.dumps(processed_payload, separators=(',', ':')).encode('utf-8'),
            headers={
                "X-Razorpay-Signature": sig,
                "Content-Type": "application/json"
            }
        )
        assert resp.status_code == 200 # Accepts it
        await asyncio.sleep(0.5)
        # Should not double charge
        resp = await client.get("/api/v1/credit/account", headers=headers)
        assert resp.json()["outstanding_exposure"] == "5000.00"

        # 6. Reversal (payout.reversed)
        reversed_payload = {
            "entity": "event",
            "event": "payout.reversed",
            "payload": {
                "payout": {
                    "entity": {
                        "id": withdrawal_id
                    }
                }
            }
        }
        sig = generate_signature(reversed_payload, webhook_secret)
        resp = await client.post(
            "/api/v1/webhooks/razorpay/payout",
            content=json.dumps(reversed_payload, separators=(',', ':')).encode('utf-8'),
            headers={
                "X-Razorpay-Signature": sig,
                "Content-Type": "application/json"
            }
        )
        assert resp.status_code == 200
        await asyncio.sleep(0.5)

        # Credit should be restored!
        resp = await client.get("/api/v1/credit/account", headers=headers)
        assert resp.json()["outstanding_exposure"] == "0.00"
        assert resp.json()["available_credit"] == "50000.00"

        # 7. Failed payout scenario
        # Request another withdrawal
        resp = await client.post("/api/v1/credit/withdraw", json={
            "amount": 2000,
            "bank_account_id": str(bank_account_id)
        }, headers=headers)
        assert resp.status_code == 200
        w2_id = resp.json()["id"]

        failed_payload = {
            "entity": "event",
            "event": "payout.failed",
            "payload": {
                "payout": {
                    "entity": {
                        "id": w2_id
                    }
                }
            }
        }
        sig = generate_signature(failed_payload, webhook_secret)
        resp = await client.post(
            "/api/v1/webhooks/razorpay/payout",
            content=json.dumps(failed_payload, separators=(',', ':')).encode('utf-8'),
            headers={
                "X-Razorpay-Signature": sig,
                "Content-Type": "application/json"
            }
        )
        assert resp.status_code == 200
        await asyncio.sleep(0.5)

        # Still 0 exposure
        resp = await client.get("/api/v1/credit/account", headers=headers)
        assert resp.json()["outstanding_exposure"] == "0.00"
        
        # Check status of w2_id
        async with AsyncSessionLocal() as db:
            result = await db.execute(select(CreditWithdrawal).where(CreditWithdrawal.id == w2_id))
            w2 = result.scalars().first()
            assert w2.status == "FAILED"

@pytest.mark.asyncio
async def test_concurrent_withdrawals():
    from app.modules.auth.model import User
    from app.modules.users.model import UserProfile, UserBankAccount
    from app.modules.credit.model import CreditAccount
    
    borrower_email = f"borrower_concurrent_{uuid.uuid4().hex[:6]}@example.com"
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Register
        resp = await client.post("/api/v1/auth/register", json={
            "email": borrower_email,
            "password": "SecurePassword123!",
            "role": "BORROWER",
            "first_name": "Test",
            "last_name": "Concurrent",
            "user_type": "BORROWER",
            "phone": str(uuid.uuid4().int)[:10]
        }, headers={"X-Client-Type": "mobile"})
        
        # Login
        resp = await client.post("/api/v1/auth/login", json={
            "email": borrower_email,
            "password": "SecurePassword123!"
        }, headers={"X-Client-Type": "mobile"})
        token = resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        async with AsyncSessionLocal() as db:
            result = await db.execute(select(User).where(User.email == borrower_email))
            user = result.scalars().first()
            
            result_profile = await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))
            profile = result_profile.scalars().first()
            profile.kyc_status = 'APPROVED'
            
            credit = CreditAccount(
                user_id=profile.user_id,
                approved_limit=Decimal("5000.00"),
                approved_by=user.id
            )
            db.add(credit)

            bank = UserBankAccount(
                user_id=profile.user_id,
                account_holder_name="Test Borrower",
                account_number_encrypted="1234567890",
                ifsc_code="HDFC0001234",
                bank_name="HDFC Bank",
                is_verified=True,
                is_primary=True
            )
            db.add(bank)
            await db.commit()
            await db.refresh(bank)
            bank_account_id = bank.id

        # Fire two 5000 requests concurrently
        req1 = client.post("/api/v1/credit/withdraw", json={
            "amount": 5000,
            "bank_account_id": str(bank_account_id)
        }, headers=headers)
        
        req2 = client.post("/api/v1/credit/withdraw", json={
            "amount": 5000,
            "bank_account_id": str(bank_account_id)
        }, headers=headers)

        results = await asyncio.gather(req1, req2, return_exceptions=True)
        
        status_codes = [r.status_code for r in results if not isinstance(r, Exception)]
        
        # Only one should succeed (200), the other should fail (400)
        assert status_codes.count(200) == 1
        assert status_codes.count(400) == 1
