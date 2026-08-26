import uuid
from typing import List

from app.db.unit_of_work import UnitOfWork
from app.modules.loan_products.model import LoanProduct, LenderProduct, EligibilityRule
from app.modules.loan_products.schemas import LoanProductCreate, LenderProductCreate, EligibilityRuleCreate
from app.core.exceptions import NotFoundException, ValidationException

class LoanProductService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def get_all_loan_products(self) -> List[LoanProduct]:
        async with self.uow:
            from sqlalchemy import select
            stmt = select(LoanProduct)
            result = await self.uow.session.execute(stmt)
            return list(result.scalars().all())

    async def get_available_products(self) -> List[LoanProduct]:
        async with self.uow:
            from sqlalchemy import select
            stmt = select(LoanProduct).where(LoanProduct.status == "ACTIVE")
            result = await self.uow.session.execute(stmt)
            return list(result.scalars().all())

    async def get_loan_product(self, product_id: uuid.UUID) -> LoanProduct:
        async with self.uow:
            product = await self.uow.loan_products.get_by_id(product_id)
            if not product:
                raise NotFoundException("Loan product not found")
            return product

    async def create_loan_product(self, data: LoanProductCreate) -> LoanProduct:
        async with self.uow:
            existing = await self.uow.loan_products.get_by_code(data.code)
            if existing:
                raise ValidationException(f"Loan product with code {data.code} already exists")

            if data.max_amount < data.min_amount:
                raise ValidationException("max_amount cannot be less than min_amount")
            if data.max_tenure < data.min_tenure:
                raise ValidationException("max_tenure cannot be less than min_tenure")

            product = LoanProduct(
                code=data.code,
                category=data.category,
                name=data.name,
                min_amount=data.min_amount,
                max_amount=data.max_amount,
                min_tenure=data.min_tenure,
                max_tenure=data.max_tenure,
                status=data.status
            )
            self.uow.loan_products.add(product)
            await self.uow.commit()
            return product

    async def get_eligibility_rules(self, product_id: uuid.UUID) -> List[EligibilityRule]:
        async with self.uow:
            return await self.uow.eligibility_rules.get_by_product(product_id)

    async def add_eligibility_rule(self, product_id: uuid.UUID, data: EligibilityRuleCreate) -> EligibilityRule:
        async with self.uow:
            product = await self.uow.loan_products.get_by_id(product_id)
            if not product:
                raise NotFoundException("Loan product not found")

            existing = await self.uow.eligibility_rules.get_by_code(data.code)
            if existing:
                raise ValidationException(f"Eligibility rule with code {data.code} already exists")

            rule = EligibilityRule(
                code=data.code,
                loan_product_id=product_id,
                rule_type=data.rule_type,
                operator=data.operator,
                value=data.value,
                is_active=data.is_active
            )
            self.uow.eligibility_rules.add(rule)
            await self.uow.commit()
            return rule

class LenderProductService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def get_lender_products(self, lender_id: uuid.UUID) -> List[LenderProduct]:
        async with self.uow:
            return await self.uow.lender_products.get_by_lender(lender_id)

    async def configure_lender_product(self, lender_id: uuid.UUID, data: LenderProductCreate) -> LenderProduct:
        async with self.uow:
            # Verify lender exists
            lender = await self.uow.lenders.get_by_id(lender_id)
            if not lender:
                raise NotFoundException("Lender not found")

            # Verify product exists
            product = await self.uow.loan_products.get_by_id(data.loan_product_id)
            if not product:
                raise NotFoundException("Loan product not found")

            # Check for existing lender product
            lender_product = await self.uow.lender_products.get_by_lender_and_product(lender_id, data.loan_product_id)
            
            if not lender_product:
                lender_product = LenderProduct(
                    lender_id=lender_id,
                    loan_product_id=data.loan_product_id
                )
                self.uow.lender_products.add(lender_product)

            # Update attributes
            lender_product.is_active = data.is_active
            lender_product.interest_rate_min = data.interest_rate_min
            lender_product.interest_rate_max = data.interest_rate_max
            lender_product.processing_fee_min = data.processing_fee_min
            lender_product.processing_fee_max = data.processing_fee_max
            lender_product.product_metadata = data.product_metadata

            await self.uow.commit()
            return lender_product
