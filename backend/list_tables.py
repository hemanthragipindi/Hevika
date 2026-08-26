import asyncio
import pprint
from sqlalchemy import MetaData
from app.core.config import settings
from sqlalchemy.ext.asyncio import create_async_engine

async def test():
    engine = create_async_engine(settings.async_database_url)
    async with engine.begin() as conn:
        metadata = MetaData()
        await conn.run_sync(metadata.reflect)
        pprint.pprint(list(metadata.tables.keys()))
    await engine.dispose()

if __name__ == "__main__":
    import sys
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(test())
