import pytest
import uuid
from decimal import Decimal
import httpx
import asyncio
from datetime import datetime, timedelta
from sqlalchemy import select

from app.db.unit_of_work import UnitOfWork
from app.modules.credit.service import CreditService
from app.modules.credit.model import CreditAccount, CreditWithdrawal, Repayment, CreditLedgerEntry
from app.modules.webhooks.service import WebhookEventService
from app.modules.webhooks.model import WebhookEvent
from app.modules.credit.reconciliation import ReconciliationService

class MockResponse:
    def __init__(self, status_code, text=""):
        self.status_code = status_code
        self.text = text

class MockTimeoutProvider:
    async def initiate_payout(self, **kwargs):
        raise httpx.RequestError("Timeout")

class Mock5xxProvider:
    async def initiate_payout(self, **kwargs):
        raise httpx.HTTPStatusError("502 Bad Gateway", request=None, response=MockResponse(502))

class Mock4xxProvider:
    async def initiate_payout(self, **kwargs):
        raise httpx.HTTPStatusError("400 Bad Request", request=None, response=MockResponse(400, "Validation failed"))

class MockReconciliationProvider:
    def __init__(self, status="processed", count=1):
        self.status = status
        self.count = count

    async def get_payouts_by_reference(self, reference_id):
        if self.count == 0:
            return {"count": 0, "items": []}
        return {
            "count": self.count,
            "items": [{"id": f"pout_{reference_id[:6]}", "status": self.status}]
        }


@pytest.fixture
async def setup_account(test_session_maker):
    uow = UnitOfWork()
    async with uow:
        acc = CreditAccount(user_id=uuid.uuid4(), approved_limit=Decimal('1000.00'), outstanding_exposure=Decimal('0.00'), available_credit=Decimal('1000.00'), status='ACTIVE')
        uow.session.add(acc)
        await uow.commit()
        await uow.session.refresh(acc)
        return acc

@pytest.fixture
async def setup_withdrawal(test_session_maker, setup_account):
    uow = UnitOfWork()
    async with uow:
        w = CreditWithdrawal(
            credit_account_id=setup_account.id,
            amount=Decimal('100.00'),
            status="INITIATED",
            bank_account_id=uuid.uuid4(),
            created_at=datetime.utcnow() - timedelta(minutes=10) # Eligible for reconciliation
        )
        uow.session.add(w)
        await uow.commit()
        await uow.session.refresh(w)
        return w


@pytest.mark.asyncio
async def test_provider_timeout(setup_account, monkeypatch):
    """1. Provider timeout: INITIATED -> PENDING_RECONCILIATION"""
    uow = UnitOfWork()
    import app.modules.payments.payout_provider
    monkeypatch.setattr(app.modules.payments.payout_provider, "get_payout_provider", lambda: MockTimeoutProvider())
    
    service = CreditService(uow)
    w = await service.withdraw(
        user_id=setup_account.user_id,
        amount=Decimal('100.00'),
        bank_account_id=uuid.uuid4(),
        term_id=None,
        agreement_document_id=uuid.uuid4(),
        agreement_version=1,
        agreement_accepted=True
    )
    assert w.status == "PENDING_RECONCILIATION"


@pytest.mark.asyncio
async def test_provider_5xx(setup_account, monkeypatch):
    """2. Provider 5xx: INITIATED -> PENDING_RECONCILIATION"""
    uow = UnitOfWork()
    import app.modules.payments.payout_provider
    monkeypatch.setattr(app.modules.payments.payout_provider, "get_payout_provider", lambda: Mock5xxProvider())
    
    service = CreditService(uow)
    w = await service.withdraw(user_id=setup_account.user_id, amount=Decimal('100.00'), bank_account_id=uuid.uuid4(), term_id=None, agreement_document_id=uuid.uuid4(), agreement_version=1, agreement_accepted=True)
    assert w.status == "PENDING_RECONCILIATION"


@pytest.mark.asyncio
async def test_definitive_provider_rejection(setup_account, monkeypatch):
    """3. Definitive provider rejection: INITIATED -> FAILED"""
    uow = UnitOfWork()
    import app.modules.payments.payout_provider
    monkeypatch.setattr(app.modules.payments.payout_provider, "get_payout_provider", lambda: Mock4xxProvider())
    
    service = CreditService(uow)
    w = await service.withdraw(user_id=setup_account.user_id, amount=Decimal('100.00'), bank_account_id=uuid.uuid4(), term_id=None, agreement_document_id=uuid.uuid4(), agreement_version=1, agreement_accepted=True)
    assert w.status == "FAILED"


