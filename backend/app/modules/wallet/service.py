import uuid
from decimal import Decimal
from datetime import datetime
from typing import List, Optional

from app.db.unit_of_work import UnitOfWork
from app.core.exceptions import NotFoundException, ValidationException
from app.modules.wallet.model import Wallet, WalletTransaction

class WalletService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def get_wallet(self, user_id: uuid.UUID) -> Wallet:
        from sqlalchemy.exc import IntegrityError
        async with self.uow:
            wallet = await self.uow.wallets.get_by_user_id(user_id)
            if not wallet:
                try:
                    wallet = Wallet(user_id=user_id)
                    self.uow.session.add(wallet)
                    await self.uow.commit()
                except IntegrityError:
                    await self.uow.session.rollback()
                    wallet = await self.uow.wallets.get_by_user_id(user_id)
            return wallet

    async def get_transactions(self, user_id: uuid.UUID) -> List[WalletTransaction]:
        async with self.uow:
            wallet = await self.get_wallet(user_id)
            return await self.uow.wallet_transactions.get_by_wallet_id(wallet.id)

    async def credit_from_disbursement(self, user_id: uuid.UUID, disbursement_id: uuid.UUID, amount: Decimal) -> WalletTransaction:
        return await self._credit(user_id, amount, f"DISBURSEMENT:{disbursement_id}", "DISBURSEMENT", reference=str(disbursement_id))

    async def credit_from_payment(self, user_id: uuid.UUID, payment_id: uuid.UUID, amount: Decimal) -> WalletTransaction:
        return await self._credit(user_id, amount, f"ADD_MONEY:{payment_id}", "ADD_MONEY", reference=str(payment_id))

    async def _credit(self, user_id: uuid.UUID, amount: Decimal, idempotency_key: str, tx_type: str, reference: Optional[str] = None) -> WalletTransaction:
        async with self.uow:
            wallet = await self.uow.wallets.get_by_user_id_for_update(user_id)
            if not wallet:
                wallet = Wallet(user_id=user_id)
                self.uow.session.add(wallet)
                await self.uow.session.flush()

            if wallet.status != "ACTIVE":
                raise ValidationException("Wallet is not active")

            existing = await self.uow.wallet_transactions.get_by_idempotency_key(wallet.id, idempotency_key)
            if existing:
                return existing

            tx = WalletTransaction(
                wallet_id=wallet.id,
                type=tx_type,
                entry_type="CREDIT",
                amount=amount,
                currency="INR",
                status="COMPLETED",
                reference=reference,
                idempotency_key=idempotency_key,
                completed_at=datetime.utcnow()
            )
            self.uow.session.add(tx)
            
            wallet.balance += amount
            wallet.available_balance += amount
            wallet.version += 1
            
            await self.uow.commit()
            return tx

    async def reserve_funds(self, user_id: uuid.UUID, amount: Decimal, idempotency_key: str) -> None:
        async with self.uow:
            wallet = await self.uow.wallets.get_by_user_id_for_update(user_id)
            if not wallet:
                raise NotFoundException("Wallet not found")

            if wallet.status != "ACTIVE":
                raise ValidationException("Wallet is not active")

            # Check idempotency for reservation is tricky because it doesn't create a ledger entry, 
            # but we can rely on the payment intent enforcing uniqueness at a higher level, 
            # or we could create a WalletReservation model. For simplicity, we just check funds.
            if wallet.available_balance < amount:
                raise ValidationException("Insufficient available funds")

            wallet.available_balance -= amount
            wallet.held_balance += amount
            wallet.version += 1
            await self.uow.commit()

    async def debit_from_reservation(self, user_id: uuid.UUID, amount: Decimal, idempotency_key: str, tx_type: str, reference: Optional[str] = None) -> WalletTransaction:
        async with self.uow:
            wallet = await self.uow.wallets.get_by_user_id_for_update(user_id)
            if not wallet:
                raise NotFoundException("Wallet not found")

            existing = await self.uow.wallet_transactions.get_by_idempotency_key(wallet.id, idempotency_key)
            if existing:
                return existing

            if wallet.held_balance < amount:
                raise ValidationException("Insufficient held funds to complete debit")

            tx = WalletTransaction(
                wallet_id=wallet.id,
                type=tx_type,
                entry_type="DEBIT",
                amount=amount,
                currency="INR",
                status="COMPLETED",
                reference=reference,
                idempotency_key=idempotency_key,
                completed_at=datetime.utcnow()
            )
            self.uow.session.add(tx)
            
            wallet.held_balance -= amount
            wallet.balance -= amount
            wallet.version += 1
            
            await self.uow.commit()
            return tx

    async def release_reservation(self, user_id: uuid.UUID, amount: Decimal, idempotency_key: str) -> None:
        # Note: In a robust system, we track reservations by ID. Here we just reverse the amounts.
        # This requires the caller to be idempotent.
        async with self.uow:
            wallet = await self.uow.wallets.get_by_user_id_for_update(user_id)
            if not wallet:
                raise NotFoundException("Wallet not found")

            if wallet.held_balance < amount:
                raise ValidationException("Insufficient held funds to release")

            wallet.held_balance -= amount
            wallet.available_balance += amount
            wallet.version += 1
            await self.uow.commit()
