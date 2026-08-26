import uuid
from decimal import Decimal
import pytest
from unittest.mock import AsyncMock

from app.modules.loan_applications.service import LoanApplicationService
from app.modules.loan_applications.schemas import LoanApplicationCreate, LoanApplicationUpdate, DocumentAttachmentRequest
from app.modules.loan_applications.model import LoanApplication
from app.modules.loan_products.model import LoanProduct
from app.modules.documents.model import Document
from app.core.exceptions import ValidationException, NotFoundException
from app.modules.eligibility.schemas import EligibilityResponse, FailedRule

@pytest.fixture
def mock_uow():
    uow = AsyncMock()
    uow.loan_applications = AsyncMock()
    uow.loan_application_status_history = AsyncMock()
    uow.loan_application_documents = AsyncMock()
    uow.loan_products = AsyncMock()
    uow.documents = AsyncMock()
    return uow

@pytest.fixture
def service(mock_uow):
    return LoanApplicationService(mock_uow)

@pytest.mark.asyncio
async def test_create_draft_application(service, mock_uow):
    user_id = uuid.uuid4()
    product_id = uuid.uuid4()
    
    mock_uow.loan_products.get_by_id.return_value = LoanProduct(
        id=product_id, status="ACTIVE", min_amount=1000, max_amount=5000, min_tenure=12, max_tenure=24
    )
    mock_uow.loan_applications.get_active_application.return_value = None
    
    data = LoanApplicationCreate(
        loan_product_id=product_id,
        requested_amount=Decimal("2000.00"),
        requested_tenure=15,
        purpose="Test"
    )
    
    app = await service.create_application(user_id, data)
    assert app.status == "DRAFT"
    assert app.requested_amount == Decimal("2000.00")
    assert mock_uow.loan_application_status_history.add.called

@pytest.mark.asyncio
async def test_create_application_duplicate(service, mock_uow):
    user_id = uuid.uuid4()
    product_id = uuid.uuid4()
    
    mock_uow.loan_products.get_by_id.return_value = LoanProduct(
        id=product_id, status="ACTIVE", min_amount=1000, max_amount=5000, min_tenure=12, max_tenure=24
    )
    mock_uow.loan_applications.get_active_application.return_value = LoanApplication(id=uuid.uuid4())
    
    data = LoanApplicationCreate(
        loan_product_id=product_id, requested_amount=2000, requested_tenure=15
    )
    
    with pytest.raises(ValidationException, match="active application already exists"):
        await service.create_application(user_id, data)

@pytest.mark.asyncio
async def test_update_draft_application(service, mock_uow):
    user_id = uuid.uuid4()
    app_id = uuid.uuid4()
    product_id = uuid.uuid4()
    
    app = LoanApplication(id=app_id, user_id=user_id, loan_product_id=product_id, status="DRAFT", requested_amount=2000, requested_tenure=12)
    mock_uow.loan_applications.get_by_id.return_value = app
    
    mock_uow.loan_products.get_by_id.return_value = LoanProduct(
        id=product_id, status="ACTIVE", min_amount=1000, max_amount=5000, min_tenure=12, max_tenure=24
    )
    
    data = LoanApplicationUpdate(requested_amount=Decimal("3000.00"))
    
    updated = await service.update_application(app_id, user_id, data)
    assert updated.requested_amount == Decimal("3000.00")

@pytest.mark.asyncio
async def test_attach_documents(service, mock_uow):
    user_id = uuid.uuid4()
    app_id = uuid.uuid4()
    doc_id = uuid.uuid4()
    
    app = LoanApplication(id=app_id, user_id=user_id, status="DRAFT")
    mock_uow.loan_applications.get_by_id.return_value = app
    
    doc = Document(id=doc_id, user_id=user_id)
    mock_uow.documents.get_by_id.return_value = doc
    
    # Mock the select query for duplicates
    mock_result = AsyncMock()
    mock_result.scalars().first.return_value = None
    mock_uow.session.execute.return_value = mock_result
    
    data = DocumentAttachmentRequest(document_ids=[doc_id])
    await service.attach_documents(app_id, user_id, data)
    
    assert mock_uow.loan_application_documents.add.called

@pytest.mark.asyncio
async def test_submit_application_eligibility_failure(service, mock_uow, monkeypatch):
    user_id = uuid.uuid4()
    app_id = uuid.uuid4()
    
    app = LoanApplication(id=app_id, user_id=user_id, status="DRAFT", loan_product_id=uuid.uuid4())
    mock_uow.loan_applications.get_by_id.return_value = app
    
    async def mock_evaluate(*args, **kwargs):
        return EligibilityResponse(eligible=False, failed_rules=[FailedRule(rule="AGE", reason="Too young")])
    
    monkeypatch.setattr("app.modules.eligibility.service.EligibilityEngine.evaluate", mock_evaluate)
    
    await service.submit_application(app_id, user_id)
    
    # Should remain DRAFT
    assert app.status == "DRAFT"
    
    # Verify history was added
    assert mock_uow.loan_application_status_history.add.called
    history_obj = mock_uow.loan_application_status_history.add.call_args[0][0]
    assert history_obj.new_status == "DRAFT"
    assert history_obj.history_metadata["event"] == "ELIGIBILITY_FAILED"

@pytest.mark.asyncio
async def test_submit_application_eligibility_success(service, mock_uow, monkeypatch):
    user_id = uuid.uuid4()
    app_id = uuid.uuid4()
    
    app = LoanApplication(id=app_id, user_id=user_id, status="DRAFT", loan_product_id=uuid.uuid4())
    mock_uow.loan_applications.get_by_id.return_value = app
    
    async def mock_evaluate(*args, **kwargs):
        return EligibilityResponse(eligible=True, failed_rules=[])
    
    monkeypatch.setattr("app.modules.eligibility.service.EligibilityEngine.evaluate", mock_evaluate)
    
    await service.submit_application(app_id, user_id)
    
    # Should transition to SUBMITTED
    assert app.status == "SUBMITTED"
    
    # Verify history was added
    assert mock_uow.loan_application_status_history.add.called
    history_obj = mock_uow.loan_application_status_history.add.call_args[0][0]
    assert history_obj.new_status == "SUBMITTED"
