import abc
import os
from typing import Dict, Any
from datetime import datetime, timezone
import uuid

class KycProvider(abc.ABC):
    @abc.abstractmethod
    async def verify(self, kyc_type: str, document_id: uuid.UUID, user_profile: Any) -> Dict[str, Any]:
        """Verify the document and return the result."""
        pass

class ManualDocumentProvider(KycProvider):
    async def verify(self, kyc_type: str, document_id: uuid.UUID, user_profile: Any) -> Dict[str, Any]:
        return {
            "status": "UNDER_REVIEW",
            "provider": "MANUAL",
            "extracted_data": {},
            "match_result": {},
            "result": {"message": "Document uploaded for manual review"},
            "error_code": None
        }

class MockKycProvider(KycProvider):
    async def verify(self, kyc_type: str, document_id: uuid.UUID, user_profile: Any) -> Dict[str, Any]:
        # STRICT ENFORCEMENT: Only allow in dev/staging.
        env = os.getenv("ENVIRONMENT", "production")
        if env == "production":
            return {
                "status": "REJECTED",
                "provider": "MOCK",
                "extracted_data": {},
                "match_result": {},
                "result": {},
                "error_code": "MOCK_PROVIDER_NOT_ALLOWED_IN_PROD"
            }

        # Mock extraction logic based on kyc_type
        extracted_data = {}
        if kyc_type == "PAN":
            extracted_data = {
                "document_number": f"ABCDE{str(uuid.uuid4())[:4].upper()}F",
                "document_name": f"{user_profile.first_name} {user_profile.last_name}",
                "document_dob": user_profile.dob.isoformat() if user_profile.dob else "1990-01-01"
            }
        elif kyc_type == "AADHAAR":
            extracted_data = {
                "identity_verified": True,
            }

        # Mock matching logic
        match_result = {}
        if kyc_type == "PAN":
            name_match = (extracted_data.get("document_name", "").lower() == f"{user_profile.first_name} {user_profile.last_name}".lower())
            dob_match = (extracted_data.get("document_dob") == (user_profile.dob.isoformat() if user_profile.dob else None))
            match_result = {
                "name_match": name_match,
                "dob_match": dob_match
            }
        elif kyc_type == "AADHAAR":
            match_result = {
                "identity_verified": extracted_data.get("identity_verified", False)
            }

        return {
            "status": "MOCK_VERIFIED", # Not genuine 'VERIFIED'
            "provider": "MOCK",
            "extracted_data": extracted_data,
            "match_result": match_result,
            "result": {"message": "Mock verification completed successfully"},
            "error_code": None
        }

class DigilockerProvider(KycProvider):
    async def verify(self, kyc_type: str, document_id: uuid.UUID, user_profile: Any) -> Dict[str, Any]:
        return {
            "status": "VERIFIED",
            "provider": "DIGILOCKER",
            "extracted_data": {"source": "DigiLocker Mock API"},
            "match_result": {"identity_verified": True},
            "result": {"message": "Document verified successfully via DigiLocker API (Mock)"},
            "error_code": None
        }

def get_kyc_provider(provider_type: str) -> KycProvider:
    if provider_type == "MOCK":
        return MockKycProvider()
    if provider_type == "DIGILOCKER":
        return DigilockerProvider()
    return ManualDocumentProvider()
