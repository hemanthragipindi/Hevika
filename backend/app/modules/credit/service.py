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
        from app.modules.credit.model import CreditWithdrawal, CreditTerm, CreditAccountTerm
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

            from app.modules.admin.model import PlatformPaymentSettings
            stmt_settings = select(PlatformPaymentSettings).limit(1)
            res_settings = await uow.session.execute(stmt_settings)
            settings = res_settings.scalars().first()
            
            platform_commission_rate = settings.platform_commission_rate if settings and settings.platform_commission_rate is not None else Decimal("2.00")
            platform_commission = (amount * (platform_commission_rate / Decimal("100.0"))).quantize(Decimal('0.01'))
            disbursement_amount = amount - platform_commission

            withdrawal = CreditWithdrawal(
                credit_account_id=account.id,
                amount=amount,
                platform_commission=platform_commission,
                disbursement_amount=disbursement_amount,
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
                UserBankAccount.user_id == user_id,
                UserBankAccount.verification_status == "VERIFIED"
            )
            res_bank = await uow.session.execute(stmt_bank)
            bank = res_bank.scalars().first()
            if not bank:
                raise ValidationException("Verified bank account not found.")

            stmt_prof = select(UserProfile).where(UserProfile.user_id == user_id)
            res_prof = await uow.session.execute(stmt_prof)
            prof = res_prof.scalars().first()

            from app.core.security import decrypt_bank_account
            decrypted_account_number = decrypt_bank_account(bank.account_number_encrypted)

            # Store info we need for the provider call outside the transaction
            provider_kwargs = {
                "amount": amount,
                "bank_account_id": str(bank_account_id),
                "reference_id": str(withdrawal.id),
                "user_name": bank.account_holder_name or f"{prof.first_name} {prof.last_name}",
                "account_number": decrypted_account_number,
                "ifsc": bank.ifsc_code,
                "razorpay_fund_account_id": bank.razorpay_fund_account_id
            }

            withdrawal_id = withdrawal.id
            await uow.commit()
            
        return withdrawal

    async def approve_manual_withdrawal(self, withdrawal_id: uuid.UUID, reference_id: str, screenshot_key: str, admin_id: uuid.UUID) -> None:
        """Approves a manual withdrawal and marks it PROCESSED."""
        from app.modules.credit.model import CreditWithdrawal
        async with self.uow as uow:
            stmt = select(CreditWithdrawal).where(CreditWithdrawal.id == withdrawal_id).with_for_update()
            result = await uow.session.execute(stmt)
            withdrawal = result.scalars().first()

            if not withdrawal:
                raise ValueError("Withdrawal not found")
            if withdrawal.status != "INITIATED":
                raise ValueError(f"Withdrawal is in {withdrawal.status} status, cannot approve manually.")

            withdrawal.reference_id = reference_id
            withdrawal.payment_screenshot_key = screenshot_key
            await uow.commit()

        await self.process_successful_payout(withdrawal_id, reference_id)

    async def reject_manual_withdrawal(self, withdrawal_id: uuid.UUID, reason: str, admin_id: uuid.UUID) -> None:
        """Rejects a manual withdrawal and marks it FAILED."""
        from app.modules.credit.model import CreditWithdrawal
        async with self.uow as uow:
            stmt = select(CreditWithdrawal).where(CreditWithdrawal.id == withdrawal_id).with_for_update()
            result = await uow.session.execute(stmt)
            withdrawal = result.scalars().first()

            if not withdrawal:
                raise ValueError("Withdrawal not found")
            if withdrawal.status != "INITIATED":
                raise ValueError(f"Withdrawal is in {withdrawal.status} status, cannot reject manually.")

            await uow.commit()

        await self.process_failed_payout(withdrawal_id, "MANUAL_REJECT", reason)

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
                
                from app.modules.notifications.service import NotificationService
                NotificationService.create_notification(
                    db=uow.session,
                    user_id=account.user_id,
                    type="WITHDRAWAL_SUCCESS",
                    title="Withdrawal Successful",
                    message=f"Your withdrawal of ₹{withdrawal.amount} was successful.",
                    entity_type="WITHDRAWAL",
                    entity_id=withdrawal.id
                )
            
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
                
            stmt_acc = select(CreditAccount).where(CreditAccount.id == withdrawal.credit_account_id)
            res_acc = await uow.session.execute(stmt_acc)
            account = res_acc.scalars().first()
            if account:
                from app.modules.notifications.service import NotificationService
                NotificationService.create_notification(
                    db=uow.session,
                    user_id=account.user_id,
                    type="WITHDRAWAL_FAILED",
                    title="Withdrawal Failed",
                    message=f"Your withdrawal of ₹{withdrawal.amount} failed. Reason: {reason}",
                    entity_type="WITHDRAWAL",
                    entity_id=withdrawal.id
                )
                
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

    async def get_withdrawal(self, withdrawal_id: uuid.UUID, user_id: uuid.UUID) -> Optional['CreditWithdrawal']:
        from app.modules.credit.model import CreditWithdrawal
        async with self.uow as uow:
            account = await self.get_credit_account(user_id)
            if not account:
                return None
            stmt = select(CreditWithdrawal).where(
                CreditWithdrawal.id == withdrawal_id,
                CreditWithdrawal.credit_account_id == account.id
            )
            result = await uow.session.execute(stmt)
            return result.scalar_one_or_none()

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
        from app.modules.admin.model import PlatformPaymentSettings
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

            stmt_settings = select(PlatformPaymentSettings).limit(1)
            res_settings = await uow.session.execute(stmt_settings)
            settings = res_settings.scalars().first()
            
            platform_commission_rate = settings.platform_commission_rate if settings and settings.platform_commission_rate is not None else Decimal("2.00")

            interest_rate = term.interest_rate
            tenure_months = term.tenure_months
            
            platform_commission = (amount * (platform_commission_rate / Decimal("100.0"))).quantize(Decimal('0.01'))
            disbursement_amount = amount - platform_commission
            interest_amount = (amount * interest_rate) / Decimal("100.0")
            total_repayment = amount + interest_amount
            due_date = datetime.datetime.now(datetime.timezone.utc) + relativedelta(months=tenure_months)

            return {
                "amount": amount,
                "platform_commission": platform_commission,
                "disbursement_amount": disbursement_amount,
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
            borrower_name = f"{prof.first_name} {prof.last_name}" if prof else "Hevika User"
            
        doc_meta = DocumentGenerator.generate_withdrawal_agreement(
            borrower_name=borrower_name,
            credit_account_id=str(account.id),
            amount=preview["amount"],
            platform_commission=preview["platform_commission"],
            disbursement_amount=preview["disbursement_amount"],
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
            "file_path": doc_meta["storage_key"],
            **preview
        }

    def get_agreement_url(self, document_id: uuid.UUID) -> str:
        from app.core.s3 import s3_service
        try:
            # We assume the document exists if they pass authorization in the router.
            # s3_service.generate_presigned_get_url does not check if object exists,
            # but generating the URL is safe. If it doesn't exist, S3 will return 404 when accessed.
            storage_key = f"agreements/{document_id}.pdf"
            url = s3_service.generate_presigned_get_url(storage_key=storage_key, expires_in=3600)
            return url
        except Exception as e:
            from app.core.exceptions import ValidationException
            raise ValidationException(f"Failed to generate agreement URL: {str(e)}")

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

    async def initiate_manual_repayment(self, repayment_id: uuid.UUID, user_id: uuid.UUID, reference_id: str, screenshot_key: str) -> Any:
        from app.core.exceptions import ValidationException
        repayment = await self.get_repayment(repayment_id, user_id)
        if not repayment:
            raise ValidationException("Repayment not found.")
        if repayment.status == "PAID":
            raise ValidationException("Repayment is already paid.")
        if repayment.remaining_amount <= 0:
            raise ValidationException("No remaining amount to pay.")
            
        async with self.uow as uow:
            uow.session.add(repayment)
            repayment.status = "PROCESSING"
            repayment.payment_reference_id = reference_id
            repayment.payment_screenshot_key = screenshot_key
            await uow.commit()
            await uow.session.refresh(repayment)
            return repayment

    async def approve_manual_repayment(self, repayment_id: uuid.UUID, admin_id: uuid.UUID) -> Any:
        from app.core.exceptions import ValidationException
        from app.modules.admin.service import create_audit_record
        
        async with self.uow as uow:
            from app.modules.credit.model import Repayment
            stmt = select(Repayment).where(Repayment.id == repayment_id)
            res = await uow.session.execute(stmt)
            repayment = res.scalars().first()
            
            if not repayment:
                raise ValidationException("Repayment not found.")
            if repayment.status != "PROCESSING":
                raise ValidationException(f"Cannot approve repayment in status {repayment.status}")
                
            amount_to_pay = repayment.remaining_amount
            reference = repayment.payment_reference_id or f"manual-apprv-{repayment_id}"
            
        # Call existing allocate_repayment to handle ledger entries and balances safely
        await self.allocate_repayment(repayment_id, amount_to_pay, reference)
        
        async with self.uow as uow:
            from app.modules.credit.model import CreditAccount
            from app.modules.auth.model import User
            from sqlalchemy.orm import joinedload
            stmt = select(Repayment).options(
                joinedload(Repayment.account).joinedload(CreditAccount.user).joinedload(User.profile)
            ).where(Repayment.id == repayment_id)
            res = await uow.session.execute(stmt)
            repayment = res.scalars().first()
            
            uow.session.add(create_audit_record(
                admin_id=admin_id,
                action="APPROVE_REPAYMENT",
                resource_type="Repayment",
                resource_id=str(repayment_id),
                metadata={"amount": str(amount_to_pay), "reference": reference}
            ))
            
            from app.modules.notifications.service import NotificationService
            NotificationService.create_notification(
                db=uow.session,
                user_id=repayment.user_id,
                type="REPAYMENT_APPROVED",
                title="Repayment Approved",
                message=f"Your repayment of ₹{amount_to_pay} has been approved and allocated.",
                entity_type="REPAYMENT",
                entity_id=repayment_id
            )
            
            await uow.commit()
            await uow.session.refresh(repayment)
            return repayment

    async def reject_manual_repayment(self, repayment_id: uuid.UUID, admin_id: uuid.UUID, reason: str) -> Any:
        from app.core.exceptions import ValidationException
        from app.modules.admin.service import create_audit_record
        
        async with self.uow as uow:
            from app.modules.credit.model import Repayment, CreditAccount
            from app.modules.auth.model import User
            from sqlalchemy.orm import joinedload
            stmt = select(Repayment).options(
                joinedload(Repayment.account).joinedload(CreditAccount.user).joinedload(User.profile)
            ).where(Repayment.id == repayment_id)
            res = await uow.session.execute(stmt)
            repayment = res.scalars().first()
            
            if not repayment:
                raise ValidationException("Repayment not found.")
            if repayment.status != "PROCESSING":
                raise ValidationException(f"Cannot reject repayment in status {repayment.status}")
                
            repayment.status = "PENDING"
            
            uow.session.add(create_audit_record(
                admin_id=admin_id,
                action="REJECT_REPAYMENT",
                resource_type="Repayment",
                resource_id=str(repayment_id),
                reason=reason
            ))
            
            from app.modules.notifications.service import NotificationService
            NotificationService.create_notification(
                db=uow.session,
                user_id=repayment.user_id,
                type="REPAYMENT_REJECTED",
                title="Repayment Rejected",
                message=f"Your repayment was rejected. Reason: {reason}",
                entity_type="REPAYMENT",
                entity_id=repayment_id
            )
            
            await uow.commit()
            await uow.session.refresh(repayment)
            return repayment

    async def get_processing_repayments(self) -> List[Any]:
        from app.modules.credit.model import Repayment, CreditAccount
        from app.modules.auth.model import User
        from sqlalchemy.orm import joinedload
        async with self.uow as uow:
            stmt = select(Repayment).options(
                joinedload(Repayment.account).joinedload(CreditAccount.user).joinedload(User.profile)
            ).where(Repayment.status == "PROCESSING").order_by(Repayment.created_at.asc())
            res = await uow.session.execute(stmt)
            return list(res.scalars().all())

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

from datetime import datetime, timedelta, timezone
from app.core.config import settings
from app.modules.credit.model import CreditReport
from app.modules.users.model import UserConsent
from app.modules.kyc.model import KycRecord
from app.modules.credit.provider import get_credit_provider, CreditBureauResult

class CreditBureauService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def record_consent(self, user_id: uuid.UUID, consent_text: str, consent_version: str, ip_address: str = None) -> UserConsent:
        async with self.uow as uow:
            consent = UserConsent(
                user_id=user_id,
                consent_type="CREDIT_BUREAU",
                consent_text=consent_text,
                consent_version=consent_version,
                ip_address=ip_address
            )
            uow.session.add(consent)
            await uow.commit()
            await uow.session.refresh(consent)
            return consent

    async def get_or_fetch_credit_report(self, user_id: uuid.UUID) -> CreditBureauResult:
        provider = get_credit_provider()
        provider_code = provider.provider_code
        
        async with self.uow as uow:
            # 1. Check for valid consent
            stmt = select(UserConsent).where(
                UserConsent.user_id == user_id,
                UserConsent.consent_type == "CREDIT_BUREAU",
                UserConsent.revoked_at.is_(None)
            ).order_by(UserConsent.created_at.desc())
            
            result = await uow.session.execute(stmt)
            latest_consent = result.scalars().first()
            
            if not latest_consent:
                return CreditBureauResult(
                    result_code="NO_CONSENT",
                    raw_data={"error": "User consent not found"}
                )
                
            # 2. Check cache (user + provider + expiry)
            now = datetime.now(timezone.utc)
            stmt = select(CreditReport).where(
                CreditReport.user_id == user_id,
                CreditReport.provider == provider_code,
                CreditReport.expires_at > now
            ).order_by(CreditReport.created_at.desc())
            
            result = await uow.session.execute(stmt)
            cached_report = result.scalars().first()
            
            if cached_report:
                return CreditBureauResult(
                    result_code="SUCCESS",
                    bureau_score=cached_report.bureau_score,
                    raw_data=cached_report.raw_response or {}
                )
                
            # 3. Fetch PAN and Mobile
            stmt = select(KycRecord).where(
                KycRecord.user_id == user_id,
                KycRecord.kyc_type == "PAN",
                KycRecord.status.in_(["VERIFIED", "MOCK_VERIFIED"])
            )
            result = await uow.session.execute(stmt)
            kyc_record = result.scalars().first()
            
            pan = None
            if kyc_record and kyc_record.extracted_data:
                pan = kyc_record.extracted_data.get("document_number")
                
            if not pan:
                return CreditBureauResult(
                    result_code="PAN_MISSING",
                    raw_data={"error": "Valid PAN not found for user"}
                )
                
            from app.modules.auth.model import User
            stmt = select(User).where(User.id == user_id)
            result = await uow.session.execute(stmt)
            user = result.scalars().first()
            mobile = user.phone if user else "UNKNOWN"
            
            # 4. Fetch from provider
            bureau_result = await provider.fetch_credit_profile(
                user_id=user_id,
                pan=pan,
                mobile=mobile,
                consent_version=latest_consent.consent_version
            )
            
            # 5. Persist if successful
            if bureau_result.result_code == "SUCCESS":
                ttl_days = settings.CREDIT_REPORT_CACHE_TTL_DAYS
                report = CreditReport(
                    user_id=user_id,
                    provider=provider_code,
                    bureau_score=bureau_result.bureau_score,
                    raw_response=bureau_result.raw_data,
                    expires_at=now + timedelta(days=ttl_days)
                )
                uow.session.add(report)
                await uow.commit()
                
            return bureau_result
