"""Add razorpay_fund_account_id to UserBankAccount

Revision ID: b749320dae4d
Revises: a154b9da8512
Create Date: 2026-09-08 03:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b749320dae4d'
down_revision: Union[str, Sequence[str], None] = 'a154b9da8512'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('user_bank_accounts', sa.Column('razorpay_fund_account_id', sa.String(), nullable=True))


def downgrade() -> None:
    op.drop_column('user_bank_accounts', 'razorpay_fund_account_id')
