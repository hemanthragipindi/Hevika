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
        async with self.uow:
            offer = await self.uow.loan_offers.get(offer_id)
            if not offer:
                raise NotFoundException("Offer not found")
            
            if offer.status != "ACCEPTED":
                raise ValidationException("Only ACCEPTED offers can be disbursed")

            existing = await self.uow.disbursements.get_by_offer_id(offer_id)
            if existing:
                raise ValidationException("Disbursement already initiated for this offer")

            # Mock payment provider processing
            # ...
            # Assume successful transfer
            
            txn_ref = f"txn_disb_{uuid.uuid4().hex[:12]}"
            
            disbursement = Disbursement(
                offer_id=offer.id,
                amount=offer.loan_amount,
                status="COMPLETED",
                expected_date=datetime.utcnow().date(),
                actual_date=datetime.utcnow().date(),
                transaction_reference=txn_ref
            )
            self.uow.session.add(disbursement)
            await self.uow.session.flush() # get disbursement.id
            
            # Atomic activation of loan account
            servicing = LoanServicingService(self.uow)
            loan_account = await servicing.activate_loan(offer)

            # Atomic credit to wallet
            app = await self.uow.loan_applications.get(offer.application_id)
            from app.modules.wallet.service import WalletService
            wallet_service = WalletService(self.uow)
            await wallet_service.credit_from_disbursement(app.user_id, disbursement.id, disbursement.amount)


            audit = AuditService(self.uow.session)
            await audit.log(
                action="DISBURSEMENT_COMPLETED",
                entity_type="Disbursement",
                entity_id=disbursement.id,
                new_values={"offer_id": str(offer.id), "amount": str(disbursement.amount), "transaction_reference": txn_ref},
            )
            await audit.log(
                action="LOAN_ACCOUNT_ACTIVATED",
                entity_type="LoanAccount",
                entity_id=loan_account.id,
                new_values={"status": "ACTIVE", "account_number": loan_account.account_number, "principal_amount": str(loan_account.principal_amount)},
            )
            
            # Notification outbox
            from app.modules.notifications.service import NotificationService
            NotificationService.create_notification(
                db=self.uow.session,
                user_id=app.user_id,
                type="DISBURSEMENT_COMPLETED",
                title="Loan Disbursed",
                message=f"Your loan of ₹{disbursement.amount} has been disbursed to your wallet.",
                entity_type="disbursement",
                entity_id=disbursement.id,
                metadata_data={"amount": str(disbursement.amount), "account_id": str(loan_account.id)},
                deduplication_key=f"disb_{disbursement.id}"
            )

            await self.uow.commit()
            return disbursement
