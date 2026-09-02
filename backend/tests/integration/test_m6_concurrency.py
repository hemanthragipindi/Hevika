import pytest
import asyncio
import uuid
from decimal import Decimal
from sqlalchemy import select

from app.db.unit_of_work import UnitOfWork
from app.modules.credit.service import CreditService
from app.modules.loan_servicing.repayment_service import RepaymentService
from app.modules.credit.model import CreditAccount, CreditLedgerEntry
from app.modules.users.model import User

pytestmark = pytest.mark.asyncio

@pytest.fixture
def create_test_credit_account():
    async def _create(limit: Decimal = Decimal("1000.00"), initial_exposure: Decimal = Decimal("0.00")):
        async with UnitOfWork() as uow:
            # 1. Create a dummy user
            user = User(
                email=f"test_conc_{uuid.uuid4()}@example.com",
                password_hash="test",
                first_name="Conc",
                last_name="Test",
                user_type="BORROWER"
            )
            uow.session.add(user)
            await uow.session.flush()
            
            # 2. Create the CreditAccount
            account = CreditAccount(
                user_id=user.id,
                approved_limit=limit,
                outstanding_exposure=initial_exposure,
                status="ACTIVE",
                approved_by=user.id # using dummy user as approver for test
            )
            uow.session.add(account)
            await uow.session.flush()
            
            # 3. Add initial ledger entry if exposure > 0 to maintain integrity
            if initial_exposure > 0:
                ledger = CreditLedgerEntry(
                    credit_account_id=account.id,
                    transaction_type="PRINCIPAL_WITHDRAWAL",
                    amount=initial_exposure,
                    reference_id=f"init_exp_{uuid.uuid4().hex[:10]}"
                )
                uow.session.add(ledger)
            
            await uow.commit()
            return account
    return _create

async def test_concurrent_withdrawals_same_account(create_test_credit_account):
    """
    CRITICAL ADDITION: Two simultaneous withdrawals against the same available credit limit.
    Ensures that exposure never breaches the limit.
    """
    # Create an account with a 1000 limit and 0 exposure (1000 available).
    account = await create_test_credit_account(limit=Decimal("1000.00"))
    account_id = account.id

    # We want to withdraw 600 twice concurrently.
    # Total would be 1200, which exceeds 1000.
    # Only ONE should succeed, the other should fail with InsufficientCreditException.
    
    async def withdraw_worker():
        # Each worker gets its own isolated UnitOfWork (Session/Transaction)
        async with UnitOfWork() as uow:
            credit_service = CreditService(uow)
            try:
                withdrawal = await credit_service.request_withdrawal(
                    account_id=account_id,
                    amount=Decimal("600.00"),
                    bank_account_id=uuid.uuid4(), # mock bank account
                    purpose="Concurrent test"
                )
                return True, withdrawal
            except Exception as e:
                return False, str(e)

    # Execute both concurrently
    results = await asyncio.gather(withdraw_worker(), withdraw_worker())

    successes = [r for r in results if r[0] is True]
    failures = [r for r in results if r[0] is False]

    assert len(successes) == 1, f"Exactly one withdrawal should succeed. Results: {results}"
    assert len(failures) == 1, "Exactly one withdrawal should fail."
    assert "Insufficient" in failures[0][1] or "concurrent" in failures[0][1].lower(), "Failure should be due to insufficient funds/concurrency"

    # Verify mathematical invariants
    async with UnitOfWork() as uow:
        acc_check = await uow.credit_accounts.get(account_id)
        assert acc_check.outstanding_exposure == Decimal("600.00")
        assert acc_check.available_credit == Decimal("400.00")
        assert acc_check.outstanding_exposure <= acc_check.approved_limit
        assert acc_check.available_credit >= Decimal("0.00")

async def test_concurrent_withdrawal_and_repayment(create_test_credit_account):
    """
    Verify Withdrawal vs Repayment race against the same CreditAccount.
    Resulting account state must be mathematically correct and equal to sum of ledger.
    """
    # Account has 1000 limit, 500 exposure (500 available)
    account = await create_test_credit_account(limit=Decimal("1000.00"), initial_exposure=Decimal("500.00"))
    account_id = account.id

    # Concurrent operations:
    # 1. Withdraw 300 (which is PROCESSED immediately for testing invariant, bypassing webhook)
    # 2. Repay 200
    
    async def fast_track_withdrawal():
        async with UnitOfWork() as uow:
            # We bypass the provider completely by using raw ledger entry creation 
            # to simulate a completed withdrawal mutation
            # (or we could use the service methods if they don't block on network)
            credit_service = CreditService(uow)
            try:
                # Instead of normal withdrawal (which goes to INITIATED), we'll do the actual 
                # ledger posting directly to simulate the exact moment of financial mutation.
                # Actually, process_successful_payout does the ledger mutation.
                # We need a dummy withdrawal first.
                w = await credit_service.request_withdrawal(account_id, Decimal("300.00"), uuid.uuid4(), "Test")
            except Exception as e:
                return False, str(e)
            
        # Separate transaction for the processing
        async with UnitOfWork() as uow2:
            credit_service2 = CreditService(uow2)
            try:
                await credit_service2.process_successful_payout(w.id, provider_payout_id=f"pout_{uuid.uuid4().hex}")
                return True, "Withdrawal processed"
            except Exception as e:
                return False, str(e)

    async def repayment_worker():
        async with UnitOfWork() as uow:
            repayment_service = RepaymentService(uow)
            try:
                await repayment_service.process_payment(
                    account_id=account_id,
                    amount=Decimal("200.00"),
                    transaction_ref=f"pay_{uuid.uuid4().hex}"
                )
                return True, "Repayment processed"
            except Exception as e:
                return False, str(e)

    # Run them concurrently
    results = await asyncio.gather(fast_track_withdrawal(), repayment_worker())
    
    for success, msg in results:
        assert success is True, f"Operation failed: {msg}"

    # Verify mathematically
    async with UnitOfWork() as uow:
        # Re-fetch account
        acc = await uow.credit_accounts.get(account_id)
        
        # Original exposure was 500.
        # Withdrawal added 300.
        # Repayment subtracted 200.
        # Final exposure should be 500 + 300 - 200 = 600.
        # Available should be 1000 - 600 = 400.
        assert acc.outstanding_exposure == Decimal("600.00")
        assert acc.available_credit == Decimal("400.00")
        
        # Verify invariants
        assert acc.available_credit >= Decimal("0.00")
        assert acc.outstanding_exposure >= Decimal("0.00")
        assert acc.outstanding_exposure <= acc.approved_limit
        
        # Verify CreditAccount state == sum of ledger entries
        stmt = select(CreditLedgerEntry).where(CreditLedgerEntry.credit_account_id == account_id)
        result = await uow.session.execute(stmt)
        entries = result.scalars().all()
        
        total_ledger_exposure = Decimal("0.00")
        for entry in entries:
            # PRINCIPAL_WITHDRAWAL adds to exposure
            if entry.transaction_type == "PRINCIPAL_WITHDRAWAL":
                total_ledger_exposure += entry.amount
            # REPAYMENT subtracts from exposure
            elif entry.transaction_type == "REPAYMENT":
                total_ledger_exposure -= entry.amount
                
        # Must account for the initial exposure setup in our test fixture too, 
        # so let's assert that the delta matches.
        assert acc.outstanding_exposure == total_ledger_exposure, f"Ledger mismatch: account {acc.outstanding_exposure} != ledger sum {total_ledger_exposure}"
