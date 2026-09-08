import structlog
import uuid
import time
from datetime import datetime
from typing import Optional

from sqlalchemy.exc import IntegrityError

from app.db.unit_of_work import UnitOfWork
from app.modules.webhooks.model import WebhookEvent
from app.core.exceptions import ValidationException
from app.core.metrics import HEVIKA_WEBHOOKS_TOTAL, HEVIKA_WEBHOOK_DURATION
from app.core.alerts import AlertManager

logger = structlog.get_logger(__name__)


class WebhookEventService:
    """
    Responsible for idempotent ingestion of inbound webhook events.

    Idempotency guarantee
    ---------------------
    The DB UNIQUE constraint on (provider, event_id) is the ultimate authority,
    not the pre-query SELECT.  The pre-query is only an optimisation: it avoids
    the INSERT round-trip on the common non-concurrent path.

    On a concurrent race, two sessions may both pass the pre-query "not found"
    check.  One INSERT succeeds; the other gets an IntegrityError
    (UniqueViolationError).  We catch that, rollback, and re-fetch the winner
    — returning the existing row unchanged.

    Transaction boundary
    --------------------
    Business processing (process_event) runs inside the same UnitOfWork as the
    status update.  That means WebhookEvent.status = PROCESSED and the business
    effect commit atomically, preventing:
        - PROCESSED status + rolled-back business action
        - Completed business action + PENDING / stale status
    """

    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def ingest(
        self,
        provider: str,
        event_id: str,
        event_type: str,
        payload: dict,
    ) -> WebhookEvent:
        """
        Record a new webhook event (idempotent).

        Strategy: try INSERT, catch UniqueViolation (DB constraint), fetch existing.
        The DB constraint — not the application SELECT — is the authoritative gate
        for concurrent races.
        """
        # Optimisation: fast-path SELECT for the common non-concurrent case
        async with self.uow:
            existing = await self.uow.webhook_events.get_by_provider_event_id(provider, event_id)
            if existing:
                return existing

            event = WebhookEvent(
                provider=provider,
                event_id=event_id,
                event_type=event_type,
                status="PENDING",
                payload=payload,
            )
            self.uow.session.add(event)
            try:
                # flush surfaces UniqueViolation before the outer commit
                await self.uow.session.flush()
                await self.uow.commit()
                return event
            except IntegrityError:
                # A concurrent INSERT won the race — our INSERT violates the
                # unique constraint.  Rollback our transaction and return the
                # existing row that the winner inserted.
                await self.uow.session.rollback()

        # Re-open a fresh UoW to fetch the winning row
        async with UnitOfWork() as fresh_uow:
            winner = await fresh_uow.webhook_events.get_by_provider_event_id(provider, event_id)
            return winner

    async def mark_failed(self, event_id_pk: uuid.UUID, error_message: str) -> WebhookEvent:
        """Record a processing failure and increment retry count."""
        async with UnitOfWork() as uow:
            event = await uow.webhook_events.get(event_id_pk)
            if not event:
                raise ValidationException("Webhook event not found")
            event.status = "FAILED"
            event.error_message = error_message
            event.retry_count = (event.retry_count or 0) + 1
            await uow.commit()
            
            AlertManager.trigger(
                level="CRITICAL",
                title="Webhook Processing Failure",
                message=f"Failed to process {event.provider} webhook {event.event_type}",
                context={"event_id": str(event.id), "error": error_message}
            )
            return event

    async def process_event(self, event: WebhookEvent) -> WebhookEvent:
        """
        Dispatch the event to the appropriate handler.

        The handler and the PROCESSED status update share a single UoW so they
        commit atomically — either both succeed or neither does.

        Row-level locking (SELECT FOR UPDATE SKIP LOCKED)
        -------------------------------------------------
        Inside the processing transaction we acquire a row-level lock via
        get_for_update().  If another worker already holds the lock (i.e., is
        actively processing the same event), SKIP LOCKED returns None
        immediately.  We return the original event object — the other worker
        will complete processing.  This prevents two concurrent workers from
        both reading status=PENDING and executing the handler twice.
        """
        if event.status != "PENDING":
            return event

        start_time = time.perf_counter()
        
        # Fresh UoW so handler + status-update commit together
        processing_uow = UnitOfWork()
        try:
            async with processing_uow:
                # Acquire row-level lock. Returns None if another worker holds it
                # (SKIP LOCKED fired) — gracefully yield to that worker.
                ev = await processing_uow.webhook_events.get_for_update(event.id)
                if ev is None:
                    # Another worker is actively processing this event.
                    return event
                if ev.status != "PENDING":
                    # Already processed or failed by another worker.
                    return ev

                if ev.event_type == "DISBURSEMENT_COMPLETED":
                    await self._handle_disbursement_completed(ev, processing_uow)
                elif ev.event_type == "PAYMENT_COMPLETED":
                    await self._handle_payment_completed(ev, processing_uow)
                elif ev.event_type == "payout.processed":
                    await self._handle_payout_processed(ev, processing_uow)
                elif ev.event_type == "payout.failed":
                    await self._handle_payout_failed(ev, processing_uow)
                elif ev.event_type == "payout.reversed":
                    await self._handle_payout_reversed(ev, processing_uow)
                elif ev.event_type == "payment.captured":
                    await self._handle_credit_payment_captured(ev, processing_uow)
                elif ev.event_type == "payment.failed":
                    pass # Log or update if necessary
                elif ev.event_type == "fund_account.validation.completed":
                    await self._handle_bank_validation_completed(ev, processing_uow)
                elif ev.event_type == "fund_account.validation.failed":
                    await self._handle_bank_validation_failed(ev, processing_uow)

                ev.status = "PROCESSED"
                ev.processed_at = datetime.utcnow()
                await processing_uow.commit()
                
                HEVIKA_WEBHOOKS_TOTAL.labels(provider=ev.provider, event_type=ev.event_type, status="PROCESSED").inc()
                HEVIKA_WEBHOOK_DURATION.labels(provider=ev.provider, event_type=ev.event_type).observe(time.perf_counter() - start_time)
                
                return ev
        except Exception as exc:
            HEVIKA_WEBHOOKS_TOTAL.labels(provider=event.provider, event_type=event.event_type, status="FAILED").inc()
            HEVIKA_WEBHOOK_DURATION.labels(provider=event.provider, event_type=event.event_type).observe(time.perf_counter() - start_time)
            logger.error("Webhook processing error", event_id=str(event.id), error=str(exc))
            return await self.mark_failed(event.id, str(exc))

    async def _handle_disbursement_completed(
        self, event: WebhookEvent, uow: UnitOfWork
    ) -> None:
        """
        Idempotent handler for DISBURSEMENT_COMPLETED events.
        """
        offer_id_str = event.payload.get("offer_id")
        if not offer_id_str:
            raise ValueError("Missing offer_id in DISBURSEMENT_COMPLETED payload")

        offer_id = uuid.UUID(offer_id_str)

        from app.modules.disbursements.service import DisbursementService
        disb_service = DisbursementService(uow)
        await disb_service.process_disbursement(offer_id)

    async def _handle_payment_completed(
        self, event: WebhookEvent, uow: UnitOfWork
    ) -> None:
        account_id_str = event.payload.get("account_id")
        amount = event.payload.get("amount")
        transaction_ref = event.payload.get("transaction_reference", event.event_id)
        
        if not account_id_str or not amount:
            raise ValueError("Missing account_id or amount in PAYMENT_COMPLETED payload")

        account_id = uuid.UUID(account_id_str)

        from app.modules.loan_servicing.repayment_service import RepaymentService
        from decimal import Decimal
        
        repayment_service = RepaymentService(uow)
        await repayment_service.process_payment(
            account_id=account_id, 
            amount=Decimal(str(amount)), 
            transaction_ref=transaction_ref
        )

    async def _handle_payout_processed(self, event: WebhookEvent, uow: UnitOfWork) -> None:
        payout_entity = event.payload.get("payload", {}).get("payout", {}).get("entity", {})
        provider_payout_id = payout_entity.get("id")
        withdrawal_id_str = payout_entity.get("reference_id")
        
        if not provider_payout_id or not withdrawal_id_str:
            raise ValueError("Missing provider_payout_id or withdrawal reference_id in webhook")
            
        withdrawal_id = uuid.UUID(withdrawal_id_str)
        
        from app.modules.credit.service import CreditService
        credit_service = CreditService(uow)
        await credit_service.process_successful_payout(withdrawal_id, provider_payout_id)

    async def _handle_payout_failed(self, event: WebhookEvent, uow: UnitOfWork) -> None:
        payout_entity = event.payload.get("payload", {}).get("payout", {}).get("entity", {})
        provider_payout_id = payout_entity.get("id")
        withdrawal_id_str = payout_entity.get("reference_id")
        
        if not provider_payout_id or not withdrawal_id_str:
            raise ValueError("Missing provider_payout_id or withdrawal reference_id in webhook")
            
        withdrawal_id = uuid.UUID(withdrawal_id_str)
            
        from app.modules.credit.service import CreditService
        credit_service = CreditService(uow)
        await credit_service.process_failed_payout(withdrawal_id, provider_payout_id)

    async def _handle_payout_reversed(self, event: WebhookEvent, uow: UnitOfWork) -> None:
        payout_entity = event.payload.get("payload", {}).get("payout", {}).get("entity", {})
        provider_payout_id = payout_entity.get("id")
        withdrawal_id_str = payout_entity.get("reference_id")
        
        if not provider_payout_id or not withdrawal_id_str:
            raise ValueError("Missing provider_payout_id or withdrawal reference_id in webhook")
            
        withdrawal_id = uuid.UUID(withdrawal_id_str)
            
        from app.modules.credit.service import CreditService
        credit_service = CreditService(uow)
        await credit_service.process_reversed_payout(withdrawal_id, provider_payout_id)

    async def _handle_credit_payment_captured(self, event: WebhookEvent, uow: UnitOfWork) -> None:
        payload = event.payload.get("payload", {}).get("payment", {}).get("entity", {})
        payment_id = payload.get("id")
        amount_paise = payload.get("amount")
        currency = payload.get("currency")
        notes = payload.get("notes", {})
        repayment_id_str = notes.get("repayment_id")
        
        if not repayment_id_str or not amount_paise:
            return # Might not be a credit repayment payment

        if currency != "INR":
            raise ValueError(f"Invalid currency: {currency}")
            
        from decimal import Decimal
        amount = Decimal(amount_paise) / Decimal(100)
        
        from app.modules.credit.service import CreditService
        credit_service = CreditService(uow)
        
        # Preliminary check only (authoritative check is in allocate_repayment)
        from app.modules.credit.model import Repayment
        from sqlalchemy import select
        stmt = select(Repayment).where(Repayment.id == uuid.UUID(repayment_id_str))
        result = await uow.session.execute(stmt)
        repayment = result.scalars().first()
        if repayment:
            # We don't want to throw an error if remaining_amount is temporarily different
            # due to a concurrent transaction, but we can catch obvious overpayments early.
            if amount > repayment.remaining_amount:
                # We'll just let allocate_repayment handle it authoritatively inside the lock
                pass
        
        await credit_service.allocate_repayment(
            repayment_id=uuid.UUID(repayment_id_str),
            amount=amount,
            reference_id=payment_id
        )
