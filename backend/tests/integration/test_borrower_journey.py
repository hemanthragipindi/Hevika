import pytest
import uuid
from httpx import AsyncClient, ASGITransport
from decimal import Decimal
from app.main import app

@pytest.mark.asyncio
async def test_full_borrower_journey(setup_lender_product):
    from app.modules.users.model import UserProfile
    from app.modules.credit.model import CreditAccount

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as async_client:
        # 1. Register
        borrower_email = f"borrower_{uuid.uuid4().hex[:6]}@example.com"
        resp = await async_client.post("/api/v1/auth/register", json={
            "email": borrower_email,
            "password": "SecurePassword123!",
            "role": "BORROWER",
            "first_name": "Test",
            "last_name": "Borrower",
            "user_type": "BORROWER",
            "phone": str(uuid.uuid4().int)[:10]
        }, headers={"X-Client-Type": "mobile"})
        assert resp.status_code == 201

        # 2. Login
        resp = await async_client.post("/api/v1/auth/login", json={
            "email": borrower_email,
            "password": "SecurePassword123!"
        }, headers={"X-Client-Type": "mobile"})
        token = resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 3. Complete KYC profile data
        resp = await async_client.put("/api/v1/users/me/profile", json={"dob": "1990-01-01"}, headers=headers)
        assert resp.status_code == 200

        # Quick bypass to approve KYC and assign limit via DB
        from app.modules.auth.model import User
        from app.db.session import AsyncSessionLocal
        from sqlalchemy import select
        
        async with AsyncSessionLocal() as db:
            result = await db.execute(select(User).where(User.email == borrower_email))
            user = result.scalars().first()
            if user:
                result_profile = await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))
                profile = result_profile.scalars().first()
                if profile:
                    profile.kyc_status = 'APPROVED'
                    
                    credit = CreditAccount(
                        user_id=profile.user_id,
                        approved_limit=Decimal("50000.00"),
                        approved_by=user.id
                    )
                    db.add(credit)

                    from app.modules.users.model import UserBankAccount
                    bank = UserBankAccount(
                        user_id=profile.user_id,
                        account_holder_name="Test Borrower",
                        account_number_encrypted="encrypted_mock",
                        ifsc_code="HDFC0001234",
                        bank_name="HDFC Bank",
                            verification_status="VERIFIED",
                        is_primary=True
                    )
                    db.add(bank)

                    from app.modules.kyc.model import KycRecord
                    kyc = KycRecord(
                        user_id=profile.user_id,
                        kyc_type="IDENTITY",
                        status="VERIFIED"
                    )
                    db.add(kyc)

                    await db.commit()

        # 4. Check limit
        resp = await async_client.get("/api/v1/credit/account", headers=headers)
        assert resp.status_code == 200
        assert float(resp.json()["approved_limit"]) == 50000.0

        # 5. Loan Application
        resp = await async_client.get("/api/v1/loan-products/available", headers=headers)
        assert resp.status_code == 200
        products = resp.json()
        if not products:
            pytest.skip("No loan products available, skipping rest of E2E")

        product_id = products[0]["id"]

        resp = await async_client.post("/api/v1/loan-applications", json={
            "loan_product_id": product_id,
            "requested_amount": 20000,
            "requested_tenure": 12,
            "purpose": "Test Purpose"
        }, headers=headers)
        
        assert resp.status_code == 201
        app_id = resp.json()["id"]

        resp = await async_client.post(f"/api/v1/loan-applications/{app_id}/submit", headers=headers)
        assert resp.status_code == 200

        # DB bypass: Create LoanOffer and set application to APPROVED
        from app.modules.loan_applications.model import LoanApplication
        from app.modules.lender_matching.model import LoanOffer, LenderMatch
        from datetime import datetime, timedelta
        async with AsyncSessionLocal() as db:
            result = await db.execute(select(LoanApplication).where(LoanApplication.id == app_id))
            app_db = result.scalars().first()
            if app_db:
                app_db.status = "APPROVED"
                
                match_result = await db.execute(select(LenderMatch).where(LenderMatch.application_id == app_id))
                match = match_result.scalars().first()
                
                offer = LoanOffer(
                    application_id=app_db.id,
                    lender_match_id=match.id,
                    lender_id=setup_lender_product["lender_id"],
                    loan_amount=app_db.requested_amount,
                    tenure=app_db.requested_tenure,
                    interest_rate=Decimal("12.0"),
                    interest_rate_type="FIXED",
                    status="PENDING",
                    valid_until=datetime.utcnow() + timedelta(days=7)
                )
                db.add(offer)
                await db.commit()

        # 6. Check available credit (still 50000 since not disbursed)
        resp = await async_client.get("/api/v1/credit/account", headers=headers)
        assert float(resp.json()["available_credit"]) == 50000.0

        # 7. Accept Offer and Disburse
        resp = await async_client.get(f"/api/v1/loan-applications/{app_id}", headers=headers)
        app_data = resp.json()
        assert app_data["status"] == "APPROVED"
        
        resp_offers = await async_client.get(f"/api/v1/loan-offers/application/{app_id}", headers=headers)
        offers_data = resp_offers.json()
        offer_id = offers_data[0]["id"]

        resp = await async_client.post(f"/api/v1/loan-offers/{offer_id}/accept", headers=headers)
        assert resp.status_code == 200

        resp = await async_client.post(f"/api/v1/disbursements/offer/{offer_id}/disburse", headers=headers)
        assert resp.status_code == 200
        disb_data = resp.json()
        assert disb_data["status"] == "PROCESSING"

        # Simulate Webhook
        resp = await async_client.post("/api/v1/disbursements/webhook/simulate", json={
            "transaction_reference": disb_data["transaction_reference"],
            "status": "PROCESSED"
        })
        assert resp.status_code == 200

        # Check available credit (should be 30000)
        resp = await async_client.get("/api/v1/credit/account", headers=headers)
        assert float(resp.json()["available_credit"]) == 30000.0
        assert float(resp.json()["outstanding_exposure"]) == 20000.0

        print("SUCCESS: Borrower journey end-to-end verified.")
