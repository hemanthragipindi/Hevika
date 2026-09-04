import asyncio
import sys
from sqlalchemy import text

# Import all models to ensure they are registered with Base.metadata
from app.db.models import *
from app.db.base import Base
from app.db.session import engine

async def reset_database():
    print("Dropping all tables...")
    async with engine.begin() as conn:
        # We can drop schema public cascade to completely wipe everything including alembic_version:
        await conn.execute(text("DROP SCHEMA public CASCADE;"))
        await conn.execute(text("CREATE SCHEMA public;"))
        await conn.execute(text("GRANT ALL ON SCHEMA public TO public;"))
        
    print("Database completely wiped. Recreating tables...")
    
    # We shouldn't recreate them here because we need Alembic to manage the schema and version table
    # We will tell the user to run alembic upgrade head after this.
    
    print("All tables dropped! Database is completely fresh. Please run 'alembic upgrade head' to recreate the tables.")

if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    
    # Prompt the user just to be extra careful since this destroys data
    confirm = input("WARNING: This will completely WIPE the database. Type 'yes' to proceed: ")
    if confirm.lower() == 'yes':
        asyncio.run(reset_database())
    else:
        print("Operation cancelled.")
