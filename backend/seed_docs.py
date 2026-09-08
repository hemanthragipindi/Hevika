import asyncio
import sys

# Ensure proper event loop policy on Windows
if sys.platform == 'win32':
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

from app.db.session import get_db
import app.db.models
from app.modules.documents.model import DocumentType
import uuid

async def seed():
    async for session in get_db():
        from sqlalchemy import select
        for code in ['PAN', 'AADHAAR', 'ADDRESS_PROOF', 'INCOME_PROOF', 'SELFIE']:
            stmt = select(DocumentType).where(DocumentType.code == code)
            res = await session.execute(stmt)
            if not res.scalars().first():
                dt = DocumentType(id=uuid.uuid4(), code=code, name=f'{code} Document')
                session.add(dt)
        await session.commit()
        print('Seeded document types!')

if __name__ == '__main__':
    asyncio.run(seed())