@pytest.mark.asyncio
async def test_late_payout_processed_webhook(setup_withdrawal):
    """4. Late payout.processed webhook: PENDING_RECONCILIATION -> PROCESSED"""
    setup_withdrawal.status = "PENDING_RECONCILIATION" # Simulate timeout
    uow = UnitOfWork()
    async with uow:
        uow.session.add(setup_withdrawal)
        await uow.commit()

    wh_service = WebhookEventService(uow)
    event = WebhookEvent(
        provider="razorpayx",
        event_type="payout.processed",
        payload={
            "payload": {
                "payout": {
                    "entity": {
                        "id": "pout_late123",
                        "reference_id": str(setup_withdrawal.id)
                    }
                }
            }
        },
        status="PENDING"
    )
    async with uow:
        uow.session.add(event)
        await uow.commit()

    await wh_service.process_event(event)

    async with uow:
        w = await uow.session.get(CreditWithdrawal, setup_withdrawal.id)
        assert w.status == "PROCESSED"
        assert w.reference_id == "pout_late123"


@pytest.mark.asyncio
async def test_late_payout_failed_webhook(setup_withdrawal):
    """5. Late payout.failed webhook: PENDING_RECONCILIATION -> FAILED"""
    setup_withdrawal.status = "PENDING_RECONCILIATION"
    uow = UnitOfWork()
    async with uow:
        uow.session.add(setup_withdrawal)
        await uow.commit()

    wh_service = WebhookEventService(uow)
    event = WebhookEvent(
        provider="razorpayx",
        event_type="payout.failed",
        payload={"payload": {"payout": {"entity": {"id": "pout_late123", "reference_id": str(setup_withdrawal.id)}}}},
        status="PENDING"
    )
    async with uow:
        uow.session.add(event)
        await uow.commit()

    await wh_service.process_event(event)

    async with uow:
        w = await uow.session.get(CreditWithdrawal, setup_withdrawal.id)
        assert w.status == "FAILED"


@pytest.mark.asyncio
async def test_reconciliation_finds_processing(setup_withdrawal, monkeypatch):
    """6. Reconciliation finds processing payout: INITIATED/PENDING -> PROCESSING, no ledger completion."""
    import app.modules.credit.reconciliation
    monkeypatch.setattr(app.modules.credit.reconciliation, "get_payout_provider", lambda: MockReconciliationProvider(status="processing"))
    
    uow = UnitOfWork()
    service = ReconciliationService(uow)
    res = await service.reconcile_withdrawals(min_age_minutes=5)
    assert res["reconciled_processing"] == 1
    
    async with uow:
        w = await uow.session.get(CreditWithdrawal, setup_withdrawal.id)
        assert w.status == "PROCESSING"
        # Verify no ledger entries
        entries = (await uow.session.execute(select(CreditLedgerEntry).where(CreditLedgerEntry.credit_account_id == w.credit_account_id))).scalars().all()
        assert len(entries) == 0


@pytest.mark.asyncio
async def test_reconciliation_finds_processed(setup_withdrawal, monkeypatch):
    """7. Reconciliation finds processed payout: INITIATED/PENDING -> PROCESSED, Exactly one ledger entry."""
    import app.modules.credit.reconciliation
    monkeypatch.setattr(app.modules.credit.reconciliation, "get_payout_provider", lambda: MockReconciliationProvider(status="processed"))
    
    uow = UnitOfWork()
    service = ReconciliationService(uow)
    res = await service.reconcile_withdrawals(min_age_minutes=5)
    assert res["reconciled_processed"] == 1
    
    async with uow:
        w = await uow.session.get(CreditWithdrawal, setup_withdrawal.id)
        assert w.status == "PROCESSED"
        entries = (await uow.session.execute(select(CreditLedgerEntry).where(CreditLedgerEntry.credit_account_id == w.credit_account_id))).scalars().all()
        assert len(entries) == 1


@pytest.mark.asyncio
async def test_reconciliation_finds_no_payout(setup_withdrawal, monkeypatch):
    """8. Reconciliation finds no payout: remains PENDING_RECONCILIATION. Must NOT become FAILED."""
    setup_withdrawal.status = "PENDING_RECONCILIATION"
    uow = UnitOfWork()
    async with uow:
        uow.session.add(setup_withdrawal)
        await uow.commit()

    import app.modules.credit.reconciliation
    monkeypatch.setattr(app.modules.credit.reconciliation, "get_payout_provider", lambda: MockReconciliationProvider(count=0))
    
    service = ReconciliationService(uow)
    res = await service.reconcile_withdrawals(min_age_minutes=5)
    assert res["remained_pending"] == 1
    
    async with uow:
        w = await uow.session.get(CreditWithdrawal, setup_withdrawal.id)
        assert w.status == "PENDING_RECONCILIATION"


@pytest.mark.asyncio
async def test_provider_lookup_unavailable(setup_withdrawal, monkeypatch):
    """9. Provider lookup unavailable: remains pending."""
    class FailingProvider:
        async def get_payouts_by_reference(self, ref):
            raise Exception("API Down")
    
    import app.modules.credit.reconciliation
    monkeypatch.setattr(app.modules.credit.reconciliation, "get_payout_provider", lambda: FailingProvider())
    
    uow = UnitOfWork()
    service = ReconciliationService(uow)
    res = await service.reconcile_withdrawals(min_age_minutes=5)
    assert res["errors"] == 1
    
    async with uow:
        w = await uow.session.get(CreditWithdrawal, setup_withdrawal.id)
        assert w.status == "INITIATED"


