import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

@pytest.mark.asyncio
async def test_print_routes():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Register
        import uuid
        unique_email = f"borrower_{uuid.uuid4()}@example.com"
        register_data = {
            "email": unique_email,
            "password": "SecurePassword123!",
            "first_name": "Test",
            "last_name": "Borrower",
            "user_type": "BORROWER"
        }
        resp = await client.post("/api/v1/auth/register", json=register_data)
        
        # Login
        resp = await client.post("/api/v1/auth/login", json={"email": unique_email, "password": "SecurePassword123!"})
        token = resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        files = {"file": ("passport.jpg", b"dummy content", "image/jpeg")}
        data = {"document_type_code": "ID_PROOF"}
        resp = await client.post("/api/v1/documents/upload", data=data, files=files, headers=headers)
        print("UPLOAD STATUS:", resp.status_code, resp.text)
        assert False # force print
