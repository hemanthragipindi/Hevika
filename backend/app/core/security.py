from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import os
import base64

# In a real system, this would be loaded from env/secrets manager
# For this implementation, we'll use a fixed key if one isn't in the environment
_default_key = "aGV2aWthZGV2ZWxvcG1lbnRrZXkyMDI0MDAwMDAwMDA=" # base64 of 'hevikadevelopmentkey202400000000'
_encryption_key_base64 = os.environ.get("BANK_ACCOUNT_ENCRYPTION_KEY", _default_key)
_encryption_key = base64.b64decode(_encryption_key_base64)
# We use argon2-cffi directly, which defaults to Argon2id, time_cost=3, memory_cost=65536, parallelism=4
ph = PasswordHasher()

def hash_password(password: str) -> str:
    """Hashes a password using Argon2id."""
    return ph.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifies a plain text password against the hashed password."""
    try:
        ph.verify(hashed_password, plain_password)
        # We can also check ph.check_needs_rehash(hashed_password) here and rehash
        return True
    except VerifyMismatchError:
        return False

def encrypt_bank_account(account_number: str) -> str:
    """Encrypts a bank account number using AES-256-GCM."""
    aesgcm = AESGCM(_encryption_key)
    nonce = os.urandom(12) # 96-bit nonce for GCM
    # Encrypt the data
    ciphertext = aesgcm.encrypt(nonce, account_number.encode('utf-8'), None)
    # Return nonce + ciphertext, base64 encoded for storage in Text column
    return base64.b64encode(nonce + ciphertext).decode('utf-8')

def decrypt_bank_account(encrypted_data_b64: str) -> str:
    """Decrypts a bank account number encrypted using AES-256-GCM."""
    aesgcm = AESGCM(_encryption_key)
    raw_data = base64.b64decode(encrypted_data_b64)
    nonce = raw_data[:12]
    ciphertext = raw_data[12:]
    decrypted = aesgcm.decrypt(nonce, ciphertext, None)
    return decrypted.decode('utf-8')

def hash_bank_account(account_number: str, ifsc: str) -> str:
    """Creates a deterministic HMAC hash for duplicate detection."""
    import hmac
    import hashlib
    from app.core.config import settings
    
    key = settings.BANK_ACCOUNT_HASH_KEY.encode('utf-8')
    normalized_ifsc = ifsc.strip().upper()
    normalized_account = account_number.strip()
    
    message = f"{normalized_account}:{normalized_ifsc}".encode('utf-8')
    return hmac.new(key, message, hashlib.sha256).hexdigest()
