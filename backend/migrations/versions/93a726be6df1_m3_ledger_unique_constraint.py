"""M3 ledger unique constraint

Revision ID: 93a726be6df1
Revises: 09c9b2dd6baa
Create Date: 2026-09-02 18:20:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy import text


# revision identifiers, used by Alembic.
revision: str = '93a726be6df1'
down_revision: Union[str, None] = '09c9b2dd6baa'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # --- Check for existing duplicates before applying unique constraint ---
    conn = op.get_bind()
    res = conn.execute(text("SELECT reference_id, COUNT(*) FROM credit_ledger GROUP BY reference_id HAVING COUNT(*) > 1"))
    duplicates = res.fetchall()
    if duplicates:
        raise Exception(
            f"Cannot apply unique constraint: Found {len(duplicates)} duplicate reference_id values in credit_ledger. "
            f"Please resolve these duplicates manually before running this migration. Duplicates: {duplicates}"
        )

    op.create_unique_constraint('uq_credit_ledger_reference_id', 'credit_ledger', ['reference_id'])


def downgrade() -> None:
    op.drop_constraint('uq_credit_ledger_reference_id', 'credit_ledger', type_='unique')
