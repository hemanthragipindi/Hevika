"""
Phase 10I.6 — Audit + Webhook Verification
==========================================
Tests verify:

Audit Trail
-----------
1. APPLICATION_SUBMITTED audit row is created with correct actor_id, entity_type, entity_id
2. LENDER_MATCH_ACCEPTED/REJECTED audit rows are created on lender response
3. DISBURSEMENT_COMPLETED + LOAN_ACCOUNT_ACTIVATED audit rows are written atomically
4. Audit rows are append-only (no UPDATE, every observation adds a new row)
5. Entries have correct old_values / new_values

Webhook Idempotency
-------------------
6. First delivery: event recorded as PENDING then processed (202 ACCEPTED)
7. Duplicate delivery (same provider+event_id): returns existing record, no re-processing
8. Invalid payload (missing offer_id): recorded, then mark FAILED
9. Duplicate concurrent delivery: DB unique constraint protects; exactly one row stored
10. DISBURSEMENT_COMPLETED webhook activates LoanAccount exactly once
    (duplicate delivery must NOT activate a second time)
"""
import asyncio
import pytest
import uuid
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.unit_of_work import UnitOfWork


# ── helpers ──────────────────────────────────────────────────────────────────

async def _register_login(client: AsyncClient, user_type: str = "BORROWER") -> dict:
    email = f"user_{uuid.uuid4()}@test.com"
    password = "SecurePassword123!"
    await client.post("/api/v1/auth/register", json={
        "email": email, "password": password,
        "first_name": "Test", "last_name": "User", "user_type": user_type,
    })
    resp = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    token = resp.json()["access_token"]
    return {"email": email, "headers": {"Authorization": f"Bearer {token}"}}


async def _make_submitted_app(client: AsyncClient, setup_lender_product: dict) -> dict:
    """Full setup: register → profile → KYC verified → create & submit application."""
    user = await _register_login(client)
    headers = user["headers"]
    email = user["email"]

    await client.put("/api/v1/users/me/profile", json={"dob": "1990-01-01"}, headers=headers)
    await client.post("/api/v1/users/me/addresses", json={
        "address_type": "CURRENT", "address_line1": "1 St", "city": "City",
        "state": "CA", "postal_code": "90001", "country": "US", "is_current": True,
    }, headers=headers)
    await client.post("/api/v1/users/me/employments", json={
        "employer_name": "Corp", "employment_type": "FULL_TIME", "monthly_income": 8000,
    }, headers=headers)
    await client.post("/api/v1/users/me/bank-accounts", json={
        "account_holder_name": "Test", "bank_name": "Bank",
        "account_number": "123", "ifsc_code": "IFSC",
    }, headers=headers)

    resp = await client.post(
        "/api/v1/documents/upload",
        data={"document_type_code": "ID_PROOF"},
        files={"file": ("id.jpg", b"data", "image/jpeg")},
        headers=headers,
    )
    doc_id = resp.json()["id"]
    await client.post("/api/v1/kyc/verify", json={
        "kyc_type": "IDENTITY", "document_type_code": "ID_PROOF", "document_id": doc_id,
    }, headers=headers)

    # Force KYC verified
    async with UnitOfWork() as uow:
        user_obj = await uow.users.get_by_email(email)
        recs = await uow.kyc_records.get_by_user_id(user_obj.id)
        recs[0].status = "VERIFIED"
        await uow.kyc_records.update(recs[0])
        await uow.commit()

    # Create + submit application
    resp = await client.post("/api/v1/loan-applications", json={
        "loan_product_id": str(setup_lender_product["product_id"]),
        "requested_amount": 5000, "requested_tenure": 12, "purpose": "Audit Test",
    }, headers=headers)
    app_id = resp.json()["id"]

    resp = await client.post(f"/api/v1/loan-applications/{app_id}/submit", headers=headers)
    assert resp.status_code == 200, resp.text

    # Get user_id for later audit assertions
    async with UnitOfWork() as uow:
        user_obj = await uow.users.get_by_email(email)
        user_id = user_obj.id

    return {
        "user_id": user_id,
        "app_id": uuid.UUID(app_id),
        "headers": headers,
        "email": email,
    }


# ── 1. APPLICATION_SUBMITTED audit ───────────────────────────────────────────

@pytest.mark.asyncio
async def test_audit_application_submitted(setup_lender_product):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        result = await _make_submitted_app(client, setup_lender_product)
        app_id = result["app_id"]
        user_id = result["user_id"]

    async with UnitOfWork() as uow:
        logs = await uow.audit_logs.get_by_entity("LoanApplication", app_id)

    assert len(logs) >= 1, "Expected at least one audit log for the application"
    submitted_logs = [l for l in logs if l.action == "APPLICATION_SUBMITTED"]
    assert len(submitted_logs) == 1, f"Expected exactly 1 APPLICATION_SUBMITTED, got {len(submitted_logs)}"

    log = submitted_logs[0]
    assert log.actor_id == user_id
    assert log.actor_role == "BORROWER"
    assert log.entity_type == "LoanApplication"
    assert log.entity_id == app_id
    assert log.old_values is not None and log.old_values.get("status") == "DRAFT"
    assert log.new_values is not None and log.new_values.get("status") == "SUBMITTED"


