import asyncio
from app.db.session import engine
from sqlalchemy import inspect

async def get_tables():
    async with engine.connect() as conn:
        def sync_inspect(connection):
            inspector = inspect(connection)
            return inspector.get_table_names()
        
        tables = await conn.run_sync(sync_inspect)
        
        expected = [
            'loan_accounts',
            'loan_account_status_history',
            'repayment_schedules',
            'repayments',
            'notifications',
            'support_tickets',
            'support_messages'
        ]
        found = [t for t in expected if t in tables]
        
        if len(found) == len(expected):
            print("SUCCESS: All 7 tables found!")
        else:
            print("Missing tables:", set(expected) - set(found))

asyncio.run(get_tables())
