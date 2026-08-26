import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
import uuid
import io

from app.modules.documents.model import DocumentType
from app.modules.kyc.model import KycVerificationProvider
from app.db.session import get_db as get_session

@pytest.fixture
async def setup_kyc_data(test_db: AsyncSession):
    # Ensure DocumentType and KYC Provider exist for the test
    doc_type = DocumentType(code="PASSPORT", name="Passport", is_active=True)
    test_db.add(doc_type)
    
    provider = KycVerificationProvider(code="MOCK_PROVIDER", name="Mock KYC Provider", is_active=True)
    test_db.add(provider)
    
    await test_db.commit()
    return {"doc_type_code": "PASSPORT", "provider_code": "MOCK_PROVIDER"}

@pytest.mark.asyncio
async def test_user_profile_flow(client: AsyncClient, test_user_token: str):
    headers = {"Authorization": f"Bearer {test_user_token}"}
    
    # Get Profile (should initially fail if no profile is created on register, but let's assume we update it)
    update_data = {
        "first_name": "John",
        "last_name": "Doe",
        "phone_number": "+1234567890"
    }
    response = await client.put("/users/me/profile", json=update_data, headers=headers)
    assert response.status_code == 200
    assert response.json()["first_name"] == "John"

    # Add Bank Account
    bank_data = {
        "account_holder_name": "John Doe",
        "account_number": "123456789012",
        "ifsc_code": "BANK0001",
        "bank_name": "Test Bank"
    }
    response = await client.post("/users/me/bank-accounts", json=bank_data, headers=headers)
    assert response.status_code == 200
    assert response.json()["account_number_masked"] == "****9012"
    
    # Get Bank Accounts (verify AES decryption works / masking)
    response = await client.get("/users/me/bank-accounts", headers=headers)
    assert response.status_code == 200
    assert len(response.json()) > 0
    assert response.json()[0]["account_number_masked"] == "****9012"

@pytest.mark.asyncio
async def test_kyc_document_flow(client: AsyncClient, test_user_token: str, setup_kyc_data):
    headers = {"Authorization": f"Bearer {test_user_token}"}
    
    # Upload Document
    file_content = b"fake pdf content"
    files = {"file": ("passport.pdf", io.BytesIO(file_content), "application/pdf")}
    data = {"document_type_code": setup_kyc_data["doc_type_code"]}
    
    response = await client.post("/documents/upload", data=data, files=files, headers=headers)
    assert response.status_code == 200
    doc_id = response.json()["id"]
    assert response.json()["status"] == "UPLOADED"

    # Submit for KYC Verification
    kyc_data = {
        "kyc_type": "IDENTITY",
        "document_type_code": setup_kyc_data["doc_type_code"],
        "document_id": doc_id
    }
    response = await client.post("/kyc/verify", json=kyc_data, headers=headers)
    assert response.status_code == 200
    assert response.json()["status"] == "VERIFIED"
    assert response.json()["kyc_type"] == "IDENTITY"
    
    # Verify we can't submit twice
    response = await client.post("/kyc/verify", json=kyc_data, headers=headers)
    assert response.status_code == 400 # ValidationException for already verified