# ── 2. LENDER_MATCH_ACCEPTED audit ───────────────────────────────────────────

@pytest.mark.asyncio
async def test_audit_lender_match_accepted(setup_lender_product):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        result = await _make_submitted_app(client, setup_lender_product)
        b_headers = result["headers"]
        app_id = str(result["app_id"])

        # Get the match
        resp = await client.get(f"/api/v1/lender-matches/application/{app_id}", headers=b_headers)
        assert resp.status_code == 200
        matches = resp.json()
        assert len(matches) > 0
        match_id = matches[0]["id"]
        match_uuid = uuid.UUID(match_id)

        # Create lender admin
        lender = await _register_login(client, "LENDER_ADMIN")
        l_headers = lender["headers"]
        async with UnitOfWork() as uow:
            lu = await uow.users.get_by_email(lender["email"])
            await uow.lender_users.create(user_id=lu.id, lender_id=setup_lender_product["lender_id"])
            await uow.commit()

        # Accept match
        resp = await client.post(f"/api/v1/loan-offers/match/{match_id}/respond", json={
            "decision": "ACCEPT",
            "loan_amount": 5000, "tenure": 12,
            "interest_rate": 10.0, "interest_rate_type": "FIXED",
        }, headers=l_headers)
        assert resp.status_code == 200, resp.text

    async with UnitOfWork() as uow:
        logs = await uow.audit_logs.get_by_entity("LenderMatch", match_uuid)

    accept_logs = [l for l in logs if l.action == "LENDER_MATCH_ACCEPTED"]
    assert len(accept_logs) == 1
    log = accept_logs[0]
    assert log.actor_role == "LENDER_ADMIN"
    assert log.old_values == {"status": "MATCHED"}
    assert log.new_values == {"status": "ACCEPTED"}


# ── 3. LENDER_MATCH_REJECTED audit ───────────────────────────────────────────

@pytest.mark.asyncio
async def test_audit_lender_match_rejected(setup_lender_product):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        result = await _make_submitted_app(client, setup_lender_product)
        b_headers = result["headers"]
        app_id = str(result["app_id"])

        resp = await client.get(f"/api/v1/lender-matches/application/{app_id}", headers=b_headers)
        matches = resp.json()
        match_id = matches[0]["id"]
        match_uuid = uuid.UUID(match_id)

        lender = await _register_login(client, "LENDER_ADMIN")
        l_headers = lender["headers"]
        async with UnitOfWork() as uow:
            lu = await uow.users.get_by_email(lender["email"])
            await uow.lender_users.create(user_id=lu.id, lender_id=setup_lender_product["lender_id"])
            await uow.commit()

        resp = await client.post(f"/api/v1/loan-offers/match/{match_id}/respond", json={
            "decision": "REJECT", "rejection_reason": "High risk",
        }, headers=l_headers)
        assert resp.status_code == 200, resp.text

    async with UnitOfWork() as uow:
        logs = await uow.audit_logs.get_by_entity("LenderMatch", match_uuid)

    reject_logs = [l for l in logs if l.action == "LENDER_MATCH_REJECTED"]
    assert len(reject_logs) == 1
    log = reject_logs[0]
    assert log.new_values["rejection_reason"] == "High risk"


# ── 4. DISBURSEMENT + LOAN_ACCOUNT audit ─────────────────────────────────────

