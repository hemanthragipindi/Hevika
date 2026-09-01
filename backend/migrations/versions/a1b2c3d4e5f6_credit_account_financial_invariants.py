"""Add credit account check constraints for financial invariants

Revision ID: a1b2c3d4e5f6
Revises: fa428037cbde
Create Date: 2026-09-01

Enforces at the database level:
  - outstanding_exposure >= 0
  - outstanding_exposure <= approved_limit  (available_credit >= 0)
These constraints protect against race conditions and any application-layer bugs
that could leave the ledger in a financially impossible state.

Also adds a unique constraint on credit_ledger.reference_id for idempotency.
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers
revision = 'a1b2c3d4e5f6'
down_revision = 'da8317f4150b'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Invariant 1: outstanding_exposure must be non-negative
    op.create_check_constraint(
        "ck_credit_accounts_outstanding_non_negative",
        "credit_accounts",
        "outstanding_exposure >= 0"
    )
    
    # Invariant 2: outstanding_exposure must never exceed approved_limit
    # This guarantees available_credit = approved_limit - outstanding_exposure >= 0
    op.create_check_constraint(
        "ck_credit_accounts_outstanding_within_limit",
        "credit_accounts",
        "outstanding_exposure <= approved_limit"
    )
    
    # Idempotency: each reference_id in the credit ledger must appear only once per account
    op.create_unique_constraint(
        "uq_credit_ledger_account_reference",
        "credit_ledger",
        ["credit_account_id", "reference_id"]
    )


def downgrade() -> None:
    op.drop_constraint("uq_credit_ledger_account_reference", "credit_ledger", type_="unique")
    op.drop_constraint("ck_credit_accounts_outstanding_within_limit", "credit_accounts", type_="check")
    op.drop_constraint("ck_credit_accounts_outstanding_non_negative", "credit_accounts", type_="check")
