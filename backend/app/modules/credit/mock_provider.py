from decimal import Decimal
import uuid
from typing import Dict, Any

from app.modules.credit.provider import CreditProvider, CreditBureauResult
from app.modules.credit.model import MockBureauFixture
from app.db.unit_of_work import UnitOfWork
from sqlalchemy import select

class MockCreditBureau(CreditProvider):
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def fetch_credit_profile(self, user_id: uuid.UUID, user_data: Dict[str, Any]) -> CreditBureauResult:
        """
        Fetches the explicitly set mock fixture for this user.
        If no fixture exists, returns a default 'NO_HISTORY' profile.
        """
        async with self.uow:
            stmt = select(MockBureauFixture).where(MockBureauFixture.user_id == user_id)
            result = await self.uow.session.execute(stmt)
            fixture = result.scalar_one_or_none()

            if fixture:
                return CreditBureauResult(
                    bureau_score=fixture.bureau_score,
                    bureau_status=fixture.bureau_status,
                    existing_monthly_emi=fixture.existing_monthly_emi,
                    total_outstanding_debt=fixture.total_outstanding_debt,
                    raw_data={
                        "monthly_income": float(fixture.monthly_income),
                        "provider": "MOCK"
                    }
                )
            
            # Default fallback if developer didn't set a fixture
            return CreditBureauResult(
                bureau_score=None,
                bureau_status="NO_HISTORY",
                existing_monthly_emi=Decimal('0'),
                total_outstanding_debt=Decimal('0'),
                raw_data={"provider": "MOCK", "note": "No fixture found"}
            )
