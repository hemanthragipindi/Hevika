import uuid
import datetime
from decimal import Decimal
import pytest
from unittest.mock import AsyncMock, MagicMock

from app.modules.eligibility.service import EligibilityEngine
from app.modules.eligibility.schemas import EligibilityResponse
from app.core.exceptions import ValidationException
from app.modules.loan_products.model import LoanProduct, EligibilityRule
from app.modules.users.model import UserProfile, UserEmployment
from app.modules.kyc.model import KycRecord

@pytest.fixture
def mock_uow():
    uow = AsyncMock()
    
    # Setup mocks
    uow.user_profiles = AsyncMock()
    uow.user_employments = AsyncMock()
    uow.kyc_records = AsyncMock()
    uow.loan_products = AsyncMock()
    uow.eligibility_rules = AsyncMock()
    
    return uow

@pytest.fixture
def engine(mock_uow):
    return EligibilityEngine(mock_uow)

@pytest.mark.asyncio
async def test_eligibility_engine_missing_kyc(engine, mock_uow):
    # Setup user data without verified KYC
    mock_uow.kyc_records.get_by_user_id.return_value = [
        KycRecord(status="PENDING")
    ]
    mock_uow.loan_products.get_by_id.return_value = LoanProduct(status="ACTIVE")
    mock_uow.eligibility_rules.get_by_product.return_value = []
    
    response = await engine.evaluate(uuid.uuid4(), uuid.uuid4())
    assert response.eligible is False
    assert len(response.failed_rules) == 1
    assert response.failed_rules[0].rule == "KYC_REQUIRED"

@pytest.mark.asyncio
async def test_eligibility_engine_all_pass(engine, mock_uow):
    # Setup perfect user
    mock_uow.kyc_records.get_by_user_id.return_value = [KycRecord(status="VERIFIED")]
    
    profile = UserProfile(date_of_birth=datetime.date.today() - datetime.timedelta(days=365*30))
    mock_uow.user_profiles.get_by_user_id.return_value = profile
    
    emp = UserEmployment(monthly_income=Decimal("60000.00"))
    mock_uow.user_employments.get_by_user_id.return_value = [emp]
    
    mock_uow.loan_products.get_by_id.return_value = LoanProduct(status="ACTIVE")
    
    # Rules
    mock_uow.eligibility_rules.get_by_product.return_value = [
        EligibilityRule(code="MIN_AGE_21", rule_type="MIN_AGE", operator="GREATER_THAN", value=21, is_active=True),
        EligibilityRule(code="MIN_INC_50K", rule_type="MIN_INCOME", operator="GREATER_THAN", value=50000, is_active=True)
    ]
    
    response = await engine.evaluate(uuid.uuid4(), uuid.uuid4())
    assert response.eligible is True
    assert len(response.failed_rules) == 0

@pytest.mark.asyncio
async def test_eligibility_engine_multiple_failures(engine, mock_uow):
    mock_uow.kyc_records.get_by_user_id.return_value = [KycRecord(status="VERIFIED")]
    profile = UserProfile(date_of_birth=datetime.date.today() - datetime.timedelta(days=365*19)) # Age 19
    mock_uow.user_profiles.get_by_user_id.return_value = profile
    emp = UserEmployment(monthly_income=Decimal("40000.00")) # Income 40k
    mock_uow.user_employments.get_by_user_id.return_value = [emp]
    
    mock_uow.loan_products.get_by_id.return_value = LoanProduct(status="ACTIVE")
    
    mock_uow.eligibility_rules.get_by_product.return_value = [
        EligibilityRule(code="MIN_AGE_21", rule_type="MIN_AGE", operator="GREATER_THAN", value=21, is_active=True),
        EligibilityRule(code="MIN_INC_50K", rule_type="MIN_INCOME", operator="GREATER_THAN", value=50000, is_active=True)
    ]
    
    response = await engine.evaluate(uuid.uuid4(), uuid.uuid4())
    assert response.eligible is False
    assert len(response.failed_rules) == 2

@pytest.mark.asyncio
async def test_eligibility_engine_missing_data(engine, mock_uow):
    mock_uow.kyc_records.get_by_user_id.return_value = [KycRecord(status="VERIFIED")]
    mock_uow.user_profiles.get_by_user_id.return_value = None
    mock_uow.user_employments.get_by_user_id.return_value = []
    
    mock_uow.loan_products.get_by_id.return_value = LoanProduct(status="ACTIVE")
    mock_uow.eligibility_rules.get_by_product.return_value = [
        EligibilityRule(code="MIN_AGE_21", rule_type="MIN_AGE", operator="GREATER_THAN", value=21, is_active=True)
    ]
    
    response = await engine.evaluate(uuid.uuid4(), uuid.uuid4())
    assert response.eligible is False
    assert len(response.failed_rules) == 1
    assert "Age not available" in response.failed_rules[0].reason

@pytest.mark.asyncio
async def test_eligibility_engine_unsupported_operator(engine, mock_uow):
    mock_uow.kyc_records.get_by_user_id.return_value = [KycRecord(status="VERIFIED")]
    profile = UserProfile(date_of_birth=datetime.date.today() - datetime.timedelta(days=365*30))
    mock_uow.user_profiles.get_by_user_id.return_value = profile
    mock_uow.user_employments.get_by_user_id.return_value = []
    
    mock_uow.loan_products.get_by_id.return_value = LoanProduct(status="ACTIVE")
    
    mock_uow.eligibility_rules.get_by_product.return_value = [
        EligibilityRule(code="BAD_RULE", rule_type="MIN_AGE", operator="SOME_WEIRD_OP", value=21, is_active=True)
    ]
    
    with pytest.raises(ValidationException, match="Unsupported operator"):
        await engine.evaluate(uuid.uuid4(), uuid.uuid4())

@pytest.mark.asyncio
async def test_eligibility_engine_inactive_product(engine, mock_uow):
    mock_uow.loan_products.get_by_id.return_value = LoanProduct(status="INACTIVE")
    response = await engine.evaluate(uuid.uuid4(), uuid.uuid4())
    assert response.eligible is False
    assert response.failed_rules[0].rule == "PRODUCT_INACTIVE"

@pytest.mark.asyncio
async def test_eligibility_engine_between_operator(engine, mock_uow):
    mock_uow.kyc_records.get_by_user_id.return_value = [KycRecord(status="VERIFIED")]
    profile = UserProfile(date_of_birth=datetime.date.today() - datetime.timedelta(days=365*35))
    mock_uow.user_profiles.get_by_user_id.return_value = profile
    mock_uow.user_employments.get_by_user_id.return_value = []
    
    mock_uow.loan_products.get_by_id.return_value = LoanProduct(status="ACTIVE")
    
    mock_uow.eligibility_rules.get_by_product.return_value = [
        EligibilityRule(code="AGE_BETWEEN_30_40", rule_type="AGE", operator="BETWEEN", value=[30, 40], is_active=True)
    ]
    
    response = await engine.evaluate(uuid.uuid4(), uuid.uuid4())
    assert response.eligible is True
