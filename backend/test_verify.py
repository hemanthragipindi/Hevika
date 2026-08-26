import asyncio
import sys
if sys.platform == 'win32':
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
import uuid
import app.main # Import all models
from sqlalchemy import text
from app.db.unit_of_work import UnitOfWork
from app.modules.payments.service import PaymentService
from app.modules.payments.schemas import AddMoneyIntentRequest

async def main():
    try:
        async with UnitOfWork() as uow:
            res = await uow.session.execute(text("SELECT id FROM users LIMIT 1"))
            user_id = res.scalar()
            
            service = PaymentService(uow)
            req = AddMoneyIntentRequest(amount=1000, currency="INR")
            
            intent = await service.initiate_add_money(user_id, req, "http://localhost")
            print("Intent created:", intent.id)
            
            intent = await service.verify_add_money(intent.id, user_id, "mock_pay_123")
            print("Intent verified:", intent.status)
    except Exception as e:
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(main())
