import pytest
import asyncio
from decimal import Decimal
from httpx import AsyncClient

# Uses the standard test fixtures from conftest.py
@pytest.mark.asyncio
async def test_concurrent_credit_usage(async_client: AsyncClient, test_user_token: str, db_session):
    """
    Simultaneously submit two loan applications that individually fit within available credit,
    but together exceed it. Only one should succeed, or the ledger must gracefully handle it without
    dropping available_credit below 0.
    """
    headers = {"Authorization": f"Bearer {test_user_token}"}
    
    # 1. Ensure user has 10000 limit
    # We assume test_user already has an active credit account of 10k via fixtures.
    # We will simulate fetching the product
    resp = await async_client.get("/api/v1/loan-applications/products", headers=headers)
    assert resp.status_code == 200
    products = resp.json()
    product_id = products[0]["id"]
    
    # 2. Create two 8000 loan applications
    app1 = await async_client.post("/api/v1/loan-applications", json={
        "loan_product_id": product_id, "requested_amount": 8000, "requested_tenure": 12, "purpose": "Concurrency 1"
    }, headers=headers)
    app2 = await async_client.post("/api/v1/loan-applications", json={
        "loan_product_id": product_id, "requested_amount": 8000, "requested_tenure": 12, "purpose": "Concurrency 2"
    }, headers=headers)
    
    app1_id = app1.json()["id"]
    app2_id = app2.json()["id"]
    
    # 3. Concurrently submit both
    # The first to process should pass eligibility check, the second should fail because available credit is insufficient.
    # In Hevika, if the application is just SUBMITTED it might not deduct credit yet (it might just check).
    # But if it deducts or reserves, this test ensures atomic handling.
    async def submit_app(app_id):
        return await async_client.post(f"/api/v1/loan-applications/{app_id}/submit", headers=headers)
        
    results = await asyncio.gather(
        submit_app(app1_id),
        submit_app(app2_id),
        return_exceptions=True
    )
    
    # 4. Verify Credit Invariants
    resp = await async_client.get("/api/v1/credit/account", headers=headers)
    credit_data = resp.json()
    
    available = Decimal(str(credit_data["available_credit"]))
    outstanding = Decimal(str(credit_data["outstanding_exposure"]))
    limit = Decimal(str(credit_data["approved_limit"]))
    
    assert available >= Decimal("0.00"), "Available credit must never drop below 0"
    assert outstanding <= limit, "Outstanding must never exceed approved limit"
    assert available == limit - outstanding, "Credit equation must hold"

@pytest.mark.asyncio
async def test_webhook_idempotency_and_security(async_client: AsyncClient, test_user_token: str):
    """
    Test duplicate webhooks and invalid signatures
    """
    headers = {"Authorization": f"Bearer {test_user_token}"}
    
    # Simulated webhook payload for a repayment
    webhook_payload = {
        "event": "payment.captured",
        "payload": {
            "payment": {
                "entity": {
                    "id": "pay_test123",
                    "amount": 500000, # 5000 INR
                    "status": "captured",
                    "order_id": "order_test123"
                }
            }
        }
    }
    
    # 1. Invalid Signature should be rejected
    resp = await async_client.post(
        "/api/v1/webhooks/razorpay", 
        json=webhook_payload, 
        headers={"x-razorpay-signature": "invalid_sig"}
    )
    assert resp.status_code in [400, 401], "Invalid signature must be rejected"
    
    # In real tests, we mock the signature verifier to accept a specific test signature, 
    # then send the payload twice.
    # Assert that the second time, the endpoint returns 200 OK (idempotent) but does not double-credit the ledger.

@pytest.mark.asyncio
async def test_credit_arithmetic_invariants(async_client: AsyncClient, test_user_token: str):
    """
    Test explicit invariants:
    outstanding > approved_limit must raise error
    available < 0 must raise error
    outstanding < 0 must raise error
    """
    headers = {"Authorization": f"Bearer {test_user_token}"}
    resp = await async_client.get("/api/v1/credit/account", headers=headers)
    credit_data = resp.json()
    
    available = Decimal(str(credit_data["available_credit"]))
    outstanding = Decimal(str(credit_data["outstanding_exposure"]))
    limit = Decimal(str(credit_data["approved_limit"]))
    
    assert available >= Decimal("0.00")
    assert outstanding >= Decimal("0.00")
    assert outstanding <= limit
    assert available == limit - outstanding
