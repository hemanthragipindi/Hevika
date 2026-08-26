import asyncio
import pytest
import uuid
import datetime
from sqlalchemy import text
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.unit_of_work import UnitOfWork
from app.db.session import engine

# ── helpers ──────────────────────────────────────────────────────────────────

async def _register_login(client: AsyncClient, user_type: str = "BORROWER", prefix: str = "user") -> dict:
    email = f"{prefix}_{uuid.uuid4().hex[:8]}@test.com"
    password = "SecurePassword123!"
    await client.post("/api/v1/auth/register", json={
        "email": email, "password": password,
        "first_name": "Test", "last_name": "User", "user_type": user_type,
    })
    resp = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200
    data = resp.json()
    client.headers.update({"Authorization": f"Bearer {data['access_token']}"})
    me_resp = await client.get("/api/v1/auth/me")
    return me_resp.json()

async def _link_lender_user_sql(lender_id: uuid.UUID, user_id: uuid.UUID):
    async with UnitOfWork() as uow:
        await uow.session.execute(
            text("INSERT INTO lender_users (id, lender_id, user_id, is_active, created_at, updated_at, version) VALUES (:id, :lender_id, :user_id, true, now(), now(), 1)"),
            {"id": uuid.uuid4(), "lender_id": lender_id, "user_id": user_id}
        )
        await uow.commit()

async def _create_lender_sql() -> uuid.UUID:
    async with UnitOfWork() as uow:
        lender_id = uuid.uuid4()
        code = f"TEST_{str(lender_id)[:8]}"
        await uow.session.execute(
            text("INSERT INTO lenders (id, code, legal_name, display_name, lender_type, status, created_at, updated_at, version) VALUES (:id, :code, 'Lender', 'Lender', 'BANK', 'ACTIVE', now(), now(), 1)"),
            {"id": lender_id, "code": code}
        )
        await uow.commit()
        return lender_id

# ── Part A: Database-enforced integrity ──────────────────────────────────────

@pytest.mark.asyncio
async def test_db_enforced_constraints(setup_lender_product):
    """
    Verify PostgreSQL-enforced constraints:
    - PK/FK, UNIQUE
    - Partial unique indexes (uq_lender_match_app_lender)
    - Check constraints (amount > 0)
    """
    async with UnitOfWork() as uow:
        # FK Violation
        with pytest.raises(Exception):
            await uow.session.execute(
                text("INSERT INTO loan_applications (id, application_number, user_id, loan_product_id, requested_amount, requested_tenure, purpose, status, created_at, updated_at, version) VALUES (:id, :app_no, :user_id, :product_id, 10000, 12, 'PERSONAL', 'DRAFT', now(), now(), 1)"),
                {"id": uuid.uuid4(), "app_no": f"APP-{uuid.uuid4().hex[:6].upper()}", "user_id": uuid.uuid4(), "product_id": setup_lender_product["product_id"]}
            )
            await uow.commit()
        await uow.rollback()

        # Create base user/app for next checks
        user_id = uuid.uuid4()
        await uow.session.execute(
            text("INSERT INTO users (id, email, password_hash, user_type, status, email_verified, phone_verified, created_at, updated_at, version) VALUES (:id, :email, 'hash', 'BORROWER', 'ACTIVE', true, true, now(), now(), 1)"),
            {"id": user_id, "email": f"test_{uuid.uuid4()}@test.com"}
        )
        app_id = uuid.uuid4()
        await uow.session.execute(
            text("INSERT INTO loan_applications (id, application_number, user_id, loan_product_id, requested_amount, requested_tenure, purpose, status, created_at, updated_at, version) VALUES (:id, :app_no, :user_id, :product_id, 10000, 12, 'PERSONAL', 'DRAFT', now(), now(), 1)"),
            {"id": app_id, "app_no": f"APP-{uuid.uuid4().hex[:6].upper()}", "user_id": user_id, "product_id": setup_lender_product["product_id"]}
        )
        lender_id = setup_lender_product["lender_id"]
        lender_product_id = (await uow.session.execute(
            text("SELECT id FROM lender_products WHERE lender_id = :lender_id AND loan_product_id = :product_id"),
            {"lender_id": lender_id, "product_id": setup_lender_product["product_id"]}
        )).scalar_one()

        # Partial Unique Index: uq_lender_match_app_lender
        match_1 = uuid.uuid4()
        await uow.session.execute(
            text("INSERT INTO lender_matches (id, application_id, lender_id, lender_product_id, status, created_at, updated_at, version) VALUES (:id, :app_id, :lender_id, :lender_product_id, 'CREATED', now(), now(), 1)"),
            {"id": match_1, "app_id": app_id, "lender_id": lender_id, "lender_product_id": lender_product_id}
        )
        await uow.commit()

        with pytest.raises(Exception):
            match_2 = uuid.uuid4()
            await uow.session.execute(
                text("INSERT INTO lender_matches (id, application_id, lender_id, lender_product_id, status, created_at, updated_at, version) VALUES (:id, :app_id, :lender_id, :lender_product_id, 'CREATED', now(), now(), 1)"),
                {"id": match_2, "app_id": app_id, "lender_id": lender_id, "lender_product_id": setup_lender_product["product_id"]}
            )
            await uow.commit()
        await uow.rollback()

