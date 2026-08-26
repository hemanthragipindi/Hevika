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
        async with self.uow:
            encrypted_acc = encrypt_bank_account(data.account_number)
            account = UserBankAccount(
                user_id=user_id,
                account_holder_name=data.account_holder_name,
                account_number_encrypted=encrypted_acc,
                ifsc_code=data.ifsc_code,
                bank_name=data.bank_name,
                is_verified=False
            )
            self.uow.user_bank_accounts.add(account)
            await self.uow.commit()
            
            account.account_number_masked = f"****{data.account_number[-4:]}"
            return account
