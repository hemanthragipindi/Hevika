import uuid
from datetime import datetime
from decimal import Decimal
from typing import List, Dict, Any

from app.db.unit_of_work import UnitOfWork
from app.core.exceptions import NotFoundException, ValidationException
from app.modules.credit.model import CreditProfile, CreditAssessment
from app.modules.credit.provider import CreditProvider
from app.modules.credit.rules import (
    CURRENT_RULESET_VERSION, 
    CURRENT_CALCULATION_VERSION, 
    ELIGIBILITY_RULES, 
    calculate_credit_limit
)
from sqlalchemy import select

class CreditService:
    def __init__(self, uow: UnitOfWork, provider: CreditProvider):
        self.uow = uow
        self.provider = provider

    async def evaluate_eligibility(self, user_id: uuid.UUID) -> CreditAssessment:
        async with self.uow:
            # 1. Prerequisite Checks
            profile = await self.uow.user_profiles.get_by_user_id(user_id)
            if not profile:
                raise ValidationException("User profile is incomplete.")
            
            if profile.kyc_status != "APPROVED":
                raise ValidationException("KYC must be APPROVED before credit assessment.")

            # Calculate Age
            today = datetime.today().date()
            age = today.year - profile.dob.year - ((today.month, today.day) < (profile.dob.month, profile.dob.day)) if profile.dob else None

            # 2. Financial Aggregation via Provider
            # In a real system, we might pull basic user_data to send to the bureau
            user_data = {"pan": "MOCKPAN123", "phone": "MOCKPHONE"}
            bureau_result = await self.provider.fetch_credit_profile(user_id, user_data)

            # Update or Create CreditProfile
            stmt = select(CreditProfile).where(CreditProfile.user_id == user_id)
            result = await self.uow.session.execute(stmt)
            credit_profile = result.scalar_one_or_none()

            if not credit_profile:
                credit_profile = CreditProfile(user_id=user_id)
                self.uow.session.add(credit_profile)
            
            credit_profile.bureau_score = bureau_result.bureau_score
            credit_profile.bureau_status = bureau_result.bureau_status
            credit_profile.monthly_income = Decimal(str(bureau_result.raw_data.get("monthly_income", 0)))
            credit_profile.existing_monthly_emi = bureau_result.existing_monthly_emi
            credit_profile.total_outstanding_debt = bureau_result.total_outstanding_debt
            credit_profile.last_updated_at = datetime.utcnow()

            # 3. Risk Assessment
            rules = ELIGIBILITY_RULES[CURRENT_RULESET_VERSION]
            rule_results = []
            is_eligible = True

            # Rule: Age
            if age is None:
                rule_results.append({"rule": "AGE", "passed": False, "reason": "Date of birth missing"})
                is_eligible = False
            else:
                passed_age = rules["MINIMUM_AGE"] <= age <= rules["MAXIMUM_AGE"]
                rule_results.append({
                    "rule": "AGE", 
                    "passed": passed_age, 
                    "reason": f"Age {age} must be between {rules['MINIMUM_AGE']} and {rules['MAXIMUM_AGE']}" if not passed_age else ""
                })
                if not passed_age: is_eligible = False

            # Rule: Minimum Bureau Score
            score = credit_profile.bureau_score or 0
            passed_score = score >= rules["MINIMUM_BUREAU_SCORE"]
            rule_results.append({
                "rule": "MINIMUM_BUREAU_SCORE",
                "passed": passed_score,
                "reason": f"Score {score} is below minimum {rules['MINIMUM_BUREAU_SCORE']}" if not passed_score else ""
            })
            if not passed_score: is_eligible = False

            # Rule: Minimum Income
            income = credit_profile.monthly_income
            passed_income = income >= rules["MINIMUM_INCOME"]
            rule_results.append({
                "rule": "MINIMUM_INCOME",
                "passed": passed_income,
                "reason": f"Income {income} is below minimum {rules['MINIMUM_INCOME']}" if not passed_income else ""
            })
            if not passed_income: is_eligible = False

            # 4. Credit Limit Calculation
            max_limit = Decimal('0')
            if is_eligible:
                snapshot = {
                    "monthly_income": income,
                    "existing_monthly_emi": credit_profile.existing_monthly_emi
                }
                max_limit = calculate_credit_limit(CURRENT_CALCULATION_VERSION, snapshot)

            # 5. Save Immutable Assessment
            assessment = CreditAssessment(
                user_id=user_id,
                ruleset_version=CURRENT_RULESET_VERSION,
                calculation_version=CURRENT_CALCULATION_VERSION,
                calculated_max_limit=max_limit,
                status="ELIGIBLE" if is_eligible else "INELIGIBLE",
                rule_results=rule_results,
                snapshot_data={
                    "age": age,
                    "bureau_score": score,
                    "monthly_income": str(income),
                    "existing_monthly_emi": str(credit_profile.existing_monthly_emi),
                    "total_outstanding_debt": str(credit_profile.total_outstanding_debt)
                }
            )
            self.uow.session.add(assessment)
            await self.uow.commit()

            return assessment

    async def get_latest_assessment(self, user_id: uuid.UUID) -> CreditAssessment | None:
        async with self.uow:
            stmt = select(CreditAssessment).where(CreditAssessment.user_id == user_id).order_by(CreditAssessment.assessment_date.desc()).limit(1)
            result = await self.uow.session.execute(stmt)
            return result.scalar_one_or_none()

    async def get_eligible_offers(self, user_id: uuid.UUID) -> List[Any]:
        # To be implemented when Loan Products exist and are wired correctly
        # This will fetch the latest CreditAssessment, and filter available loan products
        pass
