import pytest
from fastapi.testclient import TestClient
import uuid
import asyncio
import sys

if sys.platform == 'win32':
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

# The app and testclient
from app.main import app

def test_auth_flow():
    client = TestClient(app)
    
    # 1. Register a new user
    email = f"test_{uuid.uuid4()}@example.com"
    password = "secure_password"
    
    reg_response = client.post("/api/v1/auth/register", json={
        "email": email,
        "password": password,
        "first_name": "Test",
        "last_name": "User",
        "user_type": "BORROWER"
    })
    
    assert reg_response.status_code == 201
    reg_data = reg_response.json()
    assert reg_data["email"] == email
    
    # 2. Login
    login_response = client.post("/api/v1/auth/login", json={
        "email": email,
        "password": password
    })
    
    assert login_response.status_code == 200
    tokens = login_response.json()
    assert "access_token" in tokens
    assert "refresh_token" in tokens
    
    access_token = tokens["access_token"]
    refresh_token = tokens["refresh_token"]
    
    # 3. Hit /me
    me_response = client.get("/api/v1/auth/me", headers={
        "Authorization": f"Bearer {access_token}"
    })
    
    assert me_response.status_code == 200
    me_data = me_response.json()
    assert me_data["email"] == email
    
    # 4. Refresh token
    refresh_response = client.post("/api/v1/auth/refresh", json={
        "refresh_token": refresh_token
    })
    
    assert refresh_response.status_code == 200
    new_tokens = refresh_response.json()
    new_access_token = new_tokens["access_token"]
    new_refresh_token = new_tokens["refresh_token"]
    
    assert new_access_token != access_token
    assert new_refresh_token != refresh_token
    
    # 5. Try reusing old refresh token (Mandatory rotation check)
    old_refresh_response = client.post("/api/v1/auth/refresh", json={
        "refresh_token": refresh_token
    })
    assert old_refresh_response.status_code == 401
    
    # 6. Logout using the new refresh token
    logout_response = client.post("/api/v1/auth/logout", json={
        "refresh_token": new_refresh_token
    })
    assert logout_response.status_code == 204
    
    # 7. Try using revoked token
    revoked_refresh_response = client.post("/api/v1/auth/refresh", json={
        "refresh_token": new_refresh_token
    })
    assert revoked_refresh_response.status_code == 401

if __name__ == "__main__":
    test_auth_flow()
    print("Authentication flow successfully verified!")
