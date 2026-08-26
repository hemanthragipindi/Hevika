import os
import sys

from sqlalchemy import create_engine, inspect

# Add the project root to sys.path so we can import app
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.config import settings

# Convert asyncpg URL to psycopg sync URL
async_url = str(settings.async_database_url)
sync_url = async_url.replace("postgresql+asyncpg", "postgresql+psycopg")

engine = create_engine(sync_url)
inspector = inspect(engine)
tables = inspector.get_table_names()

print(f"Total tables found: {len(tables)}")
expected_phase9 = ['webhook_events', 'audit_logs', 'idempotency_keys']

found = [t for t in expected_phase9 if t in tables]
if len(found) == len(expected_phase9):
    print("SUCCESS: Phase 9 tables found!")
    for table in found:
        print(f" - {table}")
else:
    print("Missing Phase 9 tables:", set(expected_phase9) - set(found))

# Let's count non-system tables
app_tables = [t for t in tables if t != 'alembic_version']
print(f"Total application tables: {len(app_tables)}")
