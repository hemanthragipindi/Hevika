import pytest
import asyncio
import uuid
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.unit_of_work import UnitOfWork

@pytest.mark.asyncio
async def test_concurrent_lender_match_updates(setup_lender_product):
    # This test simulates multiple concurrent requests trying to update the same match
    async with AsyncClient(transport=ASGITransport(app=app, raise_app_exceptions=False), base_url="http://test") as client:
        # Setup Borrower
        borrower_email = f"borrower_conc_{uuid.uuid4()}@example.com"
        await client.post("/api/v1/auth/register", json={
            "email": borrower_email, "password": "SecurePassword123!", "first_name": "Borrower", "last_name": "Conc", "user_type": "BORROWER"
        })
        resp = await client.post("/api/v1/auth/login", json={"email": borrower_email, "password": "SecurePassword123!"})
        b_headers = {"Authorization": f"Bearer {resp.json()['access_token']}"}

        # Borrower completes profile, etc. (minimal required for eligibility)
        await client.put("/api/v1/users/me/profile", json={"dob": "1990-01-01"}, headers=b_headers)
        await client.post("/api/v1/users/me/addresses", json={"address_type": "CURRENT", "address_line1": "123", "city": "City", "state": "CA", "postal_code": "90001", "country": "US", "is_current": True}, headers=b_headers)
        await client.post("/api/v1/users/me/employments", json={"employer_name": "Acme", "employment_type": "FULL_TIME", "monthly_income": 8000}, headers=b_headers)
        await client.post("/api/v1/users/me/bank-accounts", json={"account_holder_name": "Test", "bank_name": "Bank", "account_number": "123", "ifsc_code": "IFSC"}, headers=b_headers)

        resp = await client.post("/api/v1/documents/upload", data={"document_type_code": "ID_PROOF"}, files={"file": ("passport.jpg", b"dummy content", "image/jpeg")}, headers=b_headers)
        document_id = resp.json()["id"]
        await client.post("/api/v1/kyc/verify", json={"kyc_type": "IDENTITY", "document_type_code": "ID_PROOF", "document_id": document_id}, headers=b_headers)
        
        # Approve KYC
        async with UnitOfWork() as uow:
            user = await uow.users.get_by_email(borrower_email)
            kyc = await uow.kyc_records.get_by_user_id(user.id)
            kyc[0].status = "VERIFIED"
            await uow.kyc_records.update(kyc[0])
            await uow.commit()

        # Create and submit application
        resp = await client.post("/api/v1/loan-applications", json={
            "loan_product_id": str(setup_lender_product["product_id"]), "requested_amount": 5000, "requested_tenure": 12, "purpose": "Test"
        }, headers=b_headers)
        app_id = resp.json()["id"]

        resp = await client.post(f"/api/v1/loan-applications/{app_id}/submit", headers=b_headers)
        assert resp.status_code == 200

        # Wait for match to be created
        resp = await client.get(f"/api/v1/lender-matches/application/{app_id}", headers=b_headers)
        assert resp.status_code == 200, resp.json()
        matches = resp.json()
        assert len(matches) > 0
        match_id = matches[0]["id"]

        # Setup Lender Admin
        lender_admin_email = f"lender_admin_{uuid.uuid4()}@example.com"
        await client.post("/api/v1/auth/register", json={
            "email": lender_admin_email, "password": "SecurePassword123!", "first_name": "Admin", "last_name": "Lender", "user_type": "LENDER_ADMIN"
        })
        resp = await client.post("/api/v1/auth/login", json={"email": lender_admin_email, "password": "SecurePassword123!"})
        l_headers = {"Authorization": f"Bearer {resp.json()['access_token']}"}

        # Link Lender Admin to Lender A
        async with UnitOfWork() as uow:
            user = await uow.users.get_by_email(lender_admin_email)
            lender_id = setup_lender_product["lender_id"]
            await uow.lender_users.create(user_id=user.id, lender_id=lender_id)
            await uow.commit()

        # Concurrently send ACCEPT and REJECT to the same match
        async def accept_match():
            return await client.post(f"/api/v1/loan-offers/match/{match_id}/respond", json={
                "decision": "ACCEPT",
                "loan_amount": 5000,
                "tenure": 12,
                "interest_rate": 10.0,
                "interest_rate_type": "FIXED"
            }, headers=l_headers)

        async def reject_match():
            return await client.post(f"/api/v1/loan-offers/match/{match_id}/respond", json={"decision": "REJECT", "rejection_reason": "Testing"}, headers=l_headers)

        results = await asyncio.gather(accept_match(), reject_match())
        
        status_codes = [r.status_code for r in results]
        # One should succeed (200), one should fail (400 or 409 depending on state machine logic)
        assert 200 in status_codes
        
        # Determine which one succeeded and check the state
        resp = await client.get(f"/api/v1/lender-matches/application/{app_id}", headers=b_headers)
        match_status = resp.json()[0]["status"]
        assert match_status in ["ACCEPTED", "REJECTED"]
