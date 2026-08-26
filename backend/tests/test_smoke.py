import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

@pytest.mark.asyncio
async def test_health_check():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/auth/me")
        # Should be 401 Unauthorized because we didn't pass a token, but this proves the app boots up and routing works.
        assert response.status_code == 401
