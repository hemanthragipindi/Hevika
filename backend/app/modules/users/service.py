import uuid
from typing import List, Optional

from app.db.unit_of_work import UnitOfWork
from app.modules.users.model import UserProfile, UserAddress, UserEmployment, UserBankAccount
from app.modules.users.schemas import (
    UserProfileUpdate,
    UserAddressCreate, UserAddressUpdate,
    UserEmploymentCreate, UserEmploymentUpdate,
    UserBankAccountCreate
)
from app.core.exceptions import NotFoundException
from app.core.security import encrypt_bank_account

class UserService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def get_profile(self, user_id: uuid.UUID) -> UserProfile:
        async with self.uow:
            profile = await self.uow.user_profiles.get_by_user_id(user_id)
            if not profile:
                raise NotFoundException("User profile not found")
            return profile

    async def update_profile(self, user_id: uuid.UUID, data: UserProfileUpdate) -> UserProfile:
        async with self.uow:
            profile = await self.uow.user_profiles.get_by_user_id(user_id)
            if not profile:
                raise NotFoundException("User profile not found")
            
            update_data = data.model_dump(exclude_unset=True)
            for key, value in update_data.items():
                setattr(profile, key, value)
            
            await self.uow.commit()
            await self.uow.session.refresh(profile)
            return profile

    async def get_addresses(self, user_id: uuid.UUID) -> List[UserAddress]:
        async with self.uow:
            return await self.uow.user_addresses.get_by_user_id(user_id)

    async def add_address(self, user_id: uuid.UUID, data: UserAddressCreate) -> UserAddress:
        async with self.uow:
            address = UserAddress(
                user_id=user_id,
                **data.model_dump()
            )
            self.uow.user_addresses.add(address)
            await self.uow.commit()
            await self.uow.session.refresh(address)
            return address

    async def update_address(self, user_id: uuid.UUID, address_id: uuid.UUID, data: UserAddressUpdate) -> UserAddress:
        async with self.uow:
            address = await self.uow.user_addresses.get_by_id(address_id)
            if not address or address.user_id != user_id:
                raise NotFoundException("Address not found")
            
            update_data = data.model_dump(exclude_unset=True)
            for key, value in update_data.items():
                setattr(address, key, value)
                
            await self.uow.commit()
            await self.uow.session.refresh(address)
            return address

    async def get_employments(self, user_id: uuid.UUID) -> List[UserEmployment]:
        async with self.uow:
            return await self.uow.user_employments.get_by_user_id(user_id)

    async def add_employment(self, user_id: uuid.UUID, data: UserEmploymentCreate) -> UserEmployment:
        async with self.uow:
            employment = UserEmployment(
                user_id=user_id,
                **data.model_dump()
            )
            self.uow.user_employments.add(employment)
            await self.uow.commit()
            await self.uow.session.refresh(employment)
            return employment

    async def update_employment(self, user_id: uuid.UUID, employment_id: uuid.UUID, data: UserEmploymentUpdate) -> UserEmployment:
        async with self.uow:
            employment = await self.uow.user_employments.get_by_id(employment_id)
            if not employment or employment.user_id != user_id:
                raise NotFoundException("Employment not found")
            
            update_data = data.model_dump(exclude_unset=True)
            for key, value in update_data.items():
                setattr(employment, key, value)
                
            await self.uow.commit()
            await self.uow.session.refresh(employment)
            return employment

    async def get_bank_accounts(self, user_id: uuid.UUID) -> List[UserBankAccount]:
        from app.core.security import decrypt_bank_account
        async with self.uow:
            accounts = await self.uow.user_bank_accounts.get_by_user_id(user_id)
            for account in accounts:
                try:
                    decrypted_num = decrypt_bank_account(account.account_number_encrypted)
                    account.account_number_masked = f"****{decrypted_num[-4:]}"
                except Exception:
                    account.account_number_masked = "****0000"
            return accounts

    async def add_bank_account(self, user_id: uuid.UUID, data: UserBankAccountCreate) -> UserBankAccount:
        from app.core.security import encrypt_bank_account, hash_bank_account
        from app.core.exceptions import ValidationException
        from app.modules.banking.provider import get_bank_verification_provider
        from sqlalchemy import select

        async with self.uow:
            account_hash = hash_bank_account(data.account_number, data.ifsc_code)
            
            # Check for duplicates
            stmt = select(UserBankAccount).where(
                UserBankAccount.user_id == user_id, 
                UserBankAccount.account_hash == account_hash
            )
            existing = await self.uow.session.scalar(stmt)
            if existing:
                raise ValidationException("This bank account has already been added.")

            encrypted_acc = encrypt_bank_account(data.account_number)
            account = UserBankAccount(
                user_id=user_id,
                account_holder_name=data.account_holder_name,
                account_number_encrypted=encrypted_acc,
                ifsc_code=data.ifsc_code.strip().upper(),
                bank_name=data.bank_name,
                account_hash=account_hash,
                verification_status="PENDING"
            )
            self.uow.user_bank_accounts.add(account)
            await self.uow.session.flush()

            # Execute provider verification
            provider = get_bank_verification_provider()
            try:
                result = await provider.verify_bank_account(
                    account_holder_name=data.account_holder_name,
                    account_number=data.account_number,
                    ifsc=data.ifsc_code
                )
                
                account.verification_status = result.status
                account.verification_provider_id = result.provider_id
                
                if result.status == "VERIFIED":
                    account.razorpay_fund_account_id = result.razorpay_fund_account_id
                    account.verified_account_holder_name = result.account_holder_name
                
            except Exception as e:
                # If provider call fails entirely, we can leave it PENDING or mark it FAILED
                # Let's mark as FAILED so it can't be used, or PENDING if it's a timeout.
                # Since we don't have a robust retry, marking it FAILED requires them to try again.
                account.verification_status = "FAILED"
                import logging
                logging.getLogger(__name__).error(f"Bank verification provider error: {str(e)}")
            
            await self.uow.commit()
            await self.uow.session.refresh(account)
            
            account.account_number_masked = f"****{data.account_number[-4:]}"
            return account
