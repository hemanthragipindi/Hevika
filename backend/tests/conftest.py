import pytest
import sys
import os
import asyncio
import app.db.models # Ensure all mappers are configured for SQLAlchemy

os.environ["ENVIRONMENT"] = "test"

if sys.platform == 'win32':
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

import pytest_asyncio
from app.db.session import get_db
from sqlalchemy import text
import uuid
from httpx import AsyncClient, ASGITransport
from app.main import app

@pytest_asyncio.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac

@pytest_asyncio.fixture
async def async_client(client):
    yield client

@pytest_asyncio.fixture
async def db():
    async for session in get_db():
        yield session

@pytest_asyncio.fixture
async def db_session(db):
    yield db

@pytest_asyncio.fixture
async def test_user_token(client: AsyncClient):
    email = f"test_user_{uuid.uuid4()}@example.com"
    import random
    phone = f"+91{random.randint(1000000000, 9999999999)}"
    await client.post("/api/v1/auth/register", json={
        "email": email,
        "password": "SecurePassword123!",
        "first_name": "Test",
        "last_name": "User",
        "phone": phone,
        "user_type": "BORROWER"
    })
    login_resp = await client.post("/api/v1/auth/login", json={
        "email": email,
        "password": "SecurePassword123!"
    })
    return login_resp.json()["access_token"]

@pytest_asyncio.fixture
async def setup_lender_product():
    # Setup data via DB session
    async for db in get_db():
        lender_id = uuid.uuid4()
        product_id = uuid.uuid4()
        lender_code = f"TEST_{str(lender_id)[:8]}"
        await db.execute(text("""
            INSERT INTO lenders (id, code, legal_name, display_name, lender_type, status, created_at, updated_at, version) 
            VALUES (:id, :code, 'Test Legal Name', 'Test Lender', 'BANK', 'ACTIVE', now(), now(), 1)
        """), {"id": lender_id, "code": lender_code})
        
        product_code = f"TEST_PROD_{uuid.uuid4().hex[:8]}"
        await db.execute(text("""
            INSERT INTO loan_products (id, code, category, name, min_amount, max_amount, min_tenure, max_tenure, status, created_at, updated_at, version) 
            VALUES (:id, :code, 'PERSONAL', 'Test Loan', 1000, 50000, 2, 36, 'ACTIVE', now(), now(), 1)
        """), {"id": product_id, "code": product_code})
        
        await db.execute(text("""
            INSERT INTO lender_products (id, lender_id, loan_product_id, is_active, created_at, updated_at, version) 
            VALUES (:id, :lender_id, :product_id, true, now(), now(), 1)
        """), {"id": uuid.uuid4(), "lender_id": lender_id, "product_id": product_id})
        
        # Add EligibilityRule MIN_AGE > 21
        rule_code = f"AGE_RULE_{uuid.uuid4().hex[:8]}"
        await db.execute(text("""
            INSERT INTO eligibility_rules (id, code, loan_product_id, rule_type, operator, value, is_active, created_at, updated_at, version)
            VALUES (:id, :code, :product_id, 'MIN_AGE', 'GREATER_THAN', '{"value": 21}', true, now(), now(), 1)
        """), {"id": uuid.uuid4(), "code": rule_code, "product_id": product_id})
        
        await db.execute(text("""
            INSERT INTO document_types (id, code, name, description, is_active)
            VALUES (:id, 'ID_PROOF', 'ID Proof', 'Identity Proof', true)
            ON CONFLICT (code) DO NOTHING
        """), {"id": uuid.uuid4()})

        await db.commit()
        return {"lender_id": lender_id, "product_id": product_id}
