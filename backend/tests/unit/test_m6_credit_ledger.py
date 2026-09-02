import pytest
from decimal import Decimal
from app.modules.credit.model import CreditAccount, CreditLedgerEntry

def test_credit_account_math():
    account = CreditAccount(
        approved_limit=Decimal("10000.00"),
        outstanding_exposure=Decimal("0.00"),
        status="ACTIVE"
    )
    
    # Simulate a withdrawal of 4000
    withdrawal_amount = Decimal("4000.00")
    assert account.available_credit >= withdrawal_amount
    account.outstanding_exposure += withdrawal_amount
    
    assert account.available_credit == Decimal("6000.00")
    assert account.outstanding_exposure == Decimal("4000.00")
    
    # Simulate a partial repayment of 1500
    repayment_amount = Decimal("1500.00")
    assert account.outstanding_exposure >= repayment_amount
    account.outstanding_exposure -= repayment_amount
    
    assert account.available_credit == Decimal("7500.00")
    assert account.outstanding_exposure == Decimal("2500.00")

def test_credit_account_excess_repayment():
    account = CreditAccount(
        approved_limit=Decimal("10000.00"),
        outstanding_exposure=Decimal("2000.00"),
        status="ACTIVE"
    )
    
    # User attempts to repay 3000 (1000 excess)
    # The repayment service handles this, but let's test the math validation
    repayment_amount = Decimal("3000.00")
    
    # Expected business logic: we only apply up to the outstanding exposure
    applied_amount = min(repayment_amount, account.outstanding_exposure)
    excess_amount = repayment_amount - applied_amount
    
    account.outstanding_exposure -= applied_amount
    
    assert applied_amount == Decimal("2000.00")
    assert excess_amount == Decimal("1000.00")
    assert account.outstanding_exposure == Decimal("0.00")
    assert account.available_credit == Decimal("10000.00")
