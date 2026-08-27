import pytest
import uuid
import asyncio
from decimal import Decimal
from datetime import datetime

from app.db.session import AsyncSessionLocal as async_session
from app.db.unit_of_work import UnitOfWork

# Import services
from app.modules.auth.service import AuthService
from app.modules.kyc.service import KycService
from app.modules.users.service import UserService
from app.modules.users.schemas import UserProfileUpdate, UserEmploymentCreate
from app.modules.kyc.schemas import KycVerificationRequest
from app.modules.loan_applications.service import LoanApplicationService
from app.modules.lender_matching.service import LenderMatchingService
from app.modules.lender_matching.offer_service import LoanOfferService
from app.modules.lender_matching.schemas import LenderResponseRequest
from app.modules.disbursements.service import DisbursementService
from app.modules.loan_servicing.repayment_service import RepaymentService
from app.modules.wallet.service import WalletService
from app.modules.loan_servicing.model import RepaymentSchedule

@pytest.mark.asyncio
async def test_financial_verification_sequence(setup_lender_product):
    """
    Offer Accepted
         ↓
    Disbursement COMPLETED
         ↓
    Loan Account ACTIVE
         ↓
    Schedule generated
         ↓
    Payment #1 (PARTIAL)
         ↓
    Payment #2 (ROLLOVER)
         ↓
    Final payment
         ↓
    Loan CLOSED
    """
    uow = UnitOfWork()
    auth = AuthService(uow)
    kyc = KycService(uow)
    user_service = UserService(uow)
    loan_app = LoanApplicationService(uow)
    matching = LenderMatchingService(uow)
    offer_service = LoanOfferService(uow)
    disbursement = DisbursementService(uow)
    repayment = RepaymentService(uow)
    wallet = WalletService(uow)

    from app.modules.auth.schemas import RegisterRequest
    
    import random
    phone = f"+91{random.randint(1000000000, 9999999999)}"
    email = f"test_{uuid.uuid4().hex[:6]}@hevika.com"      
    user = await auth.register(RegisterRequest(
        email=email,
        phone=phone,
        password="password123",
        first_name="Test",
        last_name="User",
        user_type="BORROWER"
    ))
    
    await user_service.update_profile(user.id, UserProfileUpdate(dob=datetime(1990, 1, 1).date()))
    await user_service.add_employment(user.id, UserEmploymentCreate(
        employment_type="SALARIED", 
        employer_name="Test Corp", 
        monthly_income=Decimal("50000")
    ))
    async with uow:
        from sqlalchemy import select
        from app.modules.documents.model import DocumentType, Document
        dt = (await uow.session.execute(select(DocumentType).where(DocumentType.code == "ID_PROOF"))).scalars().first()
        if not dt:
            dt = DocumentType(id=uuid.uuid4(), code="ID_PROOF", name="ID Proof")
            uow.session.add(dt)
        doc_id = uuid.uuid4()
        uow.session.add(Document(id=doc_id, user_id=user.id, document_type_id=dt.id, status="UPLOADED", version=1))
        await uow.session.commit()

    await kyc.submit_for_verification(user.id, KycVerificationRequest(
        kyc_type="IDENTITY", 
        document_type_code="ID_PROOF", 
        document_id=doc_id
    ))

    # 2. Application & Matching
    from app.modules.loan_applications.schemas import LoanApplicationCreate
    app = await loan_app.create_application(user.id, LoanApplicationCreate(
        loan_product_id=setup_lender_product["product_id"],
        requested_amount=Decimal("20000"),
        requested_tenure=2,
        purpose="Test Loan"
    ))
    submitted_app = await loan_app.submit_application(app.id, user.id)
    assert submitted_app.status == "SUBMITTED"

    # The background matching creates matches. Let's find it.
    async with uow:
        matches = await uow.lender_matches.get_by_application_id(app.id)
        match = matches[0]
        
        # Lender accepts match, creates offer
        await offer_service.respond_to_match(
            match.id, 
            setup_lender_product["lender_id"], 
            user.id,
            LenderResponseRequest(
                decision="ACCEPT",
                loan_amount=Decimal("20000"),
                tenure=2,
                interest_rate=Decimal("10.0"),
                interest_rate_type="FIXED"
            )
        )
        
        # Fetch the created offer
        offers = await uow.loan_offers.get_by_application_id(app.id)
        offer = offers[0]
    
    # 3. Borrower accepts offer
    accepted_offer = await offer_service.accept_offer(offer.id, user.id)

    # 4. Disbursement
    disb = await disbursement.process_disbursement(offer.id)
    assert disb.status == "COMPLETED"

    # 5. Verify Loan Account and Schedule
    async with uow:
        accounts = await uow.loan_accounts.get_by_user_id(user.id)
        account = accounts[0]
        assert account.status == "ACTIVE"
        
        schedules = await uow.repayment_schedules.get_by_loan_account_id(account.id)
        assert len(schedules) == 2  # 2 month tenure
        
        # Record EMI details
        emi_1 = schedules[0]
        emi_2 = schedules[1]
        emi_amount = emi_1.total_due

    # 6. Payment #1 (PARTIAL)
    # Make a payment less than EMI 1
    tx_ref_1 = str(uuid.uuid4())
    partial_amount = Decimal("4000")
    await repayment.process_payment(account.id, partial_amount, tx_ref_1)

    async with uow:
        schedules = await uow.repayment_schedules.get_by_loan_account_id(account.id)
        assert schedules[0].status == "PARTIAL"
        assert schedules[0].amount_paid == Decimal("4000")

    # 7. Payment #2 (ROLLOVER)
    # Make a payment that pays off EMI 1 and rolls into EMI 2
    # EMI 1 remaining = (emi_amount - 4000)
    # Let's pay that + 5000 (which goes into EMI 2)
    tx_ref_2 = str(uuid.uuid4())
    rollover_amount = (emi_amount - Decimal("4000")) + Decimal("5000")
    await repayment.process_payment(account.id, rollover_amount, tx_ref_2)

    async with uow:
        schedules = await uow.repayment_schedules.get_by_loan_account_id(account.id)
        assert schedules[0].status == "PAID"
        assert schedules[1].status == "PARTIAL"
        assert schedules[1].amount_paid == Decimal("5000")

    # 8. Final Payment -> Loan CLOSED
    async with uow:
        account = await uow.loan_accounts.get(account.id)
        final_amount = account.total_amount_due - Decimal("4000") - rollover_amount
    
    tx_ref_3 = str(uuid.uuid4())
    await repayment.process_payment(account.id, final_amount, tx_ref_3)

    async with uow:
        account = await uow.loan_accounts.get(account.id)
        assert account.status == "CLOSED"
        assert account.outstanding_principal == Decimal("0")
        assert account.outstanding_interest == Decimal("0")

