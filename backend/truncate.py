import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

DATABASE_URL = 'postgresql+asyncpg://neondb_owner:npg_qjp46BQalEyM@ep-spring-cherry-azt71tj3-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?ssl=require'

async def main():
    try:
        engine = create_async_engine(DATABASE_URL)
        async with engine.begin() as conn:
            await conn.execute(text("TRUNCATE TABLE loan_products CASCADE;"))
            print("Successfully truncated loan_products and all dependent tables!")
    except Exception as e:
        print(e)

asyncio.run(main())
