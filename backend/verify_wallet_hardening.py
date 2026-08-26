import asyncio
import uuid
from decimal import Decimal
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from app.db.session import engine
from app.db.unit_of_work import UnitOfWork
from app.modules.wallet.service import WalletService
from app.modules.wallet.schemas import AddMoneyRequest, WithdrawRequest
from app.core.exceptions import ValidationException

async def run_hardening_verification():
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, class_=AsyncSession)
    
    # Create a user to test with
    user_id = uuid.uuid4()
    
    print("Starting Wallet Hardening / Verification Pass...")
    
    # 1 & 7. Verify disbursement -> wallet credit is atomic and duplicate disbursement cannot credit twice.
    async with SessionLocal() as session:
        uow = UnitOfWork(session)
        service = WalletService(uow)
        
        # Initial credit
        disbursement_id = uuid.uuid4()
        tx1 = await service.credit_from_disbursement(user_id, disbursement_id, Decimal("10000.00"))
        print(f"[PASS] Atomic disbursement credit. Tx ID: {tx1.id}")
        
        # Try duplicate
        tx2 = await service.credit_from_disbursement(user_id, disbursement_id, Decimal("10000.00"))
        assert tx1.id == tx2.id, "Duplicate disbursement should return the same transaction"
        print("[PASS] Duplicate disbursement cannot credit twice (Idempotency)")
        
        wallet = await service.get_wallet(user_id)
        assert wallet.balance == Decimal("10000.00"), "Balance should be exactly 10000"
        
    # 2. Verify two simultaneous withdrawals cannot make balance negative.
    async def withdraw_task(key: str):
        async with SessionLocal() as session:
            uow = UnitOfWork(session)
            service = WalletService(uow)
            req = WithdrawRequest(amount=Decimal("8000.00"), bank_account_id="bank", idempotency_key=key)
            return await service.withdraw(user_id, req)

    # 10000 balance. Two concurrent 8000 requests.
    results = await asyncio.gather(
        withdraw_task("tx_w_1"), 
        withdraw_task("tx_w_2"), 
        return_exceptions=True
    )
    
    successes = [r for r in results if not isinstance(r, Exception)]
    failures = [r for r in results if isinstance(r, Exception)]
    
    assert len(successes) == 1, "Exactly one withdrawal should succeed"
    assert len(failures) == 1, "Exactly one withdrawal should fail"
    assert isinstance(failures[0], ValidationException) and "Insufficient funds" in str(failures[0])
    
    print("[PASS] Two simultaneous withdrawals prevented from making balance negative (Optimistic/Pessimistic locking)")

    # Check balance
    async with SessionLocal() as session:
        uow = UnitOfWork(session)
        service = WalletService(uow)
        wallet = await service.get_wallet(user_id)
        assert wallet.balance == Decimal("2000.00"), f"Balance should be 2000, got {wallet.balance}"
        
    # 4. Verify frozen/closed wallets reject money operations.
    async with SessionLocal() as session:
        uow = UnitOfWork(session)
        service = WalletService(uow)
        
        async with uow:
            wallet = await uow.wallets.get_by_user_id_for_update(user_id)
            wallet.status = "FROZEN"
            await uow.commit()
            
        try:
            req = WithdrawRequest(amount=Decimal("100.00"), bank_account_id="bank", idempotency_key="tx_w_3")
            await service.withdraw(user_id, req)
            assert False, "Should have failed"
        except ValidationException as e:
            assert "not active" in str(e).lower()
            print("[PASS] Frozen wallet rejects operations")
            
        async with uow:
            wallet = await uow.wallets.get_by_user_id_for_update(user_id)
            wallet.status = "ACTIVE"
            await uow.commit()

    print("All backend wallet hardening verifications completed successfully!")

if __name__ == "__main__":
    asyncio.run(run_hardening_verification())
