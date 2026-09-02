import pytest
import hmac
import hashlib
import json
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.config import settings

@pytest.fixture
def mock_secrets(monkeypatch):
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "test_rzp_secret")
    monkeypatch.setattr(settings, "RAZORPAYX_WEBHOOK_SECRET", "test_rzpx_secret")
    monkeypatch.setattr(settings, "ENABLE_TEST_PAYMENT_FLOWS", False)

def generate_signature(payload: dict, secret: str) -> str:
    body_bytes = json.dumps(payload).encode()
    return hmac.new(secret.encode(), body_bytes, hashlib.sha256).hexdigest()

@pytest.mark.asyncio
async def test_webhook_missing_signature(mock_secrets):
    payload = {"event": "payment.captured", "payload": {}}
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post("/api/v1/webhooks/ingest", json=payload)
    assert resp.status_code == 401
    assert "Missing signature" in resp.text

@pytest.mark.asyncio
async def test_webhook_invalid_signature(mock_secrets):
    payload = {"event": "payment.captured", "payload": {}}
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/webhooks/ingest", 
            json=payload,
            headers={"x-razorpay-signature": "invalid_sig"}
        )
    assert resp.status_code == 401
    assert "Invalid signature" in resp.text

@pytest.mark.asyncio
async def test_webhook_valid_razorpay_signature(mock_secrets):
    payload = {"event": "payment.captured", "payload": {}}
    sig = generate_signature(payload, "test_rzp_secret")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/webhooks/ingest", 
            content=json.dumps(payload).encode(),
            headers={"x-razorpay-signature": sig, "x-razorpay-event-id": "evt_123"}
        )
    assert resp.status_code == 202
    assert resp.json()["provider"] == "razorpay"
    assert resp.json()["event_id"] == "evt_123"

@pytest.mark.asyncio
async def test_webhook_valid_razorpayx_signature(mock_secrets):
    payload = {"event": "payout.processed", "payload": {}}
    sig = generate_signature(payload, "test_rzpx_secret")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/webhooks/ingest", 
            content=json.dumps(payload).encode(),
            headers={"x-razorpay-signature": sig, "x-razorpay-event-id": "evt_456"}
        )
    assert resp.status_code == 202
    assert resp.json()["provider"] == "razorpayx"
    assert resp.json()["event_id"] == "evt_456"

@pytest.mark.asyncio
async def test_webhook_modified_body_rejected(mock_secrets):
    payload = {"event": "payment.captured", "payload": {}}
    sig = generate_signature(payload, "test_rzp_secret")
    
    # Modify body
    modified_payload = {"event": "payment.captured", "payload": {"hacked": True}}
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/webhooks/ingest", 
            content=json.dumps(modified_payload).encode(),
            headers={"x-razorpay-signature": sig}
        )
    assert resp.status_code == 401

@pytest.mark.asyncio
async def test_webhook_wrong_secret_rejected(mock_secrets):
    payload = {"event": "payout.processed", "payload": {}}
    # Use payment gateway secret for payout webhook (which expects razorpayx secret)
    sig = generate_signature(payload, "test_rzp_secret")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/webhooks/ingest", 
            content=json.dumps(payload).encode(),
            headers={"x-razorpay-signature": sig}
        )
    assert resp.status_code == 401

@pytest.mark.asyncio
async def test_webhook_malformed_json():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/webhooks/ingest", 
            content=b"not json"
        )
    assert resp.status_code == 400
    assert "Malformed JSON" in resp.text

@pytest.mark.asyncio
async def test_webhook_production_spoofing_prevented(mock_secrets):
    # Attempt to spoof provider using legacy internal test format, but in production
    payload = {"provider": "payment_gateway", "event_id": "test_1", "event_type": "payment.captured"}
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/webhooks/ingest", 
            json=payload,
        )
    # mock_secrets disables ENABLE_TEST_PAYMENT_FLOWS, so this should be blocked
    assert resp.status_code == 403
    assert "Test mocks disabled in production" in resp.text

