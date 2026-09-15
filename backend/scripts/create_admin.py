import asyncio
import sys
import uuid

sys.path.insert(0, '.')
from app.db.session import get_db
from app.modules.auth.model import User
import app.db.models # Ensure all mappers are configured for SQLAlchemy
from app.core.security import hash_password
from sqlalchemy import select

async def create_admin():
    email = "hevikafunds@gmail.com"
    password = "Hevika@7132"
    
    async for session in get_db():
        # Check if exists
        result = await session.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        
        if user:
            print("Admin already exists. Updating password just in case...")
            user.password_hash = hash_password(password)
        else:
            print("Creating new admin...")
            user = User(
                id=uuid.uuid4(),
                email=email,
                phone="1000000000",
                password_hash=hash_password(password),
                user_type="ADMIN",
                status="ACTIVE",
                email_verified=True,
                phone_verified=True
            )
            session.add(user)
        
        await session.commit()
        print(f"SUCCESS: Admin account ready.")
        print(f"Email: {email}")
        print(f"Password: {password}")

if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(create_admin())
