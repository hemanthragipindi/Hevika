from decimal import Decimal
import pytest
from app.modules.credit.rules import calculate_credit_limit

def test_credit_limit_calculation_standard_dti():
    # If monthly income is 50,000 and existing EMI is 5,000
    # Available income is 45,000. Multiplier is 6.
    # Max limit should be 270,000
    profile_data = {
        "monthly_income": Decimal("50000.00"),
        "existing_monthly_emi": Decimal("5000.00")
    }
    
    limit = calculate_credit_limit("DEV_V1", profile_data)
    assert limit == Decimal("270000.00")

def test_credit_limit_calculation_negative_available_income():
    # If existing EMI > monthly income
    profile_data = {
        "monthly_income": Decimal("20000.00"),
        "existing_monthly_emi": Decimal("25000.00")
    }
    
    limit = calculate_credit_limit("DEV_V1", profile_data)
    assert limit == Decimal('0')

def test_credit_limit_calculation_no_debt():
    # No existing debt
    profile_data = {
        "monthly_income": Decimal("30000.00"),
        "existing_monthly_emi": Decimal("0.00")
    }
    
    limit = calculate_credit_limit("DEV_V1", profile_data)
    assert limit == Decimal("180000.00")

def test_unknown_calculation_version():
    with pytest.raises(ValueError, match="Unknown calculation version"):
        calculate_credit_limit("PROD_V2", {})
