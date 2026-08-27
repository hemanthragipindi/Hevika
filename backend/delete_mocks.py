import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

DATABASE_URL = 'postgresql+asyncpg://neondb_owner:npg_qjp46BQalEyM@ep-spring-cherry-azt71tj3-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?ssl=require'

async def main():
    try:
        engine = create_async_engine(DATABASE_URL)
        async with engine.begin() as conn:
            # Delete loan offer status history
            await conn.execute(text("DELETE FROM loan_offer_status_history WHERE loan_offer_id IN (SELECT id FROM loan_offers WHERE application_id IN (SELECT id FROM loan_applications WHERE loan_product_id IN (SELECT id FROM loan_products WHERE name = 'Test Loan')))"))
            
            # Delete dependent records for applications associated with 'Test Loan'
            await conn.execute(text("DELETE FROM loan_application_documents WHERE application_id IN (SELECT id FROM loan_applications WHERE loan_product_id IN (SELECT id FROM loan_products WHERE name = 'Test Loan'))"))
            await conn.execute(text("DELETE FROM loan_offers WHERE application_id IN (SELECT id FROM loan_applications WHERE loan_product_id IN (SELECT id FROM loan_products WHERE name = 'Test Loan'))"))
            await conn.execute(text("DELETE FROM loan_application_status_history WHERE application_id IN (SELECT id FROM loan_applications WHERE loan_product_id IN (SELECT id FROM loan_products WHERE name = 'Test Loan'))"))
            
            # Delete the applications themselves
            await conn.execute(text("DELETE FROM loan_applications WHERE loan_product_id IN (SELECT id FROM loan_products WHERE name = 'Test Loan')"))
            
            # Delete eligibility rules
            await conn.execute(text("DELETE FROM eligibility_rules WHERE loan_product_id IN (SELECT id FROM loan_products WHERE name = 'Test Loan')"))
            
            # Finally, delete the products
            result = await conn.execute(text("DELETE FROM loan_products WHERE name = 'Test Loan'"))
            print(f'Deleted {result.rowcount} rows from loan_products.')
    except Exception as e:
        print(e)

asyncio.run(main())
