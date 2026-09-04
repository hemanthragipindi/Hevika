import asyncio
import sys
from sqlalchemy import select
from app.db.session import AsyncSessionLocal
from app.db.models import *
from app.modules.auth.model import User, Role
from app.modules.users.model import UserProfile
from app.core.security import hash_password

async def create_admin():
    async with AsyncSessionLocal() as session:
        # Check if admin already exists
        result = await session.execute(select(User).where(User.email == "hevikafunds@gmail.com"))
        existing_admin = result.scalar_one_or_none()
        
        if existing_admin:
            print("Admin user already exists! Email: hevikafunds@gmail.com")
            return
            
        print("Creating admin user...")
        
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
            
        # 2. Create the User
        admin_user = User(
            email="hevikafunds@gmail.com",
            phone="+10000000000",
            password_hash=hash_password("admin123!"),
            status="ACTIVE",
            user_type="PLATFORM_STAFF",
            email_verified=True,
            phone_verified=True
        )
        # Add role
        admin_user.roles.append(admin_role)
        session.add(admin_user)
        
        # 3. Create the profile for the admin (required by the backend)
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
        print("Email: hevikafunds@gmail.com")
        print("Password: admin123!")

if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(create_admin())
