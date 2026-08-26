import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.session import get_db
from sqlalchemy import text
import uuid
from datetime import datetime, date



@pytest.mark.asyncio
async def test_full_borrower_journey_success(setup_lender_product):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Register
        unique_email = f"borrower_{uuid.uuid4()}@example.com"
        register_data = {
            "email": unique_email,
            "password": "SecurePassword123!",
            "first_name": "Test",
            "last_name": "Borrower",
            "user_type": "BORROWER"
        }
        resp = await client.post("/api/v1/auth/register", json=register_data)
        assert resp.status_code == 201
        
        # Login
        resp = await client.post("/api/v1/auth/login", json={"email": unique_email, "password": "SecurePassword123!"})
        assert resp.status_code == 200
        token = resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # 2. Update Profile (age > 21)
        profile_update = {
            "dob": "1990-01-01"
        }
        resp = await client.put("/api/v1/users/me/profile", json=profile_update, headers=headers)
        assert resp.status_code == 200

        # Add Address
        address_data = {
            "address_type": "CURRENT",
            "address_line1": "123 Main St",
            "city": "Metropolis",
            "state": "NY",
            "country": "US",
            "postal_code": "10001",
            "is_current": True
        }
        resp = await client.post("/api/v1/users/me/addresses", json=address_data, headers=headers)
        assert resp.status_code == 200

        # Add Employment
        employment_data = {
            "employer_name": "Test Corp",
            "employment_type": "FULL_TIME",
            "monthly_income": 5000
        }
        resp = await client.post("/api/v1/users/me/employments", json=employment_data, headers=headers)
        assert resp.status_code == 200

        # Add Bank Account
        bank_data = {
            "account_holder_name": "Test Borrower",
            "bank_name": "Test Bank",
            "account_number": "123456789",
            "ifsc_code": "TEST0001234"
        }
        resp = await client.post("/api/v1/users/me/bank-accounts", json=bank_data, headers=headers)
        assert resp.status_code == 200
        
        # Upload Document
        files = {"file": ("passport.jpg", b"dummy content", "image/jpeg")}
        data = {"document_type_code": "ID_PROOF"}
        resp = await client.post("/api/v1/documents/upload", data=data, files=files, headers=headers)
        assert resp.status_code == 200
        document_id = resp.json()["id"]

        # Submit KYC
        kyc_data = {
            "kyc_type": "IDENTITY",
            "document_type_code": "ID_PROOF",
            "document_id": document_id
        }
        resp = await client.post("/api/v1/kyc/verify", json=kyc_data, headers=headers)
        assert resp.status_code == 200
        assert resp.json()["status"] == "VERIFIED"
        
        # Eligibility Preview
        preview_data = {
            "loan_product_id": str(setup_lender_product["product_id"])
        }
        resp = await client.post("/api/v1/eligibility/preview", json=preview_data, headers=headers)
        assert resp.status_code == 200
        assert resp.json()["eligible"] is True
        
        # Create Application
        app_data = {
            "loan_product_id": str(setup_lender_product["product_id"]),
            "requested_amount": 5000,
            "requested_tenure": 12,
            "purpose": "Test"
        }
        resp = await client.post("/api/v1/loan-applications", json=app_data, headers=headers)
        assert resp.status_code == 201
        app_id = resp.json()["id"]
        assert resp.json()["status"] == "DRAFT"
        
        # Submit Application
        resp = await client.post(f"/api/v1/loan-applications/{app_id}/submit", headers=headers)
        assert resp.status_code == 200
        assert resp.json()["status"] == "SUBMITTED"
        
        # Verify Matching
        resp = await client.get(f"/api/v1/lender-matches/application/{app_id}", headers=headers)
        assert resp.status_code == 200
        matches = resp.json()
        assert len(matches) > 0
        match_id = matches[0]["id"]
        assert matches[0]["status"] == "MATCHED"

