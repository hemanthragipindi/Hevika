import uuid
from decimal import Decimal
from datetime import datetime

from app.db.unit_of_work import UnitOfWork
from app.core.exceptions import NotFoundException, ValidationException
from app.modules.disbursements.model import Disbursement
from app.modules.loan_servicing.service import LoanServicingService
from app.modules.audit.service import AuditService

class DisbursementService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def get_disbursement_by_offer(self, offer_id: uuid.UUID, user_id: uuid.UUID) -> Disbursement:
        async with self.uow:
            offer = await self.uow.loan_offers.get(offer_id)
            if not offer:
                raise NotFoundException("Offer not found")
            
            # Verify ownership
            app = await self.uow.loan_applications.get(offer.application_id)
            if not app or app.user_id != user_id:
                raise NotFoundException("Offer not found or access denied")
                
            disbursement = await self.uow.disbursements.get_by_offer_id(offer_id)
            if not disbursement:
                raise NotFoundException("Disbursement not found")
                
            return disbursement

    async def process_disbursement(self, offer_id: uuid.UUID) -> Disbursement:
        from app.modules.users.model import UserProfile, UserBankAccount
        from app.modules.credit.model import CreditAccount
        from sqlalchemy import select

        async with self.uow:
            offer = await self.uow.loan_offers.get(offer_id)
            if not offer:
                raise NotFoundException("Offer not found")
            
            if offer.status != "ACCEPTED":
                raise ValidationException("Only ACCEPTED offers can be disbursed")

            existing = await self.uow.disbursements.get_by_offer_id(offer_id)
            if existing:
                raise ValidationException("Disbursement already initiated for this offer")

            app = await self.uow.loan_applications.get(offer.application_id)

            # 1. Verify KYC
            stmt_profile = select(UserProfile).where(UserProfile.user_id == app.user_id)
            profile = await self.uow.session.scalar(stmt_profile)
            if not profile or profile.kyc_status != "APPROVED":
                raise ValidationException("KYC must be APPROVED before disbursement")

            # 2. Verify Credit Account
            stmt_credit = select(CreditAccount).where(CreditAccount.user_id == app.user_id, CreditAccount.status == "ACTIVE")
            credit_acc = await self.uow.session.scalar(stmt_credit)
            if not credit_acc:
                raise ValidationException("Credit account not found or not active")
            
            if offer.loan_amount > credit_acc.available_credit:
                raise ValidationException("Disbursement exceeds available credit")

            # 3. Verify Primary Bank Account
            stmt_bank = select(UserBankAccount).where(
                UserBankAccount.user_id == app.user_id,
                UserBankAccount.is_primary == True,
                UserBankAccount.verification_status == "VERIFIED"
            )
            bank_account = await self.uow.session.scalar(stmt_bank)
            if not bank_account:
                raise ValidationException("A verified primary bank account is required for disbursement")

            txn_ref = f"txn_disb_{uuid.uuid4().hex[:12]}"
            
            # 4. Initiate Payout
            from app.modules.payments.payout_provider import get_payout_provider
            provider = get_payout_provider()
            from app.core.security import decrypt_bank_account
            try:
                decrypted_acc = decrypt_bank_account(bank_account.account_number_encrypted)
            except Exception:
                decrypted_acc = bank_account.account_number_encrypted
                
            payout_result = await provider.initiate_payout(
                amount=offer.loan_amount,
                bank_account_id=str(bank_account.id),
                reference_id=txn_ref,
                user_name=bank_account.account_holder_name or "Unknown User",
                account_number=decrypted_acc,
                ifsc=bank_account.ifsc_code,
                razorpay_fund_account_id=bank_account.razorpay_fund_account_id
            )
            
            disbursement = Disbursement(
                offer_id=offer.id,
                amount=offer.loan_amount,
                status=payout_result["status"], # PROCESSING
                expected_date=datetime.utcnow().date(),
                transaction_reference=txn_ref
            )
            self.uow.session.add(disbursement)
            await self.uow.session.flush() # get disbursement.id
            
            audit = AuditService(self.uow.session)
            await audit.log(
                action="DISBURSEMENT_INITIATED",
                entity_type="Disbursement",
                entity_id=disbursement.id,
                new_values={"offer_id": str(offer.id), "amount": str(disbursement.amount), "transaction_reference": txn_ref, "bank_account_id": str(bank_account.id)},
            )
            
            await self.uow.commit()
            return disbursement

    async def handle_payout_webhook(self, transaction_reference: str, status: str) -> None:
        """Handle async completion from the payout provider (e.g. RazorpayX webhook)."""
        from app.modules.credit.model import CreditAccount, CreditLedgerEntry
        from sqlalchemy import select

        async with self.uow:
            disbursement = await self.uow.disbursements.get_by_transaction_reference(transaction_reference)
            if not disbursement:
                raise NotFoundException("Disbursement not found")

            if disbursement.status != "PROCESSING":
                return # Already handled

            if status == "PROCESSED":
                disbursement.status = "COMPLETED"
                disbursement.actual_date = datetime.utcnow().date()
                
                offer = await self.uow.loan_offers.get(disbursement.offer_id)
                app = await self.uow.loan_applications.get(offer.application_id)

                # Atomic update of outstanding credit exposure
                stmt = select(CreditAccount).where(CreditAccount.user_id == app.user_id, CreditAccount.status == "ACTIVE").with_for_update()
                credit_acc = await self.uow.session.scalar(stmt)
                
                credit_acc.outstanding_exposure += disbursement.amount
                
                # Add to ledger
                ledger_entry = CreditLedgerEntry(
                    credit_account_id=credit_acc.id,
                    amount=disbursement.amount,
                    transaction_type="DISBURSEMENT",
                    reference_id=str(disbursement.id),
                    balance_after=credit_acc.outstanding_exposure
                )
                self.uow.session.add(ledger_entry)

                # Atomic activation of loan account
                servicing = LoanServicingService(self.uow)
                loan_account = await servicing.activate_loan(offer)

                audit = AuditService(self.uow.session)
                await audit.log(
                    action="DISBURSEMENT_COMPLETED",
                    entity_type="Disbursement",
                    entity_id=disbursement.id,
                    new_values={"status": "COMPLETED"},
                )
                await audit.log(
                    action="LOAN_ACCOUNT_ACTIVATED",
                    entity_type="LoanAccount",
                    entity_id=loan_account.id,
                    new_values={"status": "ACTIVE", "account_number": loan_account.account_number},
                )
                
                # Notification outbox
                from app.modules.notifications.service import NotificationService
                NotificationService.create_notification(
                    db=self.uow.session,
                    user_id=app.user_id,
                    type="DISBURSEMENT_COMPLETED",
                    title="Loan Disbursed",
                    message=f"Your loan of ₹{disbursement.amount} has been disbursed to your bank account.",
                    entity_type="disbursement",
                    entity_id=disbursement.id,
                    metadata_data={"amount": str(disbursement.amount), "account_id": str(loan_account.id)},
                    deduplication_key=f"disb_comp_{disbursement.id}"
                )
            
            elif status in ["FAILED", "REVERSED"]:
                disbursement.status = status
                audit = AuditService(self.uow.session)
                await audit.log(
                    action=f"DISBURSEMENT_{status}",
                    entity_type="Disbursement",
                    entity_id=disbursement.id,
                    new_values={"status": status},
                )

            await self.uow.commit()
