import uuid
import datetime
from decimal import Decimal
from typing import Any

from app.db.unit_of_work import UnitOfWork
from app.modules.eligibility.schemas import EligibilityResponse, FailedRule
from app.core.exceptions import NotFoundException, ValidationException

class EligibilityEngine:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def evaluate(self, user_id: uuid.UUID, loan_product_id: uuid.UUID) -> EligibilityResponse:
        from app.modules.credit.service import CreditBureauService
        
        async with self.uow:
            # 1. Fetch user data
            profile = await self.uow.user_profiles.get_by_user_id(user_id)
            employments = await self.uow.user_employments.get_by_user_id(user_id)
            kyc_records = await self.uow.kyc_records.get_by_user_id(user_id)

            # 2. Fetch loan product and its rules
            product = await self.uow.loan_products.get(loan_product_id)
            if not product:
                raise NotFoundException("Loan product not found")

            if product.status != "ACTIVE":
                return EligibilityResponse(
                    eligible=False, 
                    failed_rules=[FailedRule(rule="PRODUCT_INACTIVE", reason="Loan product is not active.")]
                )

            rules = await self.uow.eligibility_rules.get_by_product(loan_product_id)

            failed_rules = []

            # 3. Prerequisites: KYC must be verified
            # We assume KYC type "IDENTITY" is required at minimum.
            # If your architecture requires multiple KYC types, adjust here.
            is_kyc_verified = False
            for kyc in kyc_records:
                if kyc.status in ["VERIFIED", "MOCK_VERIFIED"]:
                    is_kyc_verified = True
                    break
            
            if not is_kyc_verified:
                failed_rules.append(FailedRule(
                    rule="KYC_REQUIRED",
                    reason="User has not completed KYC verification."
                ))

            # Fetch credit score
            credit_service = CreditBureauService(self.uow)
            bureau_result = await credit_service.get_or_fetch_credit_report(user_id)

            # Resolve user context
            context = self._build_context(profile, employments, bureau_result)

            # 4. Evaluate each rule
            for rule in rules:
                if not rule.is_active:
                    continue

                try:
                    passed, reason = self._evaluate_rule(rule, context)
                    if not passed:
                        failed_rules.append(FailedRule(rule=rule.code, reason=reason))
                except ValidationException as e:
                    # Raised for unsupported rule_type or operator to prevent accidental approval
                    raise e
                except Exception as e:
                    # In case of missing data for a rule (e.g. no profile), we mark it as failed
                    failed_rules.append(FailedRule(rule=rule.code, reason=str(e)))

            return EligibilityResponse(
                eligible=len(failed_rules) == 0,
                failed_rules=failed_rules
            )

    def _build_context(self, profile, employments, bureau_result) -> dict:
        context = {}
        if profile and profile.dob:
            # Calculate age approx
            today = datetime.date.today()
            age = today.year - profile.dob.year - ((today.month, today.day) < (profile.dob.month, profile.dob.day))
            context['AGE'] = age

        # Income calculation
        total_income = Decimal('0')
        if employments:
            for emp in employments:
                if emp.monthly_income:
                    total_income += emp.monthly_income
        context['MIN_INCOME'] = total_income

        if bureau_result.result_code == "SUCCESS":
            context['CIBIL_SCORE'] = bureau_result.bureau_score
        else:
            context['CIBIL_SCORE'] = None
            context['CREDIT_BUREAU_FAILURE_REASON'] = bureau_result.result_code

        return context

    def _evaluate_rule(self, rule, context: dict) -> tuple[bool, str]:
        rule_type = rule.rule_type
        operator = rule.operator
        rule_value = rule.value.get("value") if isinstance(rule.value, dict) else rule.value
        
        # Determine actual value
        if rule_type == 'MIN_INCOME':
            actual_value = context.get('MIN_INCOME', Decimal('0'))
            if isinstance(rule_value, (int, float, str)):
                rule_value = Decimal(str(rule_value))
        elif rule_type in ['MIN_AGE', 'MAX_AGE', 'AGE']:
            if 'AGE' not in context:
                return False, "Age not available. Profile incomplete."
            actual_value = context['AGE']
            rule_value = int(rule_value) if not isinstance(rule_value, list) else [int(v) for v in rule_value]
        elif rule_type == 'CIBIL_SCORE':
            actual_value = context.get('CIBIL_SCORE')
            if actual_value is None:
                return False, "CIBIL score is not available."
            rule_value = int(rule_value)
        else:
            raise ValidationException(f"Unsupported rule_type: {rule_type}")

        # Evaluate based on operator
        if operator == 'GREATER_THAN':
            if actual_value > rule_value:
                return True, ""
            return False, f"{rule_type} ({actual_value}) must be greater than {rule_value}"
            
        elif operator == 'LESS_THAN':
            if actual_value < rule_value:
                return True, ""
            return False, f"{rule_type} ({actual_value}) must be less than {rule_value}"
            
        elif operator == 'EQUALS':
            if actual_value == rule_value:
                return True, ""
            return False, f"{rule_type} ({actual_value}) must be equal to {rule_value}"
            
        elif operator == 'BETWEEN':
            if not isinstance(rule_value, list) or len(rule_value) != 2:
                raise ValidationException(f"Invalid rule_value for BETWEEN operator: {rule_value}")
            min_val, max_val = rule_value
            if rule_type == 'MIN_INCOME':
                min_val = Decimal(str(min_val))
                max_val = Decimal(str(max_val))
            if min_val <= actual_value <= max_val:
                return True, ""
            return False, f"{rule_type} ({actual_value}) must be between {min_val} and {max_val}"
            
        else:
            raise ValidationException(f"Unsupported operator: {operator}")
