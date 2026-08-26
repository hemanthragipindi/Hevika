import asyncio
from httpx import AsyncClient, ASGITransport
from app.main import app

async def test():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Register and Login
        import uuid
        unique_email = f"test_{uuid.uuid4()}@example.com"
        resp = await client.post("/api/v1/auth/register", json={
            "email": unique_email,
            "password": "SecurePassword123!",
            "first_name": "Test",
            "last_name": "Borrower",
            "user_type": "BORROWER"
        })
        resp = await client.post("/api/v1/auth/login", json={"email": unique_email, "password": "SecurePassword123!"})
        token = resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Upload
        files = {"file": ("passport.jpg", b"dummy content", "image/jpeg")}
        data = {"document_type_code": "ID_PROOF"}
        resp = await client.post("/api/v1/documents/upload", data=data, files=files, headers=headers)
        print("STATUS:", resp.status_code)
        print("TEXT:", resp.text)

if __name__ == "__main__":
    asyncio.run(test())
