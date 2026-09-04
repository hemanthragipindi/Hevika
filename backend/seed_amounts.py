import asyncio
from app.db.database import async_session_maker
from app.modules.credit.model import WithdrawalAmountOption
from sqlalchemy import select

async def main():
    async with async_session_maker() as session:
        # check if options exist
        result = await session.execute(select(WithdrawalAmountOption))
        options = result.scalars().all()
        
        if not options:
            print("No options found. Seeding...")
            for amt in [1000, 2000, 3000, 5000, 10000, 20000]:
                opt = WithdrawalAmountOption(amount=amt)
                session.add(opt)
            await session.commit()
            print("Options seeded.")
        else:
            print("Options already exist:")
            for opt in options:
                print(f"- {opt.amount} ({opt.status})")

if __name__ == "__main__":
    asyncio.run(main())
