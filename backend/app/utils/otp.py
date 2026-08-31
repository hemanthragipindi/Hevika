import secrets

def generate_otp() -> str:
    """Generates a cryptographically secure mock 6-digit OTP."""
    # Generate a random number from 0 to 999999 and pad it with leading zeros if necessary
    otp = f"{secrets.randbelow(1000000):06d}"
    return otp
