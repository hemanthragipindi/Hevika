import psycopg2
import uuid
import datetime

# PostgreSQL connection string
DB_URL = "postgresql://neondb_owner:npg_qjp46BQalEyM@ep-spring-cherry-azt71tj3-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"

amounts = [1000, 2000, 3000, 5000, 10000, 20000]

try:
    conn = psycopg2.connect(DB_URL)
    cur = conn.cursor()
    
    # Check if there are any amounts
    cur.execute("SELECT amount FROM withdrawal_amount_options;")
    existing = [row[0] for row in cur.fetchall()]
    print("Existing amounts:", existing)
    
    if not existing:
        print("Inserting amounts...")
        for amt in amounts:
            cur.execute("""
                INSERT INTO withdrawal_amount_options (id, amount, status, created_at)
                VALUES (%s, %s, %s, %s)
            """, (str(uuid.uuid4()), amt, 'ACTIVE', datetime.datetime.now()))
        conn.commit()
        print("Inserted.")
    else:
        print("Amounts already exist.")
        
    cur.close()
    conn.close()
except Exception as e:
    print(f"Error: {e}")
