import asyncio
from sqlalchemy import select, func
from app.db.session import AsyncSessionLocal
from app.modules.credit.model import CreditLedgerEntry

async def check_duplicates():
    async with AsyncSessionLocal() as session:
        # SELECT reference_id, COUNT(*) FROM credit_ledger GROUP BY reference_id HAVING COUNT(*) > 1
        stmt = select(
            CreditLedgerEntry.reference_id, 
            func.count(CreditLedgerEntry.id).label('count')
        ).group_by(CreditLedgerEntry.reference_id).having(func.count(CreditLedgerEntry.id) > 1)
        
        result = await session.execute(stmt)
        duplicates = result.all()
        
        if duplicates:
            print("FOUND DUPLICATES:")
            for dup in duplicates:
                print(f"reference_id: {dup.reference_id}, count: {dup.count}")
            return True
        else:
            print("NO DUPLICATES FOUND")
            return False

if __name__ == "__main__":
    import sys
    # Windows event loop workaround if needed
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    
    has_dups = asyncio.run(check_duplicates())
    if has_dups:
        sys.exit(1)
