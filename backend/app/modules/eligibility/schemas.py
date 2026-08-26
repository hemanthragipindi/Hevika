import uuid
from pydantic import BaseModel, Field

class FailedRule(BaseModel):
    rule: str
    reason: str

class EligibilityPreviewRequest(BaseModel):
    loan_product_id: uuid.UUID

class EligibilityResponse(BaseModel):
    eligible: bool
    failed_rules: list[FailedRule] = Field(default_factory=list)
