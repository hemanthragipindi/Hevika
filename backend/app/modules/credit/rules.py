from decimal import Decimal
from typing import Dict, Any

# Version identifiers
CURRENT_RULESET_VERSION = "RULESET_V1"
CURRENT_CALCULATION_VERSION = "DEV_V1"

# Ruleset definitions
ELIGIBILITY_RULES = {
    "RULESET_V1": {
        "MINIMUM_AGE": 21,
        "MAXIMUM_AGE": 60,
        "MINIMUM_INCOME": Decimal("15000.00"),
        "MINIMUM_BUREAU_SCORE": 650,
        "MAXIMUM_DTI_RATIO": Decimal("0.50"), # 50%
    }
}

# Credit Limit Calculations
def calculate_credit_limit(version: str, profile_data: Dict[str, Any]) -> Decimal:
    """
    Calculates the maximum credit limit based on the given version logic.
    """
    if version == "DEV_V1":
        # Dev Logic: Limit is (Monthly Income - Existing EMI) * 6
        income = profile_data.get("monthly_income", Decimal('0'))
        existing_emi = profile_data.get("existing_monthly_emi", Decimal('0'))
        
        available_income = income - existing_emi
        if available_income < 0:
            return Decimal('0')
            
        return available_income * Decimal('6')
        
    raise ValueError(f"Unknown calculation version: {version}")
