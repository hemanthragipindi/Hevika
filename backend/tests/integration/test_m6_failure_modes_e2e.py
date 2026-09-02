import pytest
import uuid
from httpx import AsyncClient, ASGITransport
from unittest.mock import patch
from app.main import app
from decimal import Decimal
from tests.mocks.providers import MockRazorpayXProvider, MockRazorpayProvider
from app.db.unit_of_work import UnitOfWork
from app.modules.credit.model import CreditWithdrawal

pytestmark = pytest.mark.asyncio

@pytest.fixture
async def setup_borrower_with_limit(setup_lender_product):
    async with AsyncClient(transport=ASGITransport(app=app, raise_app_exceptions=False), base_url="http://test") as client:
        # Register Admin
        admin_email = f"fail_admin_{uuid.uuid4().hex[:6]}@example.com"
        await client.post("/api/v1/auth/register", json={"email": admin_email, "password": "SecurePassword123!", "first_name": "Admin", "last_name": "Test", "user_type": "HEVIKA_ADMIN"})
        resp = await client.post("/api/v1/auth/login", json={"email": admin_email, "password": "SecurePassword123!"})
        a_headers = {"Authorization": f"Bearer {resp.json()['access_token']}"}

        # Register Borrower
        borrower_email = f"fail_borrower_{uuid.uuid4().hex[:6]}@example.com"
        await client.post("/api/v1/auth/register", json={"email": borrower_email, "password": "SecurePassword123!", "first_name": "Fail", "last_name": "Test", "user_type": "BORROWER"})
        resp = await client.post("/api/v1/auth/login", json={"email": borrower_email, "password": "SecurePassword123!"})
        b_headers = {"Authorization": f"Bearer {resp.json()['access_token']}"}

        async with UnitOfWork() as uow:
            user = await uow.users.get_by_email(borrower_email)
            user_id = user.id

        # Setup KYC and Limit
        await client.post(f"/api/v1/admin/kyc/{user_id}/decision", json={"status": "VERIFIED", "reason": "Looks good"}, headers=a_headers)
        await client.post(f"/api/v1/admin/credit-accounts/{user_id}", json={"approved_limit": 10000}, headers=a_headers)
        
        # Add Bank
        resp = await client.post("/api/v1/users/me/bank-accounts", json={"account_holder_name": "Fail Test", "bank_name": "Test Bank", "account_number": "111", "ifsc_code": "TEST0001234"}, headers=b_headers)
        bank_id = resp.json()["id"]

        return client, b_headers, a_headers, user_id, bank_id

async def test_payout_timeout_remains_pending(setup_borrower_with_limit):
    client, b_headers, a_headers, user_id, bank_id = setup_borrower_with_limit
    mock_razorpayx = MockRazorpayXProvider()
    mock_razorpayx.state_override = "timeout"
    
    with patch("app.modules.payments.payout_provider.get_payout_provider", return_value=mock_razorpayx):
        resp = await client.post("/api/v1/credit/withdraw", json={"amount": 1000, "bank_account_id": bank_id, "purpose": "Test"}, headers=b_headers)
        assert resp.status_code == 200
        withdrawal_id = resp.json()["id"]
        
        # Verify status is PENDING_RECONCILIATION, not FAILED
        async with UnitOfWork() as uow:
            w = await uow.credit_withdrawals.get(uuid.UUID(withdrawal_id))
            assert w.status == "PENDING_RECONCILIATION"

async def test_provider_definitive_rejection(setup_borrower_with_limit):
    client, b_headers, a_headers, user_id, bank_id = setup_borrower_with_limit
    mock_razorpayx = MockRazorpayXProvider()
    mock_razorpayx.state_override = "400"
    
    with patch("app.modules.payments.payout_provider.get_payout_provider", return_value=mock_razorpayx):
        resp = await client.post("/api/v1/credit/withdraw", json={"amount": 1000, "bank_account_id": bank_id, "purpose": "Test"}, headers=b_headers)
        # Assuming the API raises a 400 or 500 when it explicitly gets a definitive error
        # Actually, the implementation says definitive rejection means FAILED.
        assert resp.status_code != 200 # Should be an error response
        
        # Exposure should not be mutated. Let's check available credit.
        resp = await client.get("/api/v1/credit/me/account", headers=b_headers)
        assert Decimal(resp.json()["outstanding_exposure"]) == Decimal("0.00")