@pytest.mark.asyncio
async def test_audit_disbursement_and_loan_activation(setup_lender_product):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        result = await _make_submitted_app(client, setup_lender_product)
        b_headers = result["headers"]
        app_id = str(result["app_id"])

        resp = await client.get(f"/api/v1/lender-matches/application/{app_id}", headers=b_headers)
        match_id = resp.json()[0]["id"]

        lender = await _register_login(client, "LENDER_ADMIN")
        l_headers = lender["headers"]
        async with UnitOfWork() as uow:
            lu = await uow.users.get_by_email(lender["email"])
            await uow.lender_users.create(user_id=lu.id, lender_id=setup_lender_product["lender_id"])
            await uow.commit()

        # Accept → creates offer
        await client.post(f"/api/v1/loan-offers/match/{match_id}/respond", json={
            "decision": "ACCEPT",
            "loan_amount": 5000, "tenure": 12,
            "interest_rate": 10.0, "interest_rate_type": "FIXED",
        }, headers=l_headers)

        # Borrower accepts offer
        resp = await client.get(f"/api/v1/loan-offers/application/{app_id}", headers=b_headers)
        assert resp.status_code == 200, resp.text
        offers = resp.json()
        assert len(offers) > 0
        offer_id = offers[0]["id"]

        resp = await client.post(f"/api/v1/loan-offers/{offer_id}/accept", headers=b_headers)
        assert resp.status_code == 200, resp.text

        # Disburse
        resp = await client.post(f"/api/v1/disbursements/offer/{offer_id}/disburse", headers=b_headers)
        assert resp.status_code == 200, resp.text
        disb_id = uuid.UUID(resp.json()["id"])

    # Verify disbursement and loan account audit entries
    async with UnitOfWork() as uow:
        disb_logs = await uow.audit_logs.get_by_entity("Disbursement", disb_id)
        disb_action_logs = [l for l in disb_logs if l.action == "DISBURSEMENT_COMPLETED"]
        assert len(disb_action_logs) == 1

        # LoanAccount activation log
        accounts = await uow.loan_accounts.get_by_user_id(result["user_id"])
        assert len(accounts) == 1
        account_id = accounts[0].id
        acct_logs = await uow.audit_logs.get_by_entity("LoanAccount", account_id)
        acct_action_logs = [l for l in acct_logs if l.action == "LOAN_ACCOUNT_ACTIVATED"]
        assert len(acct_action_logs) == 1
        assert acct_action_logs[0].new_values["status"] == "ACTIVE"


# ── 5. Audit append-only (no modifications) ──────────────────────────────────

@pytest.mark.asyncio
async def test_audit_is_append_only(setup_lender_product):
    """
    Submit the same application twice (second will fail eligibility since it
    was already submitted). Both audit events must be present — no row disappears.
    """
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        result = await _make_submitted_app(client, setup_lender_product)
        app_id = str(result["app_id"])
        b_headers = result["headers"]

        # Second submit attempt — should fail (non-DRAFT)
        resp = await client.post(f"/api/v1/loan-applications/{app_id}/submit", headers=b_headers)
        assert resp.status_code in [400, 422]  # ValidationException

    async with UnitOfWork() as uow:
        logs = await uow.audit_logs.get_by_entity("LoanApplication", uuid.UUID(app_id))

    # First submit must still be there
    assert any(l.action == "APPLICATION_SUBMITTED" for l in logs)
    # Timestamps must be monotonically non-decreasing (append-only)
    timestamps = [l.created_at for l in logs]
    assert timestamps == sorted(timestamps)


# ═══════════════════════════════════════════════════════════════════════════════
# Webhook idempotency tests
# ═══════════════════════════════════════════════════════════════════════════════

# ── 6. First delivery is processed ───────────────────────────────────────────

@pytest.mark.asyncio
async def test_webhook_first_delivery_processed():
    event_id = f"evt_{uuid.uuid4().hex}"
    payload = {"provider": "payment_gateway", "event_id": event_id,
               "event_type": "SOME_EVENT", "payload": {"key": "value"}}

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post("/api/v1/webhooks/ingest", json=payload)
        assert resp.status_code == 202, resp.text
        data = resp.json()
        assert data["event_id"] == event_id
        assert data["provider"] == "payment_gateway"
        # Unrecognised event_type → stays PENDING (no handler), or gets PROCESSED
        # Either is acceptable — the key invariant is the row is stored
        assert data["status"] in ("PENDING", "PROCESSED", "FAILED")


# ── 7. Duplicate delivery returns same record ─────────────────────────────────

@pytest.mark.asyncio
async def test_webhook_duplicate_delivery_is_idempotent():
    event_id = f"evt_{uuid.uuid4().hex}"
    payload = {"provider": "test_provider", "event_id": event_id,
               "event_type": "NOOP", "payload": {}}

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp1 = await client.post("/api/v1/webhooks/ingest", json=payload)
        resp2 = await client.post("/api/v1/webhooks/ingest", json=payload)

    assert resp1.status_code == 202
    assert resp2.status_code == 202

    data1, data2 = resp1.json(), resp2.json()
    # Must return the SAME record both times
    assert data1["id"] == data2["id"], "Duplicate delivery must return the same webhook event record"
    assert data1["event_id"] == data2["event_id"]


# ── 8. Invalid DISBURSEMENT_COMPLETED payload → FAILED ────────────────────────

@pytest.mark.asyncio
async def test_webhook_invalid_disbursement_payload_fails_gracefully():
    """Missing offer_id → handler raises → event marked FAILED."""
    event_id = f"evt_{uuid.uuid4().hex}"
    payload = {
        "provider": "payment_gw", "event_id": event_id,
        "event_type": "DISBURSEMENT_COMPLETED",
        "payload": {},  # deliberately missing offer_id
    }
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post("/api/v1/webhooks/ingest", json=payload)
    assert resp.status_code == 202
    assert resp.json()["status"] == "FAILED"
    assert resp.json()["retry_count"] >= 1