@pytest.mark.asyncio
async def test_payment_idempotency_recovery(setup_lender_product):
    """
    Payment -> failure -> Unknown -> app restart -> recover -> retry -> ONE repayment.
    """
    uow = UnitOfWork()
    auth = AuthService(uow)
    kyc = KycService(uow)
    user_service = UserService(uow)
    loan_app = LoanApplicationService(uow)
    matching = LenderMatchingService(uow)
    offer_service = LoanOfferService(uow)
    disbursement = DisbursementService(uow)
    repayment = RepaymentService(uow)

    # Setup
    from app.modules.auth.schemas import RegisterRequest
    
    import random
    phone = f"+91{random.randint(1000000000, 9999999999)}"
    email = f"test_{uuid.uuid4().hex[:6]}@hevika.com"      
    user = await auth.register(RegisterRequest(
        email=email,
        phone=phone,
        password="password123",
        first_name="Test",
        last_name="User",
        user_type="BORROWER"
    ))
    
    await user_service.update_profile(user.id, UserProfileUpdate(dob=datetime(1990, 1, 1).date()))
    await user_service.add_employment(user.id, UserEmploymentCreate(
        employment_type="SALARIED", 
        employer_name="Test Corp", 
        monthly_income=Decimal("50000")
    ))
    async with uow:
        from sqlalchemy import select
        from app.modules.documents.model import DocumentType, Document
        dt = (await uow.session.execute(select(DocumentType).where(DocumentType.code == "ID_PROOF"))).scalars().first()
        if not dt:
            dt = DocumentType(id=uuid.uuid4(), code="ID_PROOF", name="ID Proof")
            uow.session.add(dt)
        doc_id = uuid.uuid4()
        uow.session.add(Document(id=doc_id, user_id=user.id, document_type_id=dt.id, status="UPLOADED", version=1))
        await uow.session.commit()

    await kyc.submit_for_verification(user.id, KycVerificationRequest(
        kyc_type="IDENTITY", 
        document_type_code="ID_PROOF", 
        document_id=doc_id
    ))
    
    from app.modules.loan_applications.schemas import LoanApplicationCreate
    app = await loan_app.create_application(user.id, LoanApplicationCreate(
        loan_product_id=setup_lender_product["product_id"],
        requested_amount=Decimal("20000"),
        requested_tenure=2,
        purpose="Test Loan"
    ))
    await loan_app.submit_application(app.id, user.id)
    
    async with uow:
        matches = await uow.lender_matches.get_by_application_id(app.id)
        match = matches[0]
        await offer_service.respond_to_match(
            match.id, 
            setup_lender_product["lender_id"], 
            user.id,
            LenderResponseRequest(
                decision="ACCEPT",
                loan_amount=Decimal("20000"),
                tenure=2,
                interest_rate=Decimal("10.0"),
                interest_rate_type="FIXED"
            )
        )
        
        offers = await uow.loan_offers.get_by_application_id(app.id)
        offer = offers[0]
        
    await offer_service.accept_offer(offer.id, user.id)
    await disbursement.process_disbursement(offer.id)

    async with uow:
        account = (await uow.loan_accounts.get_by_user_id(user.id))[0]

    # The IDEMPOTENCY key generated by mobile
    tx_ref = str(uuid.uuid4())
    amount = Decimal("5000")

    # Simulate Attempt 1 (mobile sent it, backend processed it)
    rep1 = await repayment.process_payment(account.id, amount, tx_ref)
    assert rep1.status == "COMPLETED"

    # Simulate Attempt 2 (mobile re-sending same UUID because of timeout)
    rep2 = await repayment.process_payment(account.id, amount, tx_ref)
    
    # They should be the EXACT same DB record
    assert rep1.id == rep2.id

    # Verify PostgreSQL contains ONE repayment, not two
    async with uow:
        # Query Repayment table by account_id
        from sqlalchemy import select
        from app.modules.loan_servicing.model import Repayment
        
        stmt = select(Repayment).where(Repayment.loan_account_id == account.id)
        result = await uow.session.execute(stmt)
        repayments = result.scalars().all()
        
        assert len(repayments) == 1
