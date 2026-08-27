import uuid
from typing import List
from datetime import datetime, timedelta

from app.db.unit_of_work import UnitOfWork
from app.core.exceptions import NotFoundException, ValidationException
from app.modules.lender_matching.schemas import LenderResponseRequest
from app.modules.lender_matching.model import LenderMatch, LoanOffer, LoanOfferStatusHistory
from app.modules.audit.service import AuditService
from sqlalchemy import select

class LoanOfferService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def _add_offer_status_history(self, offer_id: uuid.UUID, new_status: str, changer_id: uuid.UUID, previous_status: str = None, reason: str = None, metadata: dict = None):
        history = LoanOfferStatusHistory(
            loan_offer_id=offer_id,
            previous_status=previous_status,
            new_status=new_status,
            changed_by=changer_id,
            reason=reason,
            history_metadata=metadata
        )
        self.uow.session.add(history)

    def _calculate_emi(self, principal, rate, tenure) -> float:
        # P * R * (1+R)^N / ((1+R)^N - 1)
        if rate == 0:
            return float(principal) / float(tenure)
        r = float(rate) / (12 * 100) # monthly interest rate
        p = float(principal)
        n = float(tenure)
        emi = p * r * (pow(1 + r, n)) / (pow(1 + r, n) - 1)
        return emi

    async def respond_to_match(self, match_id: uuid.UUID, lender_id: uuid.UUID, current_user_id: uuid.UUID, data: LenderResponseRequest) -> LenderMatch:
        async with self.uow:
            match = await self.uow.lender_matches.get(match_id)
            if not match or match.lender_id != lender_id:
                raise NotFoundException("Lender match not found or does not belong to you")
            
            if match.status != "MATCHED":
                raise ValidationException("Match has already been responded to")

            if data.decision == "REJECT":
                match.status = "REJECTED"
                match.rejection_reason = data.rejection_reason
                match.response_at = datetime.utcnow()
                
                # Update match status history
                from app.modules.lender_matching.model import LenderMatchStatusHistory
                hist = LenderMatchStatusHistory(
                    lender_match_id=match.id,
                    previous_status="MATCHED",
                    new_status="REJECTED",
                    changed_by=current_user_id,
                    reason=data.rejection_reason
                )
                self.uow.session.add(hist)
                audit = AuditService(self.uow.session)
                await audit.log(
                    action="LENDER_MATCH_REJECTED",
                    entity_type="LenderMatch",
                    entity_id=match.id,
                    actor_id=current_user_id,
                    actor_role="LENDER_ADMIN",
                    old_values={"status": "MATCHED"},
                    new_values={"status": "REJECTED", "rejection_reason": data.rejection_reason},
                )
                await self.uow.commit()
                return match

            if data.decision == "ACCEPT":
                # Validate the necessary fields are present
                if not all([data.loan_amount, data.tenure, data.interest_rate, data.interest_rate_type]):
                    raise ValidationException("Offer details (amount, tenure, rate) are required for ACCEPT")

                # Validate against lender product constraints
                lender_product = await self.uow.lender_products.get(match.lender_product_id)
                if not lender_product:
                    raise NotFoundException("Lender product not found")

                if (lender_product.interest_rate_min is not None and data.interest_rate < lender_product.interest_rate_min) or \
                   (lender_product.interest_rate_max is not None and data.interest_rate > lender_product.interest_rate_max):
                    raise ValidationException(f"Interest rate must be between {lender_product.interest_rate_min} and {lender_product.interest_rate_max}")

                # The DB constraints and service validation as requested
                # offer.application_id == match.application_id
                # offer.lender_id == match.lender_id
                # offer.lender_match_id == match.id
                
                match.status = "ACCEPTED"
                match.response_at = datetime.utcnow()

                # Calculate EMI
                emi_val = self._calculate_emi(data.loan_amount, data.interest_rate, data.tenure)

                offer = LoanOffer(
                    application_id=match.application_id,
                    lender_match_id=match.id,
                    lender_id=match.lender_id,
                    loan_amount=data.loan_amount,
                    tenure=data.tenure,
                    interest_rate=data.interest_rate,
                    interest_rate_type=data.interest_rate_type,
                    processing_fee=data.processing_fee,
                    other_charges=data.other_charges,
                    emi=emi_val,
                    status="PENDING",
                    valid_until=datetime.utcnow() + timedelta(days=7) # arbitrary expiry
                )
                self.uow.session.add(offer)
                
                # Match history
                from app.modules.lender_matching.model import LenderMatchStatusHistory
                mhist = LenderMatchStatusHistory(
                    lender_match_id=match.id,
                    previous_status="MATCHED",
                    new_status="ACCEPTED",
                    changed_by=current_user_id
                )
                self.uow.session.add(mhist)

                # Flush to get offer.id
                await self.uow.session.flush()

                # Offer history
                await self._add_offer_status_history(offer.id, "PENDING", current_user_id)

                audit = AuditService(self.uow.session)
                await audit.log(
                    action="LENDER_MATCH_ACCEPTED",
                    entity_type="LenderMatch",
                    entity_id=match.id,
                    actor_id=current_user_id,
                    actor_role="LENDER_ADMIN",
                    old_values={"status": "MATCHED"},
                    new_values={"status": "ACCEPTED"},
                )
                await audit.log(
                    action="LOAN_OFFER_CREATED",
                    entity_type="LoanOffer",
                    entity_id=offer.id,
                    actor_id=current_user_id,
                    actor_role="LENDER_ADMIN",
                    new_values={"status": "PENDING", "loan_amount": str(offer.loan_amount)},
                )
                
                # Fetch app for user_id to notify
                app = await self.uow.loan_applications.get(match.application_id)
                if app:
                    from app.modules.notifications.service import NotificationService
                    NotificationService.create_notification(
                        db=self.uow.session,
                        user_id=app.user_id,
                        type="OFFER_RECEIVED",
                        title="New Loan Offer",
                        message=f"You have received a new loan offer of ₹{offer.loan_amount} from the lender.",
                        entity_type="loan_offer",
                        entity_id=offer.id,
                        metadata_data={"amount": str(offer.loan_amount), "match_id": str(match.id)},
                        deduplication_key=f"offer_{offer.id}"
                    )
                
                await self.uow.commit()
                return match

            raise ValidationException("Invalid decision type")

    async def accept_offer(self, offer_id: uuid.UUID, user_id: uuid.UUID) -> LoanOffer:
        async with self.uow:
            offer = await self.uow.loan_offers.get(offer_id)
            if not offer:
                raise NotFoundException("Loan offer not found")

            # Validate ownership
            app = await self.uow.loan_applications.get(offer.application_id)
            if app.user_id != user_id:
                raise NotFoundException("Loan offer not found or does not belong to you")

            if offer.status != "PENDING":
                raise ValidationException("Can only accept PENDING offers")

            if offer.valid_until and offer.valid_until < datetime.utcnow().astimezone(offer.valid_until.tzinfo):
                offer.status = "EXPIRED"
                await self._add_offer_status_history(offer.id, "EXPIRED", user_id, previous_status="PENDING")
                await self.uow.commit()
                raise ValidationException("Offer has expired")

            offer.status = "ACCEPTED"
            await self._add_offer_status_history(offer.id, "ACCEPTED", user_id, previous_status="PENDING")
            await self.uow.commit()
            return offer

    async def get_application_offers(self, application_id: uuid.UUID, user_id: uuid.UUID) -> List[LoanOffer]:
        async with self.uow:
            app = await self.uow.loan_applications.get(application_id)
            if not app or app.user_id != user_id:
                raise NotFoundException("Loan application not found")
            return await self.uow.loan_offers.get_by_application_id(application_id)
