import uuid
from sqlalchemy import select
from typing import Optional
from decimal import Decimal

from app.db.unit_of_work import UnitOfWork
from app.modules.credit.model import CreditAccount, CreditWithdrawal, CreditLedgerEntry

class CreditService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def get_credit_account(self, user_id: uuid.UUID) -> Optional[CreditAccount]:
        """Fetch the active credit account for a user."""
        async with self.uow as uow:
            stmt = select(CreditAccount).where(
                CreditAccount.user_id == user_id,
                CreditAccount.status == "ACTIVE"
            )
            result = await uow.session.execute(stmt)
            return result.scalars().first()
            
    async def get_credit_account_for_update(self, user_id: uuid.UUID, uow: UnitOfWork) -> Optional[CreditAccount]:
        """Fetch the credit account inside an existing transaction, locked for update."""
        stmt = select(CreditAccount).where(
            CreditAccount.user_id == user_id,
            CreditAccount.status == "ACTIVE"
        ).with_for_update()
        result = await uow.session.execute(stmt)
        return result.scalars().first()

    async def withdraw(self, user_id: uuid.UUID, amount: Decimal, bank_account_id: uuid.UUID, term_id: uuid.UUID, agreement_document_id: uuid.UUID, agreement_version: int, agreement_accepted: bool, ip_address: str = None) -> 'CreditWithdrawal':
        from app.core.exceptions import ValidationException
        from app.modules.credit.model import CreditWithdrawal
        from sqlalchemy import func
        
        async with self.uow as uow:
            account = await self.get_credit_account_for_update(user_id, uow)
            if not account:
                raise ValidationException("Active credit account not found.")
            if account.status != "ACTIVE":
                raise ValidationException("Credit account is not active.")
                
            stmt_pending = select(func.coalesce(func.sum(CreditWithdrawal.amount), Decimal('0.00'))).where(
                CreditWithdrawal.credit_account_id == account.id,
                CreditWithdrawal.status.in_(["INITIATED", "PROCESSING"])
            )
            res_pending = await uow.session.execute(stmt_pending)
            pending_amount = res_pending.scalar_one()
            
            real_available = account.available_credit - pending_amount

            if real_available < amount:
                raise ValidationException("Insufficient available credit considering pending withdrawals.")
                
            if amount <= 0:
                raise ValidationException("Withdrawal amount must be greater than zero.")
                
            if not agreement_accepted:
                raise ValidationException("You must accept the formal agreement to proceed.")
                
            stmt_term = select(CreditTerm).join(CreditAccountTerm).where(
                CreditAccountTerm.credit_account_id == account.id,
                CreditTerm.id == term_id,
                CreditTerm.status == "ACTIVE"
            )
            res_term = await uow.session.execute(stmt_term)
            term = res_term.scalars().first()
            if not term:
                raise ValidationException("Invalid or unassigned credit term.")

            interest_amount = (amount * term.interest_rate) / Decimal("100.0")
            total_repayment = amount + interest_amount
            from dateutil.relativedelta import relativedelta
            import datetime
            due_date = datetime.datetime.now(datetime.timezone.utc) + relativedelta(months=term.tenure_months)

            withdrawal = CreditWithdrawal(
                credit_account_id=account.id,
                amount=amount,
                bank_account_id=bank_account_id,
                status="INITIATED",
                term_id=term_id,
                interest_rate=term.interest_rate,
                tenure_months=term.tenure_months,
                interest_amount=interest_amount.quantize(Decimal('0.01')),
                total_repayment=total_repayment.quantize(Decimal('0.01')),
                due_date=due_date,
                agreement_document_id=agreement_document_id,
                agreement_version=agreement_version,
                agreement_generated_at=datetime.datetime.now(datetime.timezone.utc),
                agreement_accepted_at=datetime.datetime.now(datetime.timezone.utc),
                agreement_accepted_ip=ip_address
            )
            uow.session.add(withdrawal)
            await uow.session.flush() # get withdrawal.id
            
            from app.modules.users.model import UserBankAccount, UserProfile
            
            # Fetch bank account to get details
            stmt_bank = select(UserBankAccount).where(
                UserBankAccount.id == bank_account_id,
                UserBankAccount.user_id == user_id
            )
            res_bank = await uow.session.execute(stmt_bank)
            bank = res_bank.scalars().first()
            if not bank:
                raise ValidationException("Verified bank account not found.")

            stmt_prof = select(UserProfile).where(UserProfile.user_id == user_id)
            res_prof = await uow.session.execute(stmt_prof)
            prof = res_prof.scalars().first()

            # Store info we need for the provider call outside the transaction
            provider_kwargs = {
                "amount": amount,
                "bank_account_id": str(bank_account_id),
                "reference_id": str(withdrawal.id),
                "user_name": bank.account_holder_name or f"{prof.first_name} {prof.last_name}",
                "account_number": bank.account_number_encrypted,
                "ifsc": bank.ifsc_code
            }

            withdrawal_id = withdrawal.id
            await uow.commit()
            
        # --- PHASE B: EXTERNAL PROVIDER CALL (Outside DB Transaction) ---
        from app.modules.payments.payout_provider import get_payout_provider
        provider = get_payout_provider()
        
        try:
            payout_res = await provider.initiate_payout(**provider_kwargs)
            new_status = payout_res.get("status", "PROCESSING")
            new_ref = payout_res.get("provider_payout_id")
            failure_reason = None
        except Exception as e:
            import httpx
            if isinstance(e, httpx.HTTPStatusError):
                # 400 (Bad Request) and 422 (Unprocessable Entity) are usually definitive validation failures.
                # 401/403 (Auth), 404 (Not Found), 429 (Rate Limit), 408 (Timeout) might be ambiguous or transient API issues.
                if e.response.status_code in (400, 422):
                    new_status = "FAILED"
                    failure_reason = f"Provider rejected (Definitive): {e.response.status_code} - {e.response.text}"
                else:
                    new_status = "PENDING_RECONCILIATION"
                    failure_reason = f"Provider 4xx/5xx error (Ambiguous): {e.response.status_code} - {e.response.text}"
            elif isinstance(e, httpx.RequestError):
                new_status = "PENDING_RECONCILIATION"
                failure_reason = f"Provider network/timeout error: {str(e)}"
            else:
                new_status = "PENDING_RECONCILIATION"
                failure_reason = f"Unexpected error: {str(e)}"
            new_ref = None
            
        # --- PHASE C: DATABASE TRANSACTION (Update Provider Status) ---
        async with self.uow as uow:
            stmt_update = select(CreditWithdrawal).where(CreditWithdrawal.id == withdrawal_id).with_for_update()
            res_update = await uow.session.execute(stmt_update)
            withdrawal = res_update.scalars().first()
            if withdrawal:
                withdrawal.status = new_status
                if new_ref:
                    withdrawal.reference_id = new_ref
                if failure_reason:
                    withdrawal.failure_reason = failure_reason
                await uow.commit()
                await uow.session.refresh(withdrawal)
            return withdrawal

    async def mock_process_withdrawal(self, withdrawal_id: uuid.UUID) -> None:
        """Simulates asynchronous webhook processing of a withdrawal."""
        import asyncio
        await asyncio.sleep(2)  # Simulate network/processing delay
        
        async with self.uow as uow:
            stmt = select(CreditWithdrawal).where(CreditWithdrawal.id == withdrawal_id)
            result = await uow.session.execute(stmt)
            withdrawal = result.scalars().first()
            if not withdrawal or not withdrawal.reference_id:
                return
            reference_id = withdrawal.reference_id
            
        await self.process_successful_payout(withdrawal_id, reference_id)

    async def process_successful_payout(self, withdrawal_id: uuid.UUID, provider_payout_id: str) -> None:
        """Canonical financial processing for a successful payout."""
        from app.modules.credit.model import CreditWithdrawal, CreditLedgerEntry, CreditAccount, Repayment
        async with self.uow as uow:
            stmt = select(CreditWithdrawal).where(CreditWithdrawal.id == withdrawal_id).with_for_update()
            result = await uow.session.execute(stmt)
            withdrawal = result.scalars().first()
            
            if not withdrawal or withdrawal.status == "PROCESSED":
                return # Idempotent if already processed
            
            # Transition safety: Only INITIATED, PENDING_RECONCILIATION, or PROCESSING can become PROCESSED
            if withdrawal.status not in ("INITIATED", "PENDING_RECONCILIATION", "PROCESSING"):
                return
                
            if not withdrawal.reference_id:
                withdrawal.reference_id = provider_payout_id
            elif withdrawal.reference_id != provider_payout_id:
                # Reference mismatch - reject
                raise ValueError("Provider payout ID mismatch")

            stmt_acc = select(CreditAccount).where(CreditAccount.id == withdrawal.credit_account_id).with_for_update()
            res_acc = await uow.session.execute(stmt_acc)
            account = res_acc.scalars().first()
            if account.available_credit < withdrawal.amount:
                # Should not happen if locking holds, but safe check
                withdrawal.status = "FAILED"
                withdrawal.failure_reason = "Insufficient credit at webhook time."
            else:
                withdrawal.status = "PROCESSED"
                account.outstanding_exposure += withdrawal.amount
                
                ledger_entry = CreditLedgerEntry(
                    credit_account_id=account.id,
                    amount=withdrawal.amount,
                    transaction_type="DISBURSEMENT",
                    reference_id=str(withdrawal.id),
                    balance_after=account.outstanding_exposure
                )
                uow.session.add(ledger_entry)

                repayment = Repayment(
                    user_id=account.user_id,
                    credit_account_id=account.id,
                    withdrawal_id=withdrawal.id,
                    principal_due=withdrawal.amount,
                    interest_due=withdrawal.interest_amount,
                    total_due=withdrawal.total_repayment,
                    remaining_principal=withdrawal.amount,
                    remaining_interest=withdrawal.interest_amount,
                    remaining_amount=withdrawal.total_repayment,
                    due_date=withdrawal.due_date,
                    status="PENDING"
                )
                uow.session.add(repayment)
            
            await uow.commit()

    async def process_failed_payout(self, withdrawal_id: uuid.UUID, provider_payout_id: str, reason: str = "Payout failed from provider.") -> None:
        from app.modules.credit.model import CreditWithdrawal
        async with self.uow as uow:
            stmt = select(CreditWithdrawal).where(CreditWithdrawal.id == withdrawal_id).with_for_update()
            result = await uow.session.execute(stmt)
            withdrawal = result.scalars().first()
            
            if not withdrawal or withdrawal.status in ("FAILED", "PROCESSED", "REVERSED"):
                return
                
            if withdrawal.reference_id and withdrawal.reference_id != provider_payout_id:
                raise ValueError("Provider payout ID mismatch")
                
            withdrawal.status = "FAILED"
            withdrawal.failure_reason = reason
            if not withdrawal.reference_id:
                withdrawal.reference_id = provider_payout_id
                
            await uow.commit()

    async def process_reversed_payout(self, withdrawal_id: uuid.UUID, provider_payout_id: str) -> None:
        from app.modules.credit.model import CreditWithdrawal, CreditLedgerEntry, CreditAccount
        async with self.uow as uow:
            stmt = select(CreditWithdrawal).where(CreditWithdrawal.id == withdrawal_id).with_for_update()
            result = await uow.session.execute(stmt)
            withdrawal = result.scalars().first()
            
            if not withdrawal or withdrawal.status == "REVERSED":
                return
                
            if withdrawal.reference_id and withdrawal.reference_id != provider_payout_id:
                raise ValueError("Provider payout ID mismatch")

            if withdrawal.status == "PROCESSED":
                # We need to reverse the financial math
                stmt_acc = select(CreditAccount).where(CreditAccount.id == withdrawal.credit_account_id).with_for_update()
                res_acc = await uow.session.execute(stmt_acc)
                account = res_acc.scalars().first()
                account.outstanding_exposure -= withdrawal.amount
                
                ledger_entry = CreditLedgerEntry(
                    credit_account_id=account.id,
                    amount=withdrawal.amount,
                    transaction_type="REVERSAL",
                    reference_id=str(withdrawal.id),
                    balance_after=account.outstanding_exposure
                )
                uow.session.add(ledger_entry)
                withdrawal.status = "REVERSED"
                await uow.commit()
            elif withdrawal.status == "PROCESSING":
                # Never actually finalized
                withdrawal.status = "REVERSED"
                await uow.commit()

    async def get_transactions(self, user_id: uuid.UUID) -> list['CreditLedgerEntry']:
        from app.modules.credit.model import CreditLedgerEntry
        async with self.uow as uow:
            account = await self.get_credit_account(user_id)
            if not account:
                return []
            stmt = select(CreditLedgerEntry).where(CreditLedgerEntry.credit_account_id == account.id).order_by(CreditLedgerEntry.created_at.desc())
            result = await uow.session.execute(stmt)
            return list(result.scalars().all())
            
    async def get_withdrawals(self, user_id: uuid.UUID) -> list['CreditWithdrawal']:
        from app.modules.credit.model import CreditWithdrawal
        async with self.uow as uow:
            account = await self.get_credit_account(user_id)
            if not account:
                return []
            stmt = select(CreditWithdrawal).where(CreditWithdrawal.credit_account_id == account.id).order_by(CreditWithdrawal.created_at.desc())
            result = await uow.session.execute(stmt)
            return list(result.scalars().all())

    async def get_withdrawal_options(self, user_id: uuid.UUID) -> dict:
        from app.modules.credit.model import WithdrawalAmountOption, CreditAccountTerm, CreditTerm, CreditWithdrawal
        from sqlalchemy import func
        async with self.uow as uow:
            account = await self.get_credit_account(user_id)
            if not account:
                return {"available_amounts": [], "allowed_terms": []}
                
            # Get pending withdrawals amount
            stmt_pending = select(func.coalesce(func.sum(CreditWithdrawal.amount), Decimal('0.00'))).where(
                CreditWithdrawal.credit_account_id == account.id,
                CreditWithdrawal.status.in_(["INITIATED", "PROCESSING"])
            )
            res_pending = await uow.session.execute(stmt_pending)
            pending_amount = res_pending.scalar_one()
            
            real_available = account.available_credit - pending_amount

            # Get amounts
            stmt_amounts = select(WithdrawalAmountOption).where(WithdrawalAmountOption.status == "ACTIVE").order_by(WithdrawalAmountOption.amount)
            res_amounts = await uow.session.execute(stmt_amounts)
            all_amounts = res_amounts.scalars().all()
            
            valid_amounts = [amt.amount for amt in all_amounts if amt.amount <= real_available]

            # Get assigned terms
            stmt_terms = select(CreditTerm).join(CreditAccountTerm).where(
                CreditAccountTerm.credit_account_id == account.id,
                CreditTerm.status == "ACTIVE"
            ).order_by(CreditTerm.tenure_months)
            res_terms = await uow.session.execute(stmt_terms)
            valid_terms = res_terms.scalars().all()

            return {
                "available_amounts": valid_amounts,
                "allowed_terms": valid_terms
            }

    async def preview_withdrawal(self, user_id: uuid.UUID, amount: Decimal, term_id: uuid.UUID) -> dict:
        from app.core.exceptions import ValidationException
        from app.modules.credit.model import CreditTerm, CreditAccountTerm
        from dateutil.relativedelta import relativedelta
        import datetime
        
        async with self.uow as uow:
            account = await self.get_credit_account(user_id)
            if not account:
                raise ValidationException("Active credit account not found.")

            stmt_term = select(CreditTerm).join(CreditAccountTerm).where(
                CreditAccountTerm.credit_account_id == account.id,
                CreditTerm.id == term_id,
                CreditTerm.status == "ACTIVE"
            )
            res_term = await uow.session.execute(stmt_term)
            term = res_term.scalars().first()
            
            if not term:
                raise ValidationException("Invalid or unassigned credit term.")

            interest_rate = term.interest_rate
            tenure_months = term.tenure_months
            
            interest_amount = (amount * interest_rate) / Decimal("100.0")
            total_repayment = amount + interest_amount
            due_date = datetime.datetime.now(datetime.timezone.utc) + relativedelta(months=tenure_months)

            return {
                "amount": amount,
                "term_id": term_id,
                "interest_rate": interest_rate,
                "tenure_months": tenure_months,
                "interest_amount": interest_amount.quantize(Decimal('0.01')),
                "total_repayment": total_repayment.quantize(Decimal('0.01')),
                "due_date": due_date
            }

    async def generate_agreement(self, user_id: uuid.UUID, amount: Decimal, term_id: uuid.UUID) -> dict:
        from app.core.exceptions import ValidationException
        from app.modules.documents.generator import DocumentGenerator
        from app.modules.users.model import UserProfile
        from sqlalchemy import select
        
        # Calculate exactly like preview
        preview = await self.preview_withdrawal(user_id, amount, term_id)
        
        async with self.uow as uow:
            account = await self.get_credit_account(user_id)
            stmt_prof = select(UserProfile).where(UserProfile.user_id == user_id)
            res_prof = await uow.session.execute(stmt_prof)
            prof = res_prof.scalars().first()
            borrower_name = f"{prof.first_name} {prof.last_name}"
            
        doc_meta = DocumentGenerator.generate_withdrawal_agreement(
            borrower_name=borrower_name,
            credit_account_id=str(account.id),
            amount=preview["amount"],
            interest_rate=preview["interest_rate"],
            tenure_months=preview["tenure_months"],
            interest_amount=preview["interest_amount"],
            total_repayment=preview["total_repayment"],
            due_date=preview["due_date"],
            bank_account_last4="XXXX" # Will be known exactly at final step, or we can omit from agreement for now, but generator expects it. Let's pass XXXX.
        )
        
        return {
            "document_id": uuid.UUID(doc_meta["document_id"]),
            "version": doc_meta["version"],
            "generated_at": doc_meta["generated_at"],
            "file_path": doc_meta["file_path"],
            **preview
        }

    def get_agreement_path(self, document_id: uuid.UUID) -> str:
        import os
        from app.modules.documents.generator import STORAGE_DIR
        file_path = os.path.join(STORAGE_DIR, f"agreement_{document_id}.pdf")
        if not os.path.exists(file_path):
            from app.core.exceptions import NotFoundException
            raise NotFoundException("Agreement document not found.")
        return file_path

    async def get_repayments(self, user_id: uuid.UUID) -> list['Repayment']:
        from app.modules.credit.model import Repayment
        async with self.uow as uow:
            stmt = select(Repayment).where(Repayment.user_id == user_id).order_by(Repayment.created_at.desc())
            result = await uow.session.execute(stmt)
            return list(result.scalars().all())

    async def get_repayment(self, repayment_id: uuid.UUID, user_id: uuid.UUID) -> Optional['Repayment']:
        from app.modules.credit.model import Repayment
        async with self.uow as uow:
            stmt = select(Repayment).where(Repayment.id == repayment_id, Repayment.user_id == user_id)
            result = await uow.session.execute(stmt)
            return result.scalars().first()

    async def create_repayment_order(self, repayment_id: uuid.UUID, user_id: uuid.UUID) -> dict:
        from app.core.exceptions import ValidationException
        import httpx
        import base64
        from app.core.config import settings

        key_id = settings.RAZORPAY_KEY_ID
        key_secret = settings.RAZORPAY_KEY_SECRET

        if not key_id or not key_secret:
            raise ValidationException("Razorpay credentials are not configured")

        repayment = await self.get_repayment(repayment_id, user_id)
        if not repayment:
            raise ValidationException("Repayment not found.")
        
        if repayment.status == "PAID":
            raise ValidationException("Repayment is already paid.")
            
        if repayment.remaining_amount <= 0:
            raise ValidationException("No remaining amount to pay.")

        auth_str = base64.b64encode(f"{key_id}:{key_secret}".encode()).decode()
        headers = {
            "Authorization": f"Basic {auth_str}",
            "Content-Type": "application/json"
        }

        async with httpx.AsyncClient(base_url="https://api.razorpay.com/v1") as client:
            order_payload = {
                "amount": int(repayment.remaining_amount * 100), # Amount in paise
                "currency": "INR",
                "receipt": str(repayment.id),
                "notes": {
                    "repayment_id": str(repayment.id)
                }
            }
            try:
                order_res = await client.post("/orders", json=order_payload, headers=headers)
                order_res.raise_for_status()
                order_data = order_res.json()

                return {
                    "order_id": order_data["id"],
                    "amount": repayment.remaining_amount,
                    "currency": "INR"
                }
            except Exception as e:
                raise ValidationException(f"Failed to create order: {str(e)}")

    async def verify_repayment(self, repayment_id: uuid.UUID, user_id: uuid.UUID):
        # Verification is mainly handled by webhooks, but this allows frontend to fetch the current status.
        repayment = await self.get_repayment(repayment_id, user_id)
        from app.core.exceptions import ValidationException
        if not repayment:
            raise ValidationException("Repayment not found.")
        return repayment

    async def allocate_repayment(self, repayment_id: uuid.UUID, amount: Decimal, reference_id: str) -> None:
        """
        Idempotently allocates a payment to a Repayment record.
        Pays off interest first, then principal.
        Updates CreditAccount available_credit and outstanding_exposure only for principal.
        """
        from app.modules.credit.model import Repayment, CreditAccount, CreditLedgerEntry
        from app.core.exceptions import ValidationException
        from sqlalchemy.exc import IntegrityError
        
        async with self.uow as uow:
            # Lock repayment
            stmt_rep = select(Repayment).where(Repayment.id == repayment_id).with_for_update()
            res_rep = await uow.session.execute(stmt_rep)
            repayment = res_rep.scalars().first()
            if not repayment:
                raise ValidationException("Repayment not found")
                
            # Lock account
            stmt_acc = select(CreditAccount).where(CreditAccount.id == repayment.credit_account_id).with_for_update()
            res_acc = await uow.session.execute(stmt_acc)
            account = res_acc.scalars().first()
            
            # Idempotency check AFTER locks
            stmt_check = select(CreditLedgerEntry).where(CreditLedgerEntry.reference_id == reference_id)
            res_check = await uow.session.execute(stmt_check)
            if res_check.scalars().first():
                return # Already processed this payment

            if repayment.status == "PAID":
                return # Can't allocate to an already fully paid repayment unless overpayment logic exists
                
            # Authoritative amount validation
            if amount > repayment.remaining_amount:
                raise ValidationException(f"Payment amount {amount} exceeds remaining repayment amount {repayment.remaining_amount}")
                
            # Allocation logic
            remaining_to_allocate = amount
            
            # 1. Pay interest
            interest_payment = min(remaining_to_allocate, repayment.remaining_interest)
            if interest_payment > 0:
                repayment.remaining_interest -= interest_payment
                repayment.interest_paid += interest_payment
                remaining_to_allocate -= interest_payment
                
            # 2. Pay principal
            principal_payment = min(remaining_to_allocate, repayment.remaining_principal)
            if principal_payment > 0:
                repayment.remaining_principal -= principal_payment
                repayment.principal_paid += principal_payment
                remaining_to_allocate -= principal_payment
                
                # Update account balances ONLY for principal
                account.outstanding_exposure -= principal_payment
                
            repayment.remaining_amount = repayment.remaining_principal + repayment.remaining_interest
            repayment.total_paid = repayment.principal_paid + repayment.interest_paid
            
            if repayment.remaining_amount <= Decimal("0.00"):
                repayment.status = "PAID"
            elif repayment.total_paid > Decimal("0.00"):
                repayment.status = "PARTIAL"
                
            # Create ledger entry
            ledger_entry = CreditLedgerEntry(
                credit_account_id=account.id,
                amount=amount, # Total amount paid
                transaction_type="REPAYMENT",
                reference_id=reference_id,
                balance_after=account.outstanding_exposure
            )
            uow.session.add(ledger_entry)
            
            try:
                await uow.commit()
            except IntegrityError:
                await uow.rollback()
                return # Concurrent transaction beat us and inserted the ledger entry


