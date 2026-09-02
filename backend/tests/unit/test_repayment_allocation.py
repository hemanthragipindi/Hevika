import pytest
import uuid
from decimal import Decimal
from datetime import datetime

from app.modules.credit.service import CreditService
from app.modules.credit.model import Repayment, CreditAccount, CreditLedgerEntry

class MockSession:
    def __init__(self, data=None):
        self.data = data or {}
        self.added = []

    async def execute(self, stmt):
        class MockResult:
            def __init__(self, obj):
                self.obj = obj
            def scalars(self):
                class MockScalars:
                    def __init__(self, obj):
                        self.obj = obj
                    def first(self):
                        return self.obj
                    def all(self):
                        return [self.obj] if self.obj else []
                return MockScalars(self.obj)
        
        # Check what we are querying
        from app.modules.credit.model import CreditLedgerEntry, Repayment, CreditAccount
        # It's a hacky mock for our specific query structure
        if "reference_id" in str(stmt):
            return MockResult(None) # Not processed yet
        if "repayment" in str(stmt).lower():
            return MockResult(self.data.get('repayment'))
        if "credit_account" in str(stmt).lower():
            return MockResult(self.data.get('account'))
        return MockResult(None)

    def add(self, obj):
        self.added.append(obj)

class MockUOW:
    def __init__(self, session):
        self.session = session
        
    async def __aenter__(self):
        return self
        
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        pass
        
    async def commit(self):
        pass

@pytest.mark.asyncio
async def test_allocate_repayment_interest_then_principal():
    account_id = uuid.uuid4()
    repayment_id = uuid.uuid4()
    
    repayment = Repayment(
        id=repayment_id,
        user_id=uuid.uuid4(),
        credit_account_id=account_id,
        withdrawal_id=uuid.uuid4(),
        principal_due=Decimal("1000.00"),
        interest_due=Decimal("100.00"),
        total_due=Decimal("1100.00"),
        principal_paid=Decimal("0.00"),
        interest_paid=Decimal("0.00"),
        total_paid=Decimal("0.00"),
        remaining_principal=Decimal("1000.00"),
        remaining_interest=Decimal("100.00"),
        remaining_amount=Decimal("1100.00"),
        due_date=datetime.utcnow(),
        status="PENDING"
    )
    
    account = CreditAccount(
        id=account_id,
        user_id=repayment.user_id,
        approved_limit=Decimal("5000.00"),
        outstanding_exposure=Decimal("1000.00"),
        status="ACTIVE"
    )
    
    session = MockSession(data={'repayment': repayment, 'account': account})
    uow = MockUOW(session)
    service = CreditService(uow)
    
    # Repay 150. Should cover 100 interest and 50 principal
    await service.allocate_repayment(repayment_id, Decimal("150.00"), "pay_123")
    
    assert repayment.interest_paid == Decimal("100.00")
    assert repayment.remaining_interest == Decimal("0.00")
    assert repayment.principal_paid == Decimal("50.00")
    assert repayment.remaining_principal == Decimal("950.00")
    assert repayment.remaining_amount == Decimal("950.00")
    assert repayment.status == "PARTIAL"
    
    # Account available credit should increase by 50, exposure decrease by 50
    assert account.available_credit == Decimal("4050.00")
    assert account.outstanding_exposure == Decimal("950.00")
    
    assert len(session.added) == 1
    ledger_entry = session.added[0]
    assert ledger_entry.amount == Decimal("150.00")
    assert ledger_entry.reference_id == "pay_123"

@pytest.mark.asyncio
async def test_allocate_repayment_full():
    account_id = uuid.uuid4()
    repayment_id = uuid.uuid4()
    
    repayment = Repayment(
        id=repayment_id,
        user_id=uuid.uuid4(),
        credit_account_id=account_id,
        withdrawal_id=uuid.uuid4(),
        principal_due=Decimal("1000.00"),
        interest_due=Decimal("100.00"),
        total_due=Decimal("1100.00"),
        principal_paid=Decimal("50.00"),
        interest_paid=Decimal("100.00"),
        total_paid=Decimal("150.00"),
        remaining_principal=Decimal("950.00"),
        remaining_interest=Decimal("0.00"),
        remaining_amount=Decimal("950.00"),
        due_date=datetime.utcnow(),
        status="PARTIAL"
    )
    
    account = CreditAccount(
        id=account_id,
        user_id=repayment.user_id,
        approved_limit=Decimal("5000.00"),
        outstanding_exposure=Decimal("950.00"),
        status="ACTIVE"
    )
    
    session = MockSession(data={'repayment': repayment, 'account': account})
    uow = MockUOW(session)
    service = CreditService(uow)
    
    # Repay remaining 950
    await service.allocate_repayment(repayment_id, Decimal("950.00"), "pay_456")
    
    assert repayment.interest_paid == Decimal("100.00")
    assert repayment.principal_paid == Decimal("1000.00")
    assert repayment.remaining_amount == Decimal("0.00")
    assert repayment.status == "PAID"
    
    assert account.available_credit == Decimal("5000.00")
    assert account.outstanding_exposure == Decimal("0.00")
