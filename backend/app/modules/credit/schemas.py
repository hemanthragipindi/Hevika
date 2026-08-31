from decimal import Decimal
from typing import List, Optional, Any
from pydantic import BaseModel, ConfigDict
import uuid
from datetime import datetime

class MockBureauFixtureRequest(BaseModel):
    bureau_score: int
    bureau_status: str = "ACTIVE"
    monthly_income: Decimal
    existing_monthly_emi: Decimal
    total_outstanding_debt: Decimal

class RuleResult(BaseModel):
    rule: str
    passed: bool
    reason: str

class CreditAssessmentResponse(BaseModel):
    id: uuid.UUID
    assessment_date: datetime
    ruleset_version: str
    calculation_version: str
    calculated_max_limit: Decimal
    status: str
    rule_results: List[RuleResult]

    model_config = ConfigDict(from_attributes=True)
