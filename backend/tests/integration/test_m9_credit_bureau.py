import pytest
import uuid
import datetime
from sqlalchemy import text
from app.modules.credit.service import CreditBureauService
from app.modules.eligibility.service import EligibilityEngine
from app.modules.credit.model import CreditReport

@pytest.mark.asyncio
async def test_credit_bureau_no_consent(uow, db_session, test_user_with_kyc):
    service = CreditBureauService(uow)
    
    # Try fetching without recording consent
    result = await service.get_or_fetch_credit_report(test_user_with_kyc.id)
    
    assert result.result_code == "NO_CONSENT"
    assert result.bureau_score is None

@pytest.mark.asyncio
async def test_credit_bureau_success(uow, db_session, test_user_with_kyc):
    # Fix the mock KYC to inject a PAN for the user
    # In tests, `test_user_with_kyc` usually has some basic KYC. Let's force a PAN KYC record.
    from app.modules.kyc.model import KycRecord
    pan_record = KycRecord(
        id=uuid.uuid4(),
        user_id=test_user_with_kyc.id,
        kyc_type="PAN",
        status="VERIFIED",
        version=1,
        document_id=uuid.uuid4(),
        extracted_data={"document_number": "A123456789"}
    )
    db_session.add(pan_record)
    await db_session.commit()

    service = CreditBureauService(uow)
    
    # 1. Record consent
    await service.record_consent(
        user_id=test_user_with_kyc.id,
        consent_text="Generic placeholder consent text",
        consent_version="v1.0"
    )
    
    # 2. Fetch report (should call mock provider and get 750 because PAN starts with 'A')
    result = await service.get_or_fetch_credit_report(test_user_with_kyc.id)
    
    assert result.result_code == "SUCCESS"
    assert result.bureau_score == 750
    assert result.raw_data.get("synthetic_pan") == "A123456789"
    
    # 3. Fetch again (should use cache)
    cached_result = await service.get_or_fetch_credit_report(test_user_with_kyc.id)
    assert cached_result.result_code == "SUCCESS"
    assert cached_result.bureau_score == 750

@pytest.mark.asyncio
async def test_eligibility_integration(uow, db_session, test_user_with_kyc, test_loan_product):
    # Setup PAN and Consent
    from app.modules.kyc.model import KycRecord
    pan_record = KycRecord(
        id=uuid.uuid4(),
        user_id=test_user_with_kyc.id,
        kyc_type="PAN",
        status="VERIFIED",
        version=1,
        document_id=uuid.uuid4(),
        extracted_data={"document_number": "FAILING_PAN"} # PAN starting with FAIL triggers error in mock
    )
    db_session.add(pan_record)
    await db_session.commit()

    service = CreditBureauService(uow)
    await service.record_consent(
        user_id=test_user_with_kyc.id,
        consent_text="Generic",
        consent_version="v1"
    )
    
    # Run eligibility
    engine = EligibilityEngine(uow)
    response = await engine.evaluate(test_user_with_kyc.id, test_loan_product.id)
    
    # Since PAN triggers PROVIDER_ERROR, CIBIL_SCORE is None in context.
    # Depending on rules, it should fail.
    # We just ensure it doesn't crash and returns the failed rules.
    assert response.eligible is False
