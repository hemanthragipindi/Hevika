import structlog
import uuid
from datetime import datetime, timedelta
from sqlalchemy import select
import httpx

from app.db.unit_of_work import UnitOfWork
from app.modules.credit.model import CreditWithdrawal
from app.modules.payments.payout_provider import get_payout_provider
from app.modules.credit.service import CreditService
from app.core.metrics import (
    HEVIKA_RECONCILIATION_RUNS,
    HEVIKA_RECONCILIATION_SCANNED,
    HEVIKA_RECONCILIATION_RESOLVED,
    HEVIKA_RECONCILIATION_PENDING,
    HEVIKA_RECONCILIATION_ERRORS,
    HEVIKA_RECONCILIATION_AGED
)
from app.core.alerts import AlertManager

logger = structlog.get_logger(__name__)

class ReconciliationService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def reconcile_withdrawals(self, min_age_minutes: int = 5, batch_size: int = 100) -> dict:
        """
        Finds unresolved withdrawals and attempts to reconcile them with the provider.
        Processes up to `batch_size` records to avoid massive memory footprint or timeouts.
        Returns a summary of actions taken.
        """
        threshold_time = datetime.utcnow() - timedelta(minutes=min_age_minutes)
        HEVIKA_RECONCILIATION_RUNS.inc()
        
        async with self.uow as uow:
            # We want to find withdrawals that are INITIATED or PENDING_RECONCILIATION
            # and older than the threshold time. We limit to batch_size.
            stmt = select(CreditWithdrawal).where(
                CreditWithdrawal.status.in_(["INITIATED", "PENDING_RECONCILIATION"]),
                CreditWithdrawal.created_at <= threshold_time
            ).order_by(CreditWithdrawal.created_at.asc()).limit(batch_size)
            result = await uow.session.execute(stmt)
            withdrawals = result.scalars().all()
            
            withdrawal_ids = [w.id for w in withdrawals]
            
            # Check for aged withdrawals (> 24 hours)
            aged_threshold = datetime.utcnow() - timedelta(hours=24)
            aged_withdrawals = [w for w in withdrawals if w.created_at <= aged_threshold]
            if aged_withdrawals:
                HEVIKA_RECONCILIATION_AGED.inc(len(aged_withdrawals))
                for aw in aged_withdrawals:
                    AlertManager.trigger(
                        level="CRITICAL",
                        title="Withdrawal Pending > 24h",
                        message=f"Withdrawal {aw.id} has been stuck in {aw.status} state for over 24 hours.",
                        context={"withdrawal_id": str(aw.id), "status": aw.status}
                    )
            
            HEVIKA_RECONCILIATION_SCANNED.inc(len(withdrawal_ids))

        results = {
            "total_found": len(withdrawal_ids),
            "reconciled_processed": 0,
            "reconciled_processing": 0,
            "reconciled_failed": 0,
            "remained_pending": 0,
            "errors": 0
        }

        provider = get_payout_provider()

        for w_id in withdrawal_ids:
            try:
                action = await self._reconcile_single(w_id, provider)
                results[action] = results.get(action, 0) + 1
                if action.startswith("reconciled"):
                    HEVIKA_RECONCILIATION_RESOLVED.inc()
                elif action == "remained_pending":
                    HEVIKA_RECONCILIATION_PENDING.inc()
            except Exception as e:
                logger.error("Reconciliation error", withdrawal_id=str(w_id), error=str(e))
                results["errors"] += 1
                HEVIKA_RECONCILIATION_ERRORS.inc()
                AlertManager.trigger(
                    level="CRITICAL",
                    title="Reconciliation Execution Failure",
                    message=f"Reconciliation crashed for withdrawal {w_id}",
                    context={"withdrawal_id": str(w_id), "error": str(e)}
                )

        return results

    async def _reconcile_single(self, withdrawal_id: uuid.UUID, provider) -> str:
        # We need a fresh uow for the actual mutation so we don't lock everything.
        try:
            # Note: RazorpayX expects reference_id to be exactly what we sent
            payouts_data = await provider.get_payouts_by_reference(str(withdrawal_id))
            items = payouts_data.get("items", [])
            count = payouts_data.get("count", 0)
        except Exception as e:
            logger.warning("Provider lookup failed", withdrawal_id=str(withdrawal_id), error=str(e))
            HEVIKA_RECONCILIATION_ERRORS.inc()
            return "remained_pending"

        if count == 0 or not items:
            # No payout found. We do NOT mark it FAILED. It remains pending.
            return "remained_pending"

        # There should only be one matching payout, but we take the first.
        payout = items[0]
        provider_payout_id = payout.get("id")
        provider_status = payout.get("status", "").lower()

        credit_service = CreditService(UnitOfWork())

        if provider_status == "processed":
            await credit_service.process_successful_payout(withdrawal_id, provider_payout_id)
            return "reconciled_processed"
            
        elif provider_status == "processing":
            # Just update the status to PROCESSING and set reference_id
            async with UnitOfWork() as uow:
                stmt = select(CreditWithdrawal).where(CreditWithdrawal.id == withdrawal_id).with_for_update()
                res = await uow.session.execute(stmt)
                w = res.scalars().first()
                if w and w.status in ("INITIATED", "PENDING_RECONCILIATION"):
                    w.status = "PROCESSING"
                    w.reference_id = provider_payout_id
                    await uow.commit()
            return "reconciled_processing"
            
        elif provider_status in ("failed", "rejected", "cancelled"):
            await credit_service.process_failed_payout(withdrawal_id, provider_payout_id, reason=f"Provider reconciliation found status {provider_status}")
            return "reconciled_failed"
            
        elif provider_status == "reversed":
            await credit_service.process_reversed_payout(withdrawal_id, provider_payout_id)
            return "reconciled_reversed"

        return "remained_pending"