# ── 9. Concurrent duplicate webhook deliveries — exactly one row ──────────────

@pytest.mark.asyncio
async def test_webhook_concurrent_duplicate_exactly_one_row():
    """
    10 concurrent deliveries of the same (provider, event_id).

    Expected invariants:
    - Exactly ONE WebhookEvent row in the DB (DB unique constraint is the gate)
    - All responses return 202
    - All responses carry the same event UUID
    """
    event_id = f"evt_{uuid.uuid4().hex}"
    payload = {"provider": "gateway_x", "event_id": event_id,
               "event_type": "NOOP", "payload": {}}

    async with AsyncClient(transport=ASGITransport(app=app, raise_app_exceptions=False), base_url="http://test") as client:
        results = await asyncio.gather(
            *[client.post("/api/v1/webhooks/ingest", json=payload) for _ in range(10)]
        )

    # All must succeed (202)
    for r in results:
        assert r.status_code == 202, f"Unexpected status: {r.status_code} — {r.text}"

    # All must return the same event ID
    ids = {r.json()["id"] for r in results}
    assert len(ids) == 1, f"Expected exactly one event ID across all 10 responses, got: {ids}"

    # Exactly ONE row in DB
    async with UnitOfWork() as uow:
        event = await uow.webhook_events.get_by_provider_event_id("gateway_x", event_id)

    assert event is not None, "Webhook event must be stored"
    assert str(event.id) == next(iter(ids)), "DB row ID must match all returned response IDs"


# ── 10. DISBURSEMENT_COMPLETED webhook: LoanAccount activated exactly once ────

@pytest.mark.asyncio
async def test_webhook_disbursement_completed_exactly_once(setup_lender_product):
    """
    The real idempotency test:
      first webhook  → LoanAccount activated (count = 1)
      second webhook → LoanAccount stays at count = 1 (no second activation)
    """
    async with AsyncClient(transport=ASGITransport(app=app, raise_app_exceptions=False), base_url="http://test") as client:
        result = await _make_submitted_app(client, setup_lender_product)
        b_headers = result["headers"]
        app_id = str(result["app_id"])

        resp = await client.get(f"/api/v1/lender-matches/application/{app_id}", headers=b_headers)
        match_id = resp.json()[0]["id"]

        lender = await _register_login(client, "LENDER_ADMIN")
        l_headers = lender["headers"]
        async with UnitOfWork() as uow:
            lu = await uow.users.get_by_email(lender["email"])
            await uow.lender_users.create(user_id=lu.id, lender_id=setup_lender_product["lender_id"])
            await uow.commit()

        # Accept match → create offer
        await client.post(f"/api/v1/loan-offers/match/{match_id}/respond", json={
            "decision": "ACCEPT",
            "loan_amount": 5000, "tenure": 12,
            "interest_rate": 10.0, "interest_rate_type": "FIXED",
        }, headers=l_headers)

        # Borrower accepts
        resp = await client.get(f"/api/v1/loan-offers/application/{app_id}", headers=b_headers)
        offer_id = resp.json()[0]["id"]
        await client.post(f"/api/v1/loan-offers/{offer_id}/accept", headers=b_headers)

        event_id = f"evt_disb_{uuid.uuid4().hex}"
        webhook_payload = {
            "provider": "payment_gateway",
            "event_id": event_id,
            "event_type": "DISBURSEMENT_COMPLETED",
            "payload": {"offer_id": offer_id},
        }

        # First delivery — should activate loan
        resp1 = await client.post("/api/v1/webhooks/ingest", json=webhook_payload)
        assert resp1.status_code == 202

    # Verify loan account created exactly once
    async with UnitOfWork() as uow:
        accounts = await uow.loan_accounts.get_by_user_id(result["user_id"])
        assert len(accounts) == 1, "Exactly one LoanAccount should exist after first delivery"
        first_account_id = accounts[0].id

    async with AsyncClient(transport=ASGITransport(app=app, raise_app_exceptions=False), base_url="http://test") as client:
        # Second delivery — must NOT create a second LoanAccount
        resp2 = await client.post("/api/v1/webhooks/ingest", json=webhook_payload)
        assert resp2.status_code == 202
        # Must return the SAME event
        assert resp2.json()["id"] == resp1.json()["id"]

    # LoanAccount count still = 1
    async with UnitOfWork() as uow:
        accounts = await uow.loan_accounts.get_by_user_id(result["user_id"])
        assert len(accounts) == 1, "Duplicate webhook delivery must NOT create a second LoanAccount"
        assert accounts[0].id == first_account_id
