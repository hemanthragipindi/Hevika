import asyncio
import sys
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.db.session import AsyncSessionLocal
from app.db.models import *
from app.modules.auth.model import User, Role
from app.modules.users.model import UserProfile
from app.core.security import hash_password

async def create_admin():
    async with AsyncSessionLocal() as session:
        email = "hevikafunds@gmail.com"
        password = "admin123!"

        # Find the account before creating or repairing its role and profile.
        result = await session.execute(
            select(User)
            .options(selectinload(User.roles), selectinload(User.profile))
            .where(User.email == email)
        )
        admin_user = result.scalar_one_or_none()
        if admin_user:
            print("Admin user already exists; repairing admin access...")
            admin_user.password_hash = hash_password(password)
            admin_user.status = "ACTIVE"
            admin_user.user_type = "PLATFORM_STAFF"
            admin_user.email_verified = True
            admin_user.phone_verified = True
        else:
            print("Creating admin user...")
            admin_user = User(
                email=email,
                phone="+10000000000",
                password_hash=hash_password(password),
                status="ACTIVE",
                user_type="PLATFORM_STAFF",
                email_verified=True,
                phone_verified=True
            )
            session.add(admin_user)
        
        # 1. Create or get Admin Role
        result = await session.execute(select(Role).where(Role.name == "ADMIN"))
        admin_role = result.scalar_one_or_none()
        if not admin_role:
            admin_role = Role(
                name="ADMIN",
                role_type="PLATFORM",
                description="Super Admin Role"
            )
            session.add(admin_role)
            
        # Ensure the account has the role required by admin API routes.
        if admin_role not in admin_user.roles:
            admin_user.roles.append(admin_role)
        
        # 3. Create the profile for the admin (required by the backend)
        if not admin_user.profile:
            admin_profile = UserProfile(
                user=admin_user,
                first_name="System",
                last_name="Admin",
                dob="1990-01-01",
                kyc_status="APPROVED"
            )
            session.add(admin_profile)
        
        await session.commit()
        print("Admin successfully created!")
        print(f"Email: {email}")
        print(f"Password: {password}")

if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(create_admin())
