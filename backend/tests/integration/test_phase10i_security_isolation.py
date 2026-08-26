import pytest
import uuid
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.unit_of_work import UnitOfWork
from app.modules.auth.model import User
from app.modules.lenders.model import Lender, LenderUser

@pytest.mark.asyncio
async def test_cross_tenant_isolation(setup_lender_product):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Setup Borrower A and Borrower B
        borrower_a_email = f"borrower_a_{uuid.uuid4()}@example.com"
        await client.post("/api/v1/auth/register", json={
            "email": borrower_a_email, "password": "SecurePassword123!", "first_name": "Borrower", "last_name": "A", "user_type": "BORROWER"
        })
        resp = await client.post("/api/v1/auth/login", json={"email": borrower_a_email, "password": "SecurePassword123!"})
        headers_a = {"Authorization": f"Bearer {resp.json()['access_token']}"}

        borrower_b_email = f"borrower_b_{uuid.uuid4()}@example.com"
        await client.post("/api/v1/auth/register", json={
            "email": borrower_b_email, "password": "SecurePassword123!", "first_name": "Borrower", "last_name": "B", "user_type": "BORROWER"
        })
        resp = await client.post("/api/v1/auth/login", json={"email": borrower_b_email, "password": "SecurePassword123!"})
        headers_b = {"Authorization": f"Bearer {resp.json()['access_token']}"}

        # 2. Borrower A creates an application
        resp = await client.post("/api/v1/loan-applications", json={
            "loan_product_id": str(setup_lender_product["product_id"]), "requested_amount": 5000, "requested_tenure": 12, "purpose": "Test"
        }, headers=headers_a)
        app_id_a = resp.json()["id"]

        # 3. Borrower B tries to fetch Borrower A's application
        resp = await client.get(f"/api/v1/loan-applications/{app_id_a}", headers=headers_b)
        assert resp.status_code == 404, "Borrower B should not see Borrower A's application"

        # 4. Setup Lender B Admin (Lender A is in setup_lender_product)
        lender_b_email = f"lender_b_{uuid.uuid4()}@example.com"
        await client.post("/api/v1/auth/register", json={
            "email": lender_b_email, "password": "SecurePassword123!", "first_name": "Lender", "last_name": "B", "user_type": "LENDER_ADMIN"
        })
        resp = await client.post("/api/v1/auth/login", json={"email": lender_b_email, "password": "SecurePassword123!"})
        lender_b_headers = {"Authorization": f"Bearer {resp.json()['access_token']}"}
        
        # Manually create Lender B and link Lender B admin user
        async with UnitOfWork() as uow:
            user = await uow.users.get_by_email(lender_b_email)
            lender = await uow.lenders.create(code="LB123", legal_name="Lender B Inc", display_name="Lender B", lender_type="BANK", contact_email="contact@lenderb.com")
            lender_user = await uow.lender_users.create(user_id=user.id, lender_id=lender.id)
            await uow.commit()

        # 5. Lender B tries to fetch products of Lender A
        resp = await client.get(f"/api/v1/lenders/{setup_lender_product['lender_id']}/products", headers=lender_b_headers)
        assert resp.status_code in [403, 404], "Lender B should not see Lender A's products"

        # 6. Lender B tries to create a product for Lender A
        resp = await client.post(f"/api/v1/lenders/{setup_lender_product['lender_id']}/products", json={
            "code": "BAD_PROD",
            "category": "PERSONAL",
            "name": "Bad Product",
            "min_amount": 1000,
            "max_amount": 10000,
            "min_tenure": 6,
            "max_tenure": 36
        }, headers=lender_b_headers)
        assert resp.status_code in [403, 404], "Lender B should not be able to create a product for Lender A"
