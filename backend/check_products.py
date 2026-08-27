import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

DATABASE_URL = 'postgresql+asyncpg://neondb_owner:npg_qjp46BQalEyM@ep-spring-cherry-azt71tj3-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?ssl=require'

async def main():
    engine = create_async_engine(DATABASE_URL)
    async with engine.begin() as conn:
        result = await conn.execute(text("SELECT name FROM loan_products WHERE name != 'Test Loan'"))
        rows = result.fetchall()
        print('Other products:', [r[0] for r in rows])

asyncio.run(main())
