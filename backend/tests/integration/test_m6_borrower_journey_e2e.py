import pytest
import uuid
from httpx import AsyncClient, ASGITransport
from unittest.mock import patch
from app.main import app
from decimal import Decimal
from tests.mocks.providers import MockRazorpayXProvider, MockRazorpayProvider
from app.db.unit_of_work import UnitOfWork

pytestmark = pytest.mark.asyncio

async def test_m6_borrower_journey_e2e(setup_lender_product):
    """
    Simulates a complete borrower journey from Registration to Repayment.
    """
    mock_razorpayx = MockRazorpayXProvider()
    mock_razorpay = MockRazorpayProvider()
    
    with patch("app.modules.payments.payout_provider.get_payout_provider", return_value=mock_razorpayx), \
         patch("app.modules.webhooks.dependencies.verify_razorpay_signature", return_value=True):
             
        async with AsyncClient(transport=ASGITransport(app=app, raise_app_exceptions=False), base_url="http://test") as client:
            # 1. Registration
            borrower_email = f"e2e_borrower_{uuid.uuid4().hex[:6]}@example.com"
            resp = await client.post("/api/v1/auth/register", json={
                "email": borrower_email, "password": "SecurePassword123!", 
                "first_name": "E2E", "last_name": "Borrower", "user_type": "BORROWER"
            })
            assert resp.status_code == 200
            
            # 2. Login
            resp = await client.post("/api/v1/auth/login", json={"email": borrower_email, "password": "SecurePassword123!"})
            b_headers = {"Authorization": f"Bearer {resp.json()['access_token']}"}
            
            # 3. KYC Submission (minimal for dummy data)
            resp = await client.post("/api/v1/documents/upload", data={"document_type_code": "ID_PROOF"}, files={"file": ("id.jpg", b"dummy", "image/jpeg")}, headers=b_headers)
            doc_id = resp.json()["id"]
            await client.post("/api/v1/kyc/verify", json={"kyc_type": "IDENTITY", "document_type_code": "ID_PROOF", "document_id": doc_id}, headers=b_headers)
            
            # Admin flow setup
            admin_email = f"e2e_admin_{uuid.uuid4().hex[:6]}@example.com"
            await client.post("/api/v1/auth/register", json={
                "email": admin_email, "password": "SecurePassword123!", 
                "first_name": "Admin", "last_name": "Hevika", "user_type": "HEVIKA_ADMIN"
            })
            resp = await client.post("/api/v1/auth/login", json={"email": admin_email, "password": "SecurePassword123!"})
            a_headers = {"Authorization": f"Bearer {resp.json()['access_token']}"}
            
            # Get user ID
            async with UnitOfWork() as uow:
                user = await uow.users.get_by_email(borrower_email)
                user_id = user.id
                
            # 6 & 7. Admin KYC review & approval
            resp = await client.post(f"/api/v1/admin/kyc/{user_id}/decision", json={"status": "VERIFIED", "reason": "Looks good"}, headers=a_headers)
            assert resp.status_code == 200
            
            # 8. Admin assigns credit limit
            resp = await client.post(f"/api/v1/admin/credit-accounts/{user_id}", json={"approved_limit": 50000}, headers=a_headers)
            assert resp.status_code == 200
            account_id = resp.json()["id"]
            
            # 9. Borrower sees approved credit
            resp = await client.get("/api/v1/credit/me/account", headers=b_headers)
            assert resp.status_code == 200
            assert resp.json()["approved_limit"] == "50000.00"
            assert resp.json()["available_credit"] == "50000.00"
            
            # 12. Bank account addition
            resp = await client.post("/api/v1/users/me/bank-accounts", json={
                "account_holder_name": "E2E Borrower", "bank_name": "Test Bank", 
                "account_number": "000111222333", "ifsc_code": "TEST0001234"
            }, headers=b_headers)
            bank_id = resp.json()["id"]
            
            # 10 & 13. Borrower requests withdrawal (Provider mock succeeds)
            mock_razorpayx.state_override = "processing"
            resp = await client.post("/api/v1/credit/withdraw", json={
                "amount": 10000,
                "bank_account_id": bank_id,
                "purpose": "Emergency"
            }, headers=b_headers)
            assert resp.status_code == 200
            withdrawal_id = resp.json()["id"]
            
            # Check exposure after INITIATED/PROCESSING
            resp = await client.get("/api/v1/credit/me/account", headers=b_headers)
            # Exposure should include the pending amount to prevent double spending
            assert Decimal(resp.json()["outstanding_exposure"]) == Decimal("10000.00")
            
            # 15. RazorpayX webhook for processed
            webhook_payload = {
                "event": "payout.processed",
                "payload": {
                    "payout": {
                        "entity": {
                            "id": mock_razorpayx.payout_id,
                            "reference_id": withdrawal_id
                        }
                    }
                }
            }
            resp = await client.post("/api/v1/webhooks/razorpayx", json=webhook_payload, headers={"X-Razorpay-Signature": "valid_sig"})
            assert resp.status_code == 200
            
            # 16-18. Check withdrawal PROCESSED and Ledger created
            resp = await client.get("/api/v1/credit/me/account", headers=b_headers)
            assert Decimal(resp.json()["outstanding_exposure"]) == Decimal("10000.00")
            assert Decimal(resp.json()["available_credit"]) == Decimal("40000.00")
            
            # 19-20. Razorpay repayment webhook (payment.captured)
            payment_ref = f"pay_{uuid.uuid4().hex[:14]}"
            repayment_payload = {
                "event": "payment.captured",
                "payload": {
                    "payment": {
                        "entity": {
                            "id": payment_ref,
                            "amount": 500000, # 5000.00 in paise
                            "currency": "INR",
                            "notes": {
                                "account_id": account_id
                            }
                        }
                    }
                }
            }
            resp = await client.post("/api/v1/webhooks/razorpay", json=repayment_payload, headers={"X-Razorpay-Signature": "valid_sig"})
            assert resp.status_code == 200
            
            # 21-23. Repayment ledger entry created, available credit restored
            resp = await client.get("/api/v1/credit/me/account", headers=b_headers)
            # Exposure drops by 5000 -> 5000
            assert Decimal(resp.json()["outstanding_exposure"]) == Decimal("5000.00")
            # Available increases by 5000 -> 45000
            assert Decimal(resp.json()["available_credit"]) == Decimal("45000.00")
