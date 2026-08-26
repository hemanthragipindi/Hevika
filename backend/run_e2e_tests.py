import requests
import time
import os

BASE_URL = "http://127.0.0.1:8000/api/v1"
session = requests.Session()

def run_tests():
    print("=== STARTING E2E TEST ===")
    
    # 1. Register
    email = f"test_{int(time.time())}@example.com"
    pwd = "Password123!"
    res = session.post(f"{BASE_URL}/auth/register", json={"email": email, "password": pwd})
    print("Register:", res.status_code, res.json())
    
    # 2. Login
    res = session.post(f"{BASE_URL}/auth/login", data={"username": email, "password": pwd})
    print("Login:", res.status_code)
    token = res.json()["access_token"]
    session.headers.update({"Authorization": f"Bearer {token}"})
    
    # Top up wallet so we can withdraw
    print("\n--- Topping up Wallet ---")
    res = session.post(f"{BASE_URL}/payments/add-money", json={"amount": 1000, "currency": "INR"})
    print("Add Money:", res.status_code, res.json())
    intent_id = res.json()["id"]
    
    res = session.post(f"{BASE_URL}/payments/{intent_id}/verify", json={"provider_payment_id": "mock_pay_123"})
    print("Verify Add Money:", res.status_code, res.json())
    
    # Check Wallet Balance
    res = session.get(f"{BASE_URL}/wallet/")
    print("Wallet Balance:", res.json())
    
    print("\n--- Testing Withdrawal (Test Flows ENABLED) ---")
    # Withdraw with mock bank account
    res = session.post(f"{BASE_URL}/payments/withdraw", json={"amount": 100, "currency": "INR", "bank_account_id": "mock_bank_account"})
    print("Withdraw (mock):", res.status_code, res.json())
    
    if res.status_code == 200:
        intent_id = res.json()["id"]
        print(f"Waiting 3 seconds for mock webhook to process intent {intent_id}...")
        time.sleep(3)
        
        # Check Wallet Balance to see if it decremented successfully
        res = session.get(f"{BASE_URL}/wallet/")
        print("Wallet Balance After Webhook:", res.json())
    
    print("\n--- Updating .env to DISABLE Test Flows ---")
    env_path = os.path.join(os.path.dirname(__file__), ".env")
    with open(env_path, "r") as f:
        content = f.read()
    
    content = content.replace("ENABLE_TEST_PAYMENT_FLOWS=true", "ENABLE_TEST_PAYMENT_FLOWS=false")
    with open(env_path, "w") as f:
        f.write(content)
        
    print("Waiting 2 seconds for uvicorn to reload...")
    time.sleep(2)
    
    print("\n--- Testing Withdrawal (Test Flows DISABLED) ---")
    # Withdraw with mock bank account
    res = session.post(f"{BASE_URL}/payments/withdraw", json={"amount": 100, "currency": "INR", "bank_account_id": "mock_bank_account"})
    print("Withdraw (mock):", res.status_code, res.json())
    
    # Test normal withdrawal initiation
    res = session.post(f"{BASE_URL}/payments/withdraw", json={"amount": 100, "currency": "INR", "bank_account_id": "real_bank_123"})
    print("Withdraw (real):", res.status_code, res.json())
    if res.status_code == 200:
        real_intent = res.json()["id"]
        print("Waiting 3 seconds... webhook shouldn't execute for real bank either now")
        time.sleep(3)
        res_intent = session.get(f"{BASE_URL}/payments/{real_intent}")
        print(f"Intent status (should be PROCESSING):", res_intent.json().get("status"))
    
    # Test disbursement endpoint block
    import uuid
    dummy_offer = str(uuid.uuid4())
    res = session.post(f"{BASE_URL}/disbursements/offer/{dummy_offer}/disburse")
    print("Disburse (mock endpoint):", res.status_code, res.json())

if __name__ == "__main__":
    run_tests()
