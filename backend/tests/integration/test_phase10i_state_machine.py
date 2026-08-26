import pytest
import uuid
from httpx import AsyncClient, ASGITransport
from app.main import app

@pytest.mark.asyncio
async def test_invalid_application_state_transitions(setup_lender_product):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Register & Login Borrower
        unique_email = f"borrower_state_{uuid.uuid4()}@example.com"
        await client.post("/api/v1/auth/register", json={
            "email": unique_email, "password": "SecurePassword123!", "first_name": "Test", "last_name": "Borrower", "user_type": "BORROWER"
        })
        resp = await client.post("/api/v1/auth/login", json={"email": unique_email, "password": "SecurePassword123!"})
        headers = {"Authorization": f"Bearer {resp.json()['access_token']}"}

        # Setup KYC & Profile
        await client.put("/api/v1/users/me/profile", json={"dob": "1990-01-01"}, headers=headers)
        await client.post("/api/v1/users/me/addresses", json={"address_type": "CURRENT", "address_line1": "123", "city": "City", "state": "NY", "country": "US", "postal_code": "10001", "is_current": True}, headers=headers)
        await client.post("/api/v1/users/me/employments", json={"employer_name": "Corp", "employment_type": "FULL_TIME", "monthly_income": 5000}, headers=headers)
        await client.post("/api/v1/users/me/bank-accounts", json={"account_holder_name": "Test", "bank_name": "Bank", "account_number": "123", "ifsc_code": "IFSC"}, headers=headers)
        
        # KYC
        resp = await client.post("/api/v1/documents/upload", data={"document_type_code": "ID_PROOF"}, files={"file": ("passport.jpg", b"dummy content", "image/jpeg")}, headers=headers)
        document_id = resp.json()["id"]
        await client.post("/api/v1/kyc/verify", json={"kyc_type": "IDENTITY", "document_type_code": "ID_PROOF", "document_id": document_id}, headers=headers)

        # Create App
        resp = await client.post("/api/v1/loan-applications", json={
            "loan_product_id": str(setup_lender_product["product_id"]), "requested_amount": 5000, "requested_tenure": 12, "purpose": "Test"
        }, headers=headers)
        app_id = resp.json()["id"]

        # Submit (Valid)
        resp1 = await client.post(f"/api/v1/loan-applications/{app_id}/submit", headers=headers)
        assert resp1.status_code == 200, resp1.json()
        assert resp1.json()["status"] == "SUBMITTED", resp1.json()

        # Submit Again (Invalid)
        resp = await client.post(f"/api/v1/loan-applications/{app_id}/submit", headers=headers)
        if resp.status_code != 400:
            print("Response:", resp.json())
        assert resp.status_code == 400
        assert "Only DRAFT applications can be submitted" in resp.json()["message"] or "already submitted" in resp.json()["message"].lower()

@pytest.mark.asyncio
async def test_invalid_match_state_transitions(setup_lender_product):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Register & Login Lender Admin
        lender_email = f"lender_state_{uuid.uuid4()}@example.com"
        await client.post("/api/v1/auth/register", json={
            "email": lender_email, "password": "SecurePassword123!", "first_name": "Test", "last_name": "Lender", "user_type": "LENDER_ADMIN"
        })
        # Note: We need to assign this user to the lender. In setup_lender_product, we don't have the lender_admin user.
        # So this requires a bit of setup.
