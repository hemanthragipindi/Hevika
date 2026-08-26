import uuid
import pytest
from unittest.mock import AsyncMock

from app.modules.lenders.service import LenderService
from app.modules.loan_products.service import LenderProductService
from app.core.exceptions import AuthorizationException, ValidationException
from app.modules.loan_products.schemas import LenderProductCreate

@pytest.fixture
def mock_uow():
    uow = AsyncMock()
    uow.lenders = AsyncMock()
    uow.loan_products = AsyncMock()
    uow.lender_products = AsyncMock()
    return uow

@pytest.mark.asyncio
async def test_lender_product_isolation(mock_uow):
    service = LenderProductService(mock_uow)
    lender_id = uuid.uuid4()
    another_lender_id = uuid.uuid4()
    
    # Simulating a user trying to configure product for a different lender
    # The API router enforces isolation by passing the current_lender_id from dependencies.
    # The dependency get_current_lender_id gets the ID from the user's lender_associations.
    # We test the service level logic making sure we can only add if lender exists.
    mock_uow.lenders.get_by_id.return_value = None
    
    data = LenderProductCreate(
        loan_product_id=uuid.uuid4(),
        is_active=True
    )
    
    from app.core.exceptions import NotFoundException
    with pytest.raises(NotFoundException, match="Lender not found"):
        await service.configure_lender_product(lender_id, data)

@pytest.mark.asyncio
async def test_admin_lender_creation_success(mock_uow):
    service = LenderService(mock_uow)
    
    from app.modules.lenders.schemas import LenderCreate
    data = LenderCreate(
        code="TEST",
        legal_name="Test Lender",
        display_name="Test",
        lender_type="BANK"
    )
    
    mock_uow.lenders.get_by_code.return_value = None
    
    result = await service.create_lender(data)
    assert result.code == "TEST"
    assert result.status == "ACTIVE"
