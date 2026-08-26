import asyncio
import sys
import os

# Add backend directory to path so 'app' can be imported
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.db.session import engine
from sqlalchemy import text

async def verify_connection():
    try:
        print("Attempting to connect to the database...")
        async with engine.begin() as conn:
            result = await conn.execute(text("SELECT version();"))
            version = result.scalar()
            print("\n✅ Connection successful!")
            print(f"Database version: {version}")
    except Exception as e:
        print("\n❌ Connection failed!")
        print(f"Error: {e}")
    finally:
        await engine.dispose()

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(verify_connection())