async def test_webhook_signature_invalid(setup_borrower_with_limit):
    client, b_headers, _, _, _ = setup_borrower_with_limit
    mock_razorpay = MockRazorpayProvider()
    
    with patch("app.modules.webhooks.dependencies.verify_razorpay_signature", return_value=False):
        resp = await client.post("/api/v1/webhooks/razorpay", json={}, headers={"X-Razorpay-Signature": "invalid_sig"})
        assert resp.status_code == 400 # Unauthorized/Bad Request

async def test_delayed_webhook_resolved_by_reconciliation(setup_borrower_with_limit):
    client, b_headers, a_headers, user_id, bank_id = setup_borrower_with_limit
    mock_razorpayx = MockRazorpayXProvider()
    mock_razorpayx.state_override = "timeout"
    
    # 1. Initial withdrawal gets a timeout -> PENDING_RECONCILIATION
    with patch("app.modules.payments.payout_provider.get_payout_provider", return_value=mock_razorpayx):
        resp = await client.post("/api/v1/credit/withdraw", json={"amount": 2000, "bank_account_id": bank_id, "purpose": "Test"}, headers=b_headers)
        withdrawal_id = resp.json()["id"]

    # 2. Trigger reconciliation (Provider now returns 'processed')
    mock_razorpayx.state_override = "processed"
    with patch("app.modules.payments.payout_provider.get_payout_provider", return_value=mock_razorpayx):
        resp = await client.post("/api/v1/admin/credit/reconcile-withdrawals", headers=a_headers)
        assert resp.status_code == 200
        stats = resp.json()
        assert stats["reconciled_processed"] > 0
        
    # 3. Verify Ledger and exposure updated
    resp = await client.get("/api/v1/credit/me/account", headers=b_headers)
    assert Decimal(resp.json()["outstanding_exposure"]) == Decimal("2000.00")
    assert Decimal(resp.json()["available_credit"]) == Decimal("8000.00")

async def test_duplicate_webhook_is_idempotent(setup_borrower_with_limit):
    client, b_headers, _, _, bank_id = setup_borrower_with_limit
    mock_razorpayx = MockRazorpayXProvider()
    mock_razorpayx.state_override = "processing"
    
    with patch("app.modules.payments.payout_provider.get_payout_provider", return_value=mock_razorpayx), \
         patch("app.modules.webhooks.dependencies.verify_razorpay_signature", return_value=True):
        
        # Request Withdrawal
        resp = await client.post("/api/v1/credit/withdraw", json={"amount": 1000, "bank_account_id": bank_id, "purpose": "Test"}, headers=b_headers)
        withdrawal_id = resp.json()["id"]
        
        webhook_payload = {
            "event": "payout.processed",
            "payload": {"payout": {"entity": {"id": mock_razorpayx.payout_id, "reference_id": withdrawal_id}}}
        }
        
        # Send first webhook
        resp1 = await client.post("/api/v1/webhooks/razorpayx", json=webhook_payload, headers={"X-Razorpay-Signature": "valid_sig"})
        assert resp1.status_code == 200
        
        # Send duplicate webhook
        resp2 = await client.post("/api/v1/webhooks/razorpayx", json=webhook_payload, headers={"X-Razorpay-Signature": "valid_sig"})
        assert resp2.status_code == 200 # Should be successful and idempotent
        
        # Verify ledger wasn't applied twice
        resp = await client.get("/api/v1/credit/me/account", headers=b_headers)
        assert Decimal(resp.json()["outstanding_exposure"]) == Decimal("1000.00")