@pytest.mark.asyncio
async def test_duplicate_webhook(setup_withdrawal):
    """10. Duplicate webhook: no duplicate financial mutation."""
    setup_withdrawal.status = "PROCESSING"
    uow = UnitOfWork()
    async with uow:
        uow.session.add(setup_withdrawal)
        await uow.commit()

    credit_service = CreditService(uow)
    # First processed
    await credit_service.process_successful_payout(setup_withdrawal.id, "pout_123")
    
    # Second processed (duplicate webhook)
    await credit_service.process_successful_payout(setup_withdrawal.id, "pout_123")
    
    async with uow:
        entries = (await uow.session.execute(select(CreditLedgerEntry).where(CreditLedgerEntry.credit_account_id == setup_withdrawal.credit_account_id))).scalars().all()
        assert len(entries) == 1 # Only one entry


@pytest.mark.asyncio
async def test_webhook_and_reconciliation_concurrent(setup_withdrawal, monkeypatch):
    """11. Webhook + reconciliation concurrent: exactly one successful payout processing."""
    import app.modules.credit.reconciliation
    monkeypatch.setattr(app.modules.credit.reconciliation, "get_payout_provider", lambda: MockReconciliationProvider(status="processed"))
    
    uow = UnitOfWork()
    recon_service = ReconciliationService(uow)
    credit_service = CreditService(uow)

    # Run both at the exact same time
    await asyncio.gather(
        recon_service.reconcile_withdrawals(min_age_minutes=5),
        credit_service.process_successful_payout(setup_withdrawal.id, f"pout_{str(setup_withdrawal.id)[:6]}")
    )
    
    async with uow:
        entries = (await uow.session.execute(select(CreditLedgerEntry).where(CreditLedgerEntry.credit_account_id == setup_withdrawal.credit_account_id))).scalars().all()
        assert len(entries) == 1


@pytest.mark.asyncio
async def test_reconciliation_of_already_processed_withdrawal(setup_withdrawal, monkeypatch):
    """12. Reconciliation of an already PROCESSED withdrawal: idempotent."""
    setup_withdrawal.status = "PROCESSED"
    uow = UnitOfWork()
    async with uow:
        uow.session.add(setup_withdrawal)
        await uow.commit()

    import app.modules.credit.reconciliation
    monkeypatch.setattr(app.modules.credit.reconciliation, "get_payout_provider", lambda: MockReconciliationProvider(status="processed"))
    
    service = ReconciliationService(uow)
    res = await service.reconcile_withdrawals(min_age_minutes=5)
    # Should find 0 because it filters by INITIATED / PENDING_RECONCILIATION
    assert res["total_found"] == 0


@pytest.mark.asyncio
async def test_reversed_payout(setup_withdrawal):
    """13. Reversed payout: PROCESSED -> REVERSED with correct canonical reversal behavior."""
    setup_withdrawal.status = "PROCESSED"
    setup_withdrawal.reference_id = "pout_123"
    uow = UnitOfWork()
    async with uow:
        uow.session.add(setup_withdrawal)
        acc = await uow.session.get(CreditAccount, setup_withdrawal.credit_account_id)
        acc.outstanding_exposure = Decimal("100.00") # Setup exposure to reverse
        await uow.commit()

    credit_service = CreditService(uow)
    await credit_service.process_reversed_payout(setup_withdrawal.id, "pout_123")

    async with uow:
        w = await uow.session.get(CreditWithdrawal, setup_withdrawal.id)
        assert w.status == "REVERSED"
        acc = await uow.session.get(CreditAccount, setup_withdrawal.credit_account_id)
        assert acc.outstanding_exposure == Decimal("0.00")


@pytest.mark.asyncio
async def test_invalid_arbitrary_webhook_reference_id(setup_withdrawal):
    """14. Invalid/arbitrary webhook reference_id: cannot access another withdrawal."""
    wh_service = WebhookEventService(UnitOfWork())
    event = WebhookEvent(
        provider="razorpayx",
        event_type="payout.processed",
        payload={"payload": {"payout": {"entity": {"id": "pout_late123", "reference_id": str(uuid.uuid4())}}}}, # Fake UUID
        status="PENDING"
    )
    uow = UnitOfWork()
    async with uow:
        uow.session.add(event)
        await uow.commit()

    # The lookup by invalid ID will return None in the CreditService, so it silently idempots/ignores.
    await wh_service.process_event(event)
    
    async with uow:
        w = await uow.session.get(CreditWithdrawal, setup_withdrawal.id)
        assert w.status == "INITIATED" # Not touched


@pytest.mark.asyncio
async def test_provider_payout_reference_mismatch(setup_withdrawal):
    """15. Provider payout reference mismatch: reject/ignore safely without financial mutation."""
    setup_withdrawal.status = "PROCESSING"
    setup_withdrawal.reference_id = "pout_REAL"
    uow = UnitOfWork()
    async with uow:
        uow.session.add(setup_withdrawal)
        await uow.commit()

    credit_service = CreditService(uow)
    with pytest.raises(ValueError, match="mismatch"):
        await credit_service.process_successful_payout(setup_withdrawal.id, "pout_FAKE")
