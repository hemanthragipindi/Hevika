import uuid
from typing import List

from app.db.unit_of_work import UnitOfWork
from app.modules.loan_applications.model import LoanApplication
from app.modules.lender_matching.model import LenderMatch, LenderMatchStatusHistory
from sqlalchemy.exc import IntegrityError
from sqlalchemy import select
from app.modules.loan_products.model import LenderProduct

class LenderMatchingService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def _add_status_history(self, match_id: uuid.UUID, new_status: str, previous_status: str = None, reason: str = None, metadata: dict = None):
        history = LenderMatchStatusHistory(
            lender_match_id=match_id,
            previous_status=previous_status,
            new_status=new_status,
            reason=reason,
            history_metadata=metadata
        )
        self.uow.session.add(history)

    async def match_application(self, application: LoanApplication) -> List[LenderMatch]:
        """
        Match a SUBMITTED application with active lenders and lender products.
        Returns a list of successfully created LenderMatch records.
        """
        # Note: This is usually called inside the same transaction as submission.
        
        # 1. Find all ACTIVE LenderProducts for this LoanProduct where Lender is also ACTIVE
        stmt = select(LenderProduct).where(
            LenderProduct.loan_product_id == application.loan_product_id,
            LenderProduct.is_active == True
        )
        result = await self.uow.session.execute(stmt)
        active_products = result.scalars().all()
        
        matches = []
        for lp in active_products:
            # Check if lender is active
            lender = await self.uow.lenders.get(lp.lender_id)
            if not lender or lender.status != "ACTIVE":
                continue

            # Prevent duplicates by checking if a match already exists
            existing_match_stmt = select(LenderMatch).where(
                LenderMatch.application_id == application.id,
                LenderMatch.lender_id == lender.id
            )
            existing = await self.uow.session.execute(existing_match_stmt)
            if existing.scalars().first():
                continue
            
            # Create match
            match = LenderMatch(
                application_id=application.id,
                lender_id=lender.id,
                lender_product_id=lp.id,
                status="MATCHED"
            )
            self.uow.session.add(match)
            # Need ID for history
            await self.uow.session.flush()
            
            await self._add_status_history(match.id, "MATCHED", reason="Automatic match")
            matches.append(match)
            
        return matches

    async def get_by_application(self, application_id: uuid.UUID, user_id: uuid.UUID) -> List[LenderMatch]:
        async with self.uow:
            app = await self.uow.loan_applications.get(application_id)
            if not app or app.user_id != user_id:
                from app.core.exceptions import NotFoundException
                raise NotFoundException("Loan application not found")
            return await self.uow.lender_matches.get_by_application_id(application_id)

    async def get_by_lender(self, lender_id: uuid.UUID) -> List[LenderMatch]:
        async with self.uow:
            return await self.uow.lender_matches.get_by_lender_id(lender_id)
