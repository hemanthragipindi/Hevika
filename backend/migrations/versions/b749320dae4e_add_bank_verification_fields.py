"""Add bank verification fields

Revision ID: b749320dae4e
Revises: b749320dae4d
Create Date: 2026-09-08 03:40:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.orm import Session


# revision identifiers, used by Alembic.
revision: str = 'b749320dae4e'
down_revision: Union[str, Sequence[str], None] = 'b749320dae4d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add new columns
    op.add_column('user_bank_accounts', sa.Column('verification_status', sa.String(), server_default='PENDING', nullable=False))
    op.add_column('user_bank_accounts', sa.Column('verification_provider_id', sa.String(), nullable=True))
    op.add_column('user_bank_accounts', sa.Column('verified_account_holder_name', sa.String(), nullable=True))
    op.add_column('user_bank_accounts', sa.Column('account_hash', sa.String(), nullable=True))
    
    # 2. Safely migrate existing data
    # We will assume that anything where is_verified=True was somehow verified earlier,
    # and mark them as VERIFIED.
    op.execute("UPDATE user_bank_accounts SET verification_status = 'VERIFIED' WHERE is_verified = TRUE")
    
    # 3. Drop old column
    op.drop_column('user_bank_accounts', 'is_verified')


def downgrade() -> None:
    op.add_column('user_bank_accounts', sa.Column('is_verified', sa.Boolean(), server_default=sa.text('FALSE'), nullable=False))
    
    op.execute("UPDATE user_bank_accounts SET is_verified = TRUE WHERE verification_status = 'VERIFIED'")
    
    op.drop_column('user_bank_accounts', 'account_hash')
    op.drop_column('user_bank_accounts', 'verified_account_holder_name')
    op.drop_column('user_bank_accounts', 'verification_provider_id')
    op.drop_column('user_bank_accounts', 'verification_status')
