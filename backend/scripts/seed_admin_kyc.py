import asyncio
import uuid
from datetime import datetime, timezone

from app.db.session import get_db
import app.db.models # Ensure all mappers are configured for SQLAlchemy
from app.modules.auth.model import User
from app.modules.users.model import UserProfile
from app.modules.kyc.model import KycRecord
from app.core.security import hash_password

async def seed():
    async for db in get_db():
        admin_email = "admin_e2e@example.com"
        borrower_email = "borrower_e2e@example.com"
        password = "SecurePassword123!"
        password_hash = hash_password(password)

        # 1. Create Admin User
        admin_id = uuid.uuid4()
        db.add(User(
            id=admin_id,
            email=admin_email,
            password_hash=password_hash,
            user_type="ADMIN",
            status="ACTIVE",
            email_verified=True,
            phone_verified=True,
            phone="9999999999",
            version=1
        ))

        # 2. Create Borrower User
        borrower_id = uuid.uuid4()
        db.add(User(
            id=borrower_id,
            email=borrower_email,
            password_hash=password_hash,
            user_type="BORROWER",
            status="ACTIVE",
            email_verified=True,
            phone_verified=True,
            phone="8888888888",
            version=1
        ))
        await db.flush()

        # 3. Create Borrower Profile with UNDER_REVIEW status
        db.add(UserProfile(
            user_id=borrower_id,
            first_name="Test",
            last_name="Borrower",
            dob=datetime(1990, 1, 1).date(),
            kyc_status="UNDER_REVIEW",
            version=1
        ))

        # 4. Create Document Types and Documents for mandatory documents
        from app.modules.documents.model import DocumentType, Document
        
        doc_types = ["PAN", "AADHAAR", "ADDRESS_PROOF", "INCOME_PROOF"]
        for dt_code in doc_types:
            # Check if DocumentType exists
            from sqlalchemy import select
            dt_stmt = select(DocumentType).where(DocumentType.code == dt_code)
            dt_result = await db.execute(dt_stmt)
            dt_obj = dt_result.scalars().first()
            if not dt_obj:
                dt_obj = DocumentType(id=uuid.uuid4(), code=dt_code, name=f"{dt_code} Document")
                db.add(dt_obj)
                await db.flush()
                
            document_id = uuid.uuid4()
            db.add(Document(
                id=document_id,
                user_id=borrower_id,
                document_type_id=dt_obj.id,
                status="UPLOADED",
                version=1
            ))
            
            db.add(KycRecord(
                id=uuid.uuid4(),
                user_id=borrower_id,
                kyc_type=dt_code,
                status="UPLOADED",
                document_id=document_id,
                version=1
            ))

        await db.commit()
        print(f"Seed complete. Admin: {admin_email}, Borrower: {borrower_email}, Password: {password}")

import sys

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(seed())