@pytest.mark.asyncio
async def test_borrower_eligibility_failure(setup_lender_product):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Register
        unique_email = f"fail_{uuid.uuid4()}@example.com"
        resp = await client.post("/api/v1/auth/register", json={"email": unique_email, "password": "SecurePassword123!", "first_name": "A", "last_name": "B"})
        assert resp.status_code == 201

        resp = await client.post("/api/v1/auth/login", json={"email": unique_email, "password": "SecurePassword123!"})
        
        # If registration password rules reject 'Pass!', let's use the valid one
        if resp.status_code != 200:
            await client.post("/api/v1/auth/register", json={"email": unique_email, "password": "SecurePassword123!", "first_name": "A", "last_name": "B"})
            resp = await client.post("/api/v1/auth/login", json={"email": unique_email, "password": "SecurePassword123!"})
            
        token = resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        resp = await client.get("/api/v1/auth/me", headers=headers)
        user_id = resp.json()["id"]
        
        # Update Profile (age < 21) -> Fails MIN_AGE > 21 rule
        resp = await client.put(f"/api/v1/users/{user_id}/profile", json={"dob": "2015-01-01"}, headers=headers)
        
        # Upload Document
        files = {"file": ("passport.jpg", b"dummy content", "image/jpeg")}
        data = {"document_type_code": "ID_PROOF"}
        resp = await client.post("/api/v1/documents/upload", data=data, files=files, headers=headers)
        assert resp.status_code == 200
        document_id = resp.json()["id"]

        # Submit KYC so KYC_REQUIRED doesn't fail
        resp = await client.post("/api/v1/kyc/verify", json={"kyc_type": "IDENTITY", "document_type_code": "ID_PROOF", "document_id": document_id}, headers=headers)
        
        # Create Application
        app_data = {
            "loan_product_id": str(setup_lender_product["product_id"]),
            "requested_amount": 5000,
            "requested_tenure": 12
        }
        resp = await client.post("/api/v1/loan-applications", json=app_data, headers=headers)
        app_id = resp.json()["id"]
        
        # Submit Application -> Should fail eligibility
        resp = await client.post(f"/api/v1/loan-applications/{app_id}/submit", headers=headers)
        assert resp.status_code == 200
        # Wait, the router might return 200 but keep it in DRAFT
        assert resp.json()["status"] == "DRAFT"
        
        # We can also check /eligibility/preview
        resp = await client.post("/api/v1/eligibility/preview", json={"loan_product_id": str(setup_lender_product["product_id"])}, headers=headers)
        assert resp.json()["eligible"] is False
        failed_rules = [r["rule"] for r in resp.json()["failed_rules"]]
        assert any("AGE_RULE" in r for r in failed_rules)

@pytest.mark.asyncio
async def test_tenant_isolation(setup_lender_product):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # User A
        email_a = f"usera_{uuid.uuid4()}@example.com"
        resp = await client.post("/api/v1/auth/register", json={"email": email_a, "password": "SecurePassword123!", "first_name": "A", "last_name": "B"})
        assert resp.status_code == 201
        resp_a = await client.post("/api/v1/auth/login", json={"email": email_a, "password": "SecurePassword123!"})
        headers_a = {"Authorization": f"Bearer {resp_a.json()['access_token']}"}
        
        # User B
        email_b = f"userb_{uuid.uuid4()}@example.com"
        resp = await client.post("/api/v1/auth/register", json={"email": email_b, "password": "SecurePassword123!", "first_name": "B", "last_name": "C"})
        assert resp.status_code == 201
        resp_b = await client.post("/api/v1/auth/login", json={"email": email_b, "password": "SecurePassword123!"})
        headers_b = {"Authorization": f"Bearer {resp_b.json()['access_token']}"}
        
        # User A creates application
        app_data = {
            "loan_product_id": str(setup_lender_product["product_id"]),
            "requested_amount": 5000,
            "requested_tenure": 12
        }
        resp = await client.post("/api/v1/loan-applications", json=app_data, headers=headers_a)
        app_id_a = resp.json()["id"]
        
        # User B tries to GET User A's application
        resp = await client.get(f"/api/v1/loan-applications/{app_id_a}", headers=headers_b)
        # Should be 404 or 403
        assert resp.status_code in [404, 403]