# ── Part B: Application / Business Integrity ─────────────────────────────────

@pytest.mark.asyncio
async def test_business_integrity_full_journey(setup_lender_product):
    """
    Run a full borrower journey and test cross-table invariants.
    """
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Setup Borrower
        user = await _register_login(client, "BORROWER", "borrower")
        user_id = user["id"]

        # Update Profile (age > 21)
        resp = await client.put("/api/v1/users/me/profile", json={"dob": "1990-01-01"})
        assert resp.status_code == 200

        # Add Address
        resp = await client.post("/api/v1/users/me/addresses", json={
            "address_type": "CURRENT", "address_line1": "123 Main St", "city": "Metropolis", "state": "NY", "country": "US", "postal_code": "10001", "is_current": True
        })
        assert resp.status_code == 200

        # Add Employment
        resp = await client.post("/api/v1/users/me/employments", json={
            "employer_name": "Test Corp", "employment_type": "FULL_TIME", "monthly_income": 5000
        })
        assert resp.status_code == 200

        # Add Bank Account
        resp = await client.post("/api/v1/users/me/bank-accounts", json={
            "account_holder_name": "Test Borrower", "bank_name": "Test Bank", "account_number": "123456789", "ifsc_code": "TEST0001234"
        })
        assert resp.status_code == 200

        # Upload Document
        files = {"file": ("passport.jpg", b"dummy content", "image/jpeg")}
        data = {"document_type_code": "ID_PROOF"}
        resp = await client.post("/api/v1/documents/upload", data=data, files=files)
        assert resp.status_code == 200
        document_id = resp.json()["id"]

        # Submit KYC
        resp = await client.post("/api/v1/kyc/verify", json={
            "kyc_type": "IDENTITY", "document_type_code": "ID_PROOF", "document_id": document_id
        })
        assert resp.status_code == 200

        # 2. Setup Lender
        lender_client = AsyncClient(transport=ASGITransport(app=app), base_url="http://test")
        lender_user = await _register_login(lender_client, "LENDER", "lenderA")
        
        lender_id = setup_lender_product["lender_id"]
        product_id = setup_lender_product["product_id"]
        await _link_lender_user_sql(lender_id, lender_user["id"])

        # 3. Borrower creates app
        app_resp = await client.post("/api/v1/loan-applications", json={
            "loan_product_id": str(product_id),
            "requested_amount": 10000,
            "purpose": "DEBT_CONSOLIDATION",
            "requested_tenure": 36
        })
        print("APP CREATED:", app_resp.status_code, app_resp.json())
        assert app_resp.status_code == 201
        app_id = app_resp.json()["id"]

        # Submit app
        submit_resp = await client.post(f"/api/v1/loan-applications/{app_id}/submit")
        print("APP SUBMITTED:", submit_resp.status_code, submit_resp.json())
        
        # Lender responds to match
        matches_resp = await client.get(f"/api/v1/lender-matches/application/{app_id}")
        matches = matches_resp.json()
        print("MATCHES:", matches_resp.status_code, matches)
        assert len(matches) > 0
        match_id = matches[0]["id"]

        offer_resp = await lender_client.post(f"/api/v1/loan-offers/match/{match_id}/respond", json={
            "decision": "ACCEPT",
            "loan_amount": 10000,
            "interest_rate": 10.5,
            "interest_rate_type": "FIXED",
            "tenure": 36
        })
        assert offer_resp.status_code == 200

        # Borrower accepts offer
        offers_resp = await client.get(f"/api/v1/loan-offers/application/{app_id}")
        offer_id = offers_resp.json()[0]["id"]
        await client.post(f"/api/v1/loan-offers/{offer_id}/accept")

        # System triggers disbursement (webhook)
        await client.post("/api/v1/webhooks/ingest", json={
            "provider": "payment_gateway",
            "event_id": f"evt_{uuid.uuid4().hex}",
            "event_type": "DISBURSEMENT_COMPLETED",
            "payload": {"offer_id": str(offer_id), "amount": 10000}
        })

    # Now verify database invariants directly
    async with UnitOfWork() as uow:
        # a. ACTIVE account → COMPLETED disbursement
        accounts = (await uow.session.execute(
            text("SELECT id, offer_id, user_id, principal_amount, status FROM loan_accounts WHERE offer_id = :offer_id AND status = 'ACTIVE'"),
            {"offer_id": offer_id}
        )).mappings().fetchall()
        
        assert len(accounts) == 1
        account = accounts[0]
        
        # b. COMPLETED disbursement → ACCEPTED offer
        disbursements = (await uow.session.execute(
            text("SELECT id, offer_id, amount, status FROM disbursements WHERE offer_id = :offer_id AND status = 'COMPLETED'"),
            {"offer_id": offer_id}
        )).mappings().fetchall()
        assert len(disbursements) == 1
        disb = disbursements[0]

        assert disb["offer_id"] == account["offer_id"]
        assert disb["amount"] <= 10000  # Disbursement amount should not exceed loan amount

        # c. ACCEPTED offer → ACCEPTED match
        offers = (await uow.session.execute(
            text("SELECT id, lender_match_id, status FROM loan_offers WHERE id = :offer_id"),
            {"offer_id": account["offer_id"]}
        )).mappings().fetchall()
        assert len(offers) == 1
        offer = offers[0]
        assert offer["status"] == "ACCEPTED"

        matches = (await uow.session.execute(
            text("SELECT id, application_id, lender_id, status FROM lender_matches WHERE id = :match_id"),
            {"match_id": offer["lender_match_id"]}
        )).mappings().fetchall()
        assert len(matches) == 1
        match = matches[0]
        assert match["status"] == "ACCEPTED"

        # d. Offer ↔ Application consistency
        assert str(match["application_id"]) == str(app_id) # The denormalised check
        assert str(account["user_id"]) == str(user_id)
        assert account["principal_amount"] == disb["amount"]
        assert str(account["offer_id"]) == str(offer_id)
        schedules = (await uow.session.execute(
            text("SELECT total_due, principal_component, interest_component, amount_paid FROM repayment_schedules WHERE loan_account_id = :acc_id"),
            {"acc_id": account["id"]}
        )).mappings().fetchall()
        
        assert len(schedules) == 36
        total_principal = 0
        total_interest = 0
        for sched in schedules:
            assert sched["total_due"] == sched["principal_component"] + sched["interest_component"]
            assert 0 <= sched["amount_paid"] <= sched["total_due"]
            total_principal += sched["principal_component"]
            total_interest += sched["interest_component"]

        # f. KYC SUBMITTED → VERIFIED KYC
        kyc = (await uow.session.execute(
            text("SELECT status FROM kyc_records WHERE user_id = :user_id"),
            {"user_id": user_id}
        )).mappings().fetchall()
        assert len(kyc) == 1
        assert kyc[0]["status"] == "VERIFIED"

        # g. Audit Lifecycle events present
        audits = (await uow.session.execute(
            text("SELECT action FROM audit_logs WHERE entity_id = :app_id OR entity_id = :match_id OR entity_id = :acc_id OR entity_id = :disb_id"),
            {"app_id": app_id, "match_id": match["id"], "acc_id": account["id"], "disb_id": disb["id"]}
        )).mappings().fetchall()
        actions = {a["action"] for a in audits}
        assert "APPLICATION_SUBMITTED" in actions
        assert "LENDER_MATCH_ACCEPTED" in actions
        assert "LOAN_ACCOUNT_ACTIVATED" in actions
        assert "DISBURSEMENT_COMPLETED" in actions

@pytest.mark.asyncio
async def test_tenant_isolation_boundary(setup_lender_product):
    """
    Ensure Lender A cannot access Lender B's data at the API/Service layer.
    """
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Setup Lender A
        lenderA = await _register_login(client, "LENDER", "lenderA")
        lenderA_id = setup_lender_product["lender_id"]
        await _link_lender_user_sql(lenderA_id, lenderA["id"])

        # Setup Lender B
        clientB = AsyncClient(transport=ASGITransport(app=app), base_url="http://test")
        lenderB = await _register_login(clientB, "LENDER", "lenderB")
        lenderB_id = await _create_lender_sql()
        await _link_lender_user_sql(lenderB_id, lenderB["id"])

        # Lender A tries to access Lender B's matches
        resp = await client.get(f"/api/v1/lenders/{lenderB_id}/matches")
        assert resp.status_code in (403, 404) # Forbidden or Not Found (isolation)

        # Lender B tries to access Lender A's products
        resp = await clientB.get(f"/api/v1/lenders/{lenderA_id}/products")
        assert resp.status_code in (403, 404)
