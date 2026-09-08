import pytest
from httpx import AsyncClient
from app.main import app
from app.core.config import settings

@pytest.fixture
def mock_rate_limit_store():
    # Clear the global store before each test
    from app.core.rate_limit import _rate_limit_store
    _rate_limit_store.clear()
    yield _rate_limit_store

@pytest.mark.asyncio
async def test_rate_limiting_blocks_after_5_requests(mock_rate_limit_store, monkeypatch):
    from app.core.config import settings
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    from httpx import ASGITransport
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client:
        # Make 5 legitimate requests
        for _ in range(5):
            response = await client.post("/api/v1/auth/send-otp", json={"phone": "+919999999999", "purpose": "REGISTER"})
            assert response.status_code == 200
        
        # 6th request should be blocked
        response = await client.post("/api/v1/auth/send-otp", json={"phone": "+919999999999", "purpose": "REGISTER"})
        assert response.status_code == 429
        assert response.json() == {"detail": "Too many requests. Please try again later."}

@pytest.mark.asyncio
async def test_rate_limiting_isolated_per_endpoint(mock_rate_limit_store, monkeypatch):
    from app.core.config import settings
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    from httpx import ASGITransport
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client:
        # Make 5 requests to send-otp
        for _ in range(5):
            response = await client.post("/api/v1/auth/send-otp", json={"phone": "+919999999999", "purpose": "REGISTER"})
            assert response.status_code == 200
            
        # 6th request to send-otp is blocked
        response = await client.post("/api/v1/auth/send-otp", json={"phone": "+919999999999", "purpose": "REGISTER"})
        assert response.status_code == 429
        
        # But a request to verify-otp should succeed since it's a different endpoint
        response = await client.post("/api/v1/auth/verify-otp", json={"phone": "+919999999999", "otp": "123456"})
        # Might return 400 or 401 depending on logic, but shouldn't be 429
        assert response.status_code != 429

@pytest.mark.asyncio
async def test_trusted_proxy_headers(mock_rate_limit_store, monkeypatch):
    # Ensure trust proxy headers is False for this test
    monkeypatch.setattr(settings, "TRUST_PROXY_HEADERS", False)
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    
    from httpx import ASGITransport
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client:
        # If we send a spoofed X-Forwarded-For, it should be ignored when TRUST_PROXY_HEADERS is False
        for _ in range(5):
            response = await client.post(
                "/api/v1/auth/send-otp",
                json={"phone": "+919999999999", "purpose": "REGISTER"},
                headers={"X-Forwarded-For": "8.8.8.8"}
            )
            assert response.status_code == 200
            
        # It blocks because the actual IP (127.0.0.1) is used, 
        # so the 6th request from the same actual IP is blocked regardless of X-Forwarded-For
        response = await client.post(
            "/api/v1/auth/send-otp", 
            json={"phone": "+919999999999", "purpose": "REGISTER"},
            headers={"X-Forwarded-For": "9.9.9.9"}
        )
        assert response.status_code == 429

    # Now test with TRUST_PROXY_HEADERS = True
    mock_rate_limit_store.clear()
    monkeypatch.setattr(settings, "TRUST_PROXY_HEADERS", True)
    
    from httpx import ASGITransport
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client:
        # Make 5 requests from 8.8.8.8
        for _ in range(5):
            response = await client.post(
                "/api/v1/auth/send-otp", 
                json={"phone": "+919999999999", "purpose": "REGISTER"},
                headers={"X-Forwarded-For": "8.8.8.8"}
            )
            assert response.status_code == 200
            
        # 6th request from 8.8.8.8 is blocked
        response = await client.post(
            "/api/v1/auth/send-otp", 
            json={"phone": "+919999999999", "purpose": "REGISTER"},
            headers={"X-Forwarded-For": "8.8.8.8"}
        )
        assert response.status_code == 429
        
        # But a request from 8.8.4.4 should succeed because it's considered a different client IP
        response = await client.post(
            "/api/v1/auth/send-otp", 
            json={"phone": "+919999999999", "purpose": "REGISTER"},
            headers={"X-Forwarded-For": "8.8.4.4"}
        )
        assert response.status_code == 200
