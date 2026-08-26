import pytest
import uuid
import asyncio
from decimal import Decimal
from app.modules.wallet.service import WalletService
from app.modules.wallet.schemas import AddMoneyRequest, WithdrawRequest
from app.core.exceptions import ValidationException

@pytest.mark.asyncio
async def test_wallet_idempotency_and_concurrency(db_session, uow_factory):
    uow = uow_factory()
    service = WalletService(uow)
    user_id = uuid.uuid4()
    
    # 1. Initialize Wallet
    wallet = await service.get_wallet(user_id)
    assert wallet.balance == Decimal("0.00")
    
    # 2. Add Money (Idempotency check)
    req1 = AddMoneyRequest(amount=Decimal("1000.00"), payment_method="CREDIT_CARD", idempotency_key="tx_add_1")
    tx1 = await service.add_money(user_id, req1)
    
    # Try again with same key
    tx2 = await service.add_money(user_id, req1)
    assert tx1.id == tx2.id # Same transaction returned
    
    # For testing, we manually set to COMPLETED and update balance (normally done by webhook)
    async with uow:
        w = await uow.wallets.get_by_user_id_for_update(user_id)
        w.balance += Decimal("1000.00")
        w.version += 1
        await uow.commit()
    
    # 3. Withdraw (Concurrency check)
    async def withdraw_task():
        local_uow = uow_factory()
        local_service = WalletService(local_uow)
        req = WithdrawRequest(amount=Decimal("600.00"), bank_account_id="bank_1", idempotency_key=f"tx_withdraw_{uuid.uuid4()}")
        return await local_service.withdraw(user_id, req)
    
    # Run two withdrawals simultaneously
    # Since balance is 1000, and both want 600, one should fail with "Insufficient funds"
    results = await asyncio.gather(withdraw_task(), withdraw_task(), return_exceptions=True)
    
    success_count = 0
    fail_count = 0
    
    for res in results:
        if isinstance(res, Exception):
            assert isinstance(res, ValidationException)
            assert "Insufficient funds" in str(res)
            fail_count += 1
        else:
            success_count += 1
            
    assert success_count == 1
    assert fail_count == 1
    
    # Final balance check
    wallet = await service.get_wallet(user_id)
    assert wallet.balance == Decimal("400.00")
