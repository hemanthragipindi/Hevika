
import asyncio, sys
sys.path.insert(0, '.')
async def run():
    from app.db.session import get_async_session
    from app.modules.users.model import User, UserProfile
    from app.modules.credit.model import CreditAccount
    from sqlalchemy import select
    import uuid
    from decimal import Decimal

    async for session in get_async_session():
        user = (await session.execute(select(User).where(User.email == 'inv_34d878@example.com'))).scalar_one_or_none()
        if not user:
            print("USER NOT FOUND"); return
        profile = (await session.execute(select(UserProfile).where(UserProfile.user_id == user.id))).scalar_one_or_none()
        if not profile:
            profile = UserProfile(user_id=user.id)
            session.add(profile)
        profile.kyc_status = 'APPROVED'
        existing = (await session.execute(select(CreditAccount).where(CreditAccount.user_id == user.id))).scalar_one_or_none()
        if not existing:
            acc = CreditAccount(
                user_id=user.id,
                approved_limit=Decimal('50000'),
                outstanding_exposure=Decimal('0.00'),
                status='ACTIVE',
                approved_by=uuid.uuid4()
            )
            session.add(acc)
        else:
            existing.approved_limit = Decimal('50000')
            existing.outstanding_exposure = Decimal('0.00')
        await session.commit()
        print("CREDIT_OK")

asyncio.run(run())
