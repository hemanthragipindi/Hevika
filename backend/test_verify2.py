import sys
if sys.platform == 'win32':
    import asyncio
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_api():
    # Register
    res = client.post("/api/v1/auth/register", json={"email": "test1234567@example.com", "password": "Password123!", "first_name": "Test", "last_name": "User"})
    
    # Login
    res = client.post("/api/v1/auth/login", json={"email": "test1234567@example.com", "password": "Password123!"})
    token = res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    
    # Add Money
    res = client.post("/api/v1/payments/add-money", json={"amount": 1000, "currency": "INR"}, headers=headers)
    print("Add money:", res.status_code, res.text)
    intent_id = res.json()["id"]
    
    # Verify
    res = client.post(f"/api/v1/payments/{intent_id}/verify", json={"provider_payment_id": "mock_123"}, headers=headers)
    print("Verify:", res.status_code, res.text)

if __name__ == "__main__":
    test_api()
