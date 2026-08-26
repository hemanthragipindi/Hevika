import uuid
import secrets
from datetime import datetime
from decimal import Decimal
from dateutil.relativedelta import relativedelta

from app.db.unit_of_work import UnitOfWork
from app.modules.lender_matching.model import LoanOffer
from app.modules.loan_servicing.model import LoanAccount, RepaymentSchedule

class LoanServicingService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    def _generate_account_number(self) -> str:
        # Simple format: L-YYYYMMDD-RANDOM
        date_str = datetime.utcnow().strftime("%Y%m%d")
        rand = secrets.token_hex(4).upper()
        return f"L-{date_str}-{rand}"

    async def activate_loan(self, offer: LoanOffer) -> LoanAccount:
        """
        Called exclusively by DisbursementService within its transaction.
        Creates LoanAccount, calculates RepaymentSchedules, and marks as ACTIVE.
        """
        # Fetch the application to get the user_id
        application = await self.uow.loan_applications.get(offer.application_id)
        
        # Calculate total interest (EMI * tenure - principal)
        # Handle 0 interest edge case
        total_due = Decimal("0")
        if offer.emi:
            total_due = offer.emi * offer.tenure
        else:
            total_due = offer.loan_amount
            
        total_interest = max(Decimal("0"), total_due - offer.loan_amount)

        loan_account = LoanAccount(
            user_id=application.user_id,
            offer_id=offer.id,
            account_number=self._generate_account_number(),
            status="ACTIVE",
            principal_amount=offer.loan_amount,
            total_interest_due=total_interest,
            outstanding_principal=offer.loan_amount,
            outstanding_interest=total_interest,
            total_amount_due=total_due,
            next_due_date=datetime.utcnow().date() + relativedelta(months=1)
        )
        self.uow.session.add(loan_account)
        await self.uow.session.flush()

        # Generate schedule
        self._generate_repayment_schedules(loan_account, offer)
        
        return loan_account

    def _generate_repayment_schedules(self, loan_account: LoanAccount, offer: LoanOffer):
        """
        Generates EMI schedule. Flat distribution for simplicity.
        """
        emi = offer.emi if offer.emi else offer.loan_amount / offer.tenure
        
        # Very simple flat distribution
        principal_comp = offer.loan_amount / offer.tenure
        interest_comp = max(Decimal("0"), emi - principal_comp)
        
        start_date = datetime.utcnow().date()
        
        for i in range(1, offer.tenure + 1):
            due_date = start_date + relativedelta(months=i)
            
            # Handle rounding on the last installment
            if i == offer.tenure:
                accumulated_principal = principal_comp * (offer.tenure - 1)
                accumulated_interest = interest_comp * (offer.tenure - 1)
                principal_comp = loan_account.principal_amount - accumulated_principal
                interest_comp = loan_account.total_interest_due - accumulated_interest
                emi = principal_comp + interest_comp
            
            schedule = RepaymentSchedule(
                loan_account_id=loan_account.id,
                installment_number=i,
                due_date=due_date,
                principal_component=principal_comp,
                interest_component=interest_comp,
                total_due=emi,
                amount_paid=Decimal("0"),
                status="PENDING"
            )
            self.uow.session.add(schedule)
