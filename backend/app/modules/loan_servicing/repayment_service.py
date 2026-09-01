import uuid
from decimal import Decimal
from datetime import datetime
from typing import List

from app.db.unit_of_work import UnitOfWork
from app.core.exceptions import NotFoundException, ValidationException
from app.modules.loan_servicing.model import Repayment, RepaymentSchedule

class RepaymentService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def process_payment(self, account_id: uuid.UUID, amount: Decimal, transaction_ref: str, payment_method: str = "BANK_TRANSFER") -> Repayment:
        """
        Processes a webhook payment with strong idempotency.
        Allocates payment to the outstanding principal/interest based on schedules.
        """
        async with self.uow:
            # 1. Idempotency Check
            existing_repayment = await self.uow.repayments.get_by_transaction_reference(transaction_ref)
            if existing_repayment:
                return existing_repayment # Already processed
            
            # 2. Validate ACTIVE account
            account = await self.uow.loan_accounts.get(account_id)
            if not account or account.status != "ACTIVE":
                raise ValidationException("Cannot process payment for non-active account")

            if amount <= 0:
                raise ValidationException("Payment amount must be positive")

            # 3. Create Repayment
            repayment = Repayment(
                loan_account_id=account.id,
                amount=amount,
                payment_method=payment_method,
                transaction_reference=transaction_ref,
                status="COMPLETED"
            )
            self.uow.session.add(repayment)
            
            # 4. Allocate payment to schedules
            remaining_payment = amount
            schedules = await self.uow.repayment_schedules.get_by_loan_account_id(account.id)
            
            for schedule in schedules:
                if schedule.status == "PAID" or remaining_payment <= 0:
                    continue
                
                amount_needed = schedule.total_due - schedule.amount_paid
                if remaining_payment >= amount_needed:
                    schedule.amount_paid += amount_needed
                    schedule.status = "PAID"
                    schedule.paid_date = datetime.utcnow().date()
                    remaining_payment -= amount_needed
                else:
                    schedule.amount_paid += remaining_payment
                    schedule.status = "PARTIAL"
                    remaining_payment = Decimal("0")
                    
            # 5. Update outstanding balances
            # For simplicity, apply payment to interest first, then principal
            payment_for_balances = amount
            
            if account.outstanding_interest >= payment_for_balances:
                account.outstanding_interest -= payment_for_balances
                payment_for_balances = Decimal("0")
            else:
                payment_for_balances -= account.outstanding_interest
                account.outstanding_interest = Decimal("0")
                
                if account.outstanding_principal >= payment_for_balances:
                    account.outstanding_principal -= payment_for_balances
                else:
                    # Overpayment scenario, clamped for now
                    account.outstanding_principal = Decimal("0")
            
            # Close loan if paid off
            if account.outstanding_principal == Decimal("0") and account.outstanding_interest == Decimal("0"):
                account.status = "CLOSED"
                
            # 5.5 Update Credit Account Exposure (only principal portion reduces exposure conceptually, or total amount depending on rules)
            # Based on user feedback: "Repayment should reduce exposure. Repayment 5000: Outstanding 35000"
            # We will reduce exposure by the total payment amount here for simplicity as requested.
            from app.modules.credit.model import CreditAccount
            from sqlalchemy import select
            stmt = select(CreditAccount).where(CreditAccount.user_id == account.user_id, CreditAccount.status == "ACTIVE").with_for_update()
            credit_acc = await self.uow.session.scalar(stmt)
            if credit_acc:
                credit_acc.outstanding_exposure -= amount
                if credit_acc.outstanding_exposure < 0:
                    credit_acc.outstanding_exposure = Decimal("0")
                
            # 6. Notifications (Outbox pattern)
            from app.modules.notifications.service import NotificationService
            NotificationService.create_notification(
                db=self.uow.session,
                user_id=account.user_id,
                type="PAYMENT_COMPLETED",
                title="Payment Received",
                message=f"We have successfully received your payment of ₹{amount}.",
                entity_type="repayment",
                entity_id=repayment.id,
                metadata_data={"amount": str(amount), "account_id": str(account.id)},
                deduplication_key=f"payment_{transaction_ref}"
            )

            await self.uow.commit()
            
            return repayment