@pytest.mark.asyncio
async def test_webhook_test_mock_allowed_if_enabled(mock_secrets, monkeypatch):
    monkeypatch.setattr(settings, "ENABLE_TEST_PAYMENT_FLOWS", True)
    payload = {"provider": "payment_gateway", "event_id": "test_1", "event_type": "payment.captured"}
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/webhooks/ingest", 
            json=payload,
        )
    # It should pass (at least up to processing, which might fail or succeed but it's accepted)
    # Actually, 202 Accepted means it was successfully ingested
    assert resp.status_code == 202
    assert resp.json()["provider"] == "payment_gateway"
    assert resp.json()["event_id"] == "test_1"

@pytest.mark.asyncio
async def test_webhook_fallback_event_id_extraction_razorpay(mock_secrets):
    payload = {
        "event": "payment.captured",
        "created_at": 123456,
        "payload": {
            "payment": {
                "entity": {
                    "id": "pay_xyz"
                }
            }
        }
    }
    sig = generate_signature(payload, "test_rzp_secret")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/webhooks/ingest", 
            content=json.dumps(payload).encode(),
            headers={"x-razorpay-signature": sig} # Notice: no x-razorpay-event-id
        )
    assert resp.status_code == 202
    assert resp.json()["event_id"] == "fallback_pay_xyz_payment.captured_123456"

@pytest.mark.asyncio
async def test_webhook_fallback_event_id_extraction_razorpayx(mock_secrets):
    payload = {
        "event": "payout.processed",
        "created_at": 789012,
        "payload": {
            "payout": {
                "entity": {
                    "id": "pout_abc"
                }
            }
        }
    }
    sig = generate_signature(payload, "test_rzpx_secret")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/webhooks/ingest", 
            content=json.dumps(payload).encode(),
            headers={"x-razorpay-signature": sig} # Notice: no x-razorpay-event-id
        )
    assert resp.status_code == 202
    assert resp.json()["event_id"] == "fallback_pout_abc_payout.processed_789012"

@pytest.mark.asyncio
async def test_webhook_missing_event_id_fails(mock_secrets):
    payload = {
        "event": "payment.captured",
        "created_at": 123456,
        "payload": {} # Missing entity id
    }
    sig = generate_signature(payload, "test_rzp_secret")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/webhooks/ingest", 
            content=json.dumps(payload).encode(),
            headers={"x-razorpay-signature": sig}
        )
    assert resp.status_code == 400
    assert "Cannot reliably extract event ID" in resp.text

@pytest.mark.asyncio
async def test_webhook_duplicate_delivery(mock_secrets):
    # Same event delivered twice must be idempotent (return 202, but only process once in DB)
    payload = {"event": "payment.captured", "payload": {}}
    sig = generate_signature(payload, "test_rzp_secret")
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp1 = await client.post(
            "/api/v1/webhooks/ingest", 
            content=json.dumps(payload).encode(),
            headers={"x-razorpay-signature": sig, "x-razorpay-event-id": "evt_duplicate_test"}
        )
        assert resp1.status_code == 202
        
        resp2 = await client.post(
            "/api/v1/webhooks/ingest", 
            content=json.dumps(payload).encode(),
            headers={"x-razorpay-signature": sig, "x-razorpay-event-id": "evt_duplicate_test"}
        )
        assert resp2.status_code == 202
        
@pytest.mark.asyncio
async def test_webhook_cross_provider_event_id_distinction(mock_secrets):
    # Event ID "evt_same" for razorpay
    payload1 = {"event": "payment.captured", "payload": {}}
    sig1 = generate_signature(payload1, "test_rzp_secret")
    
    # Event ID "evt_same" for razorpayx
    payload2 = {"event": "payout.processed", "payload": {}}
    sig2 = generate_signature(payload2, "test_rzpx_secret")
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp1 = await client.post(
            "/api/v1/webhooks/ingest", 
            content=json.dumps(payload1).encode(),
            headers={"x-razorpay-signature": sig1, "x-razorpay-event-id": "evt_same"}
        )
        assert resp1.status_code == 202
        assert resp1.json()["provider"] == "razorpay"
        
        resp2 = await client.post(
            "/api/v1/webhooks/ingest", 
            content=json.dumps(payload2).encode(),
            headers={"x-razorpay-signature": sig2, "x-razorpay-event-id": "evt_same"}
        )
        assert resp2.status_code == 202
        assert resp2.json()["provider"] == "razorpayx"
