import asyncio
from app.db.session import engine
from app.db.base import Base
# Import all models to ensure they are registered with Base.metadata
from app.db.models import *

async def main():
    async with engine.begin() as conn:
        print("Creating missing tables...")
        await conn.run_sync(Base.metadata.create_all)
        print("Done!")

import sys

if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())
