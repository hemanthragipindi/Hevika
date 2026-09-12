"""add manual repayment

Revision ID: b88d68ee8274
Revises: a87d68ee8273
Create Date: 2026-09-12 21:52:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'b88d68ee8274'
down_revision: Union[str, Sequence[str], None] = 'a87d68ee8273'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # create platform_payment_settings
    op.create_table('platform_payment_settings',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('bank_details', sa.String(), nullable=True),
        sa.Column('upi_id', sa.String(), nullable=True),
        sa.Column('upi_qr_document_id', sa.String(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    
    # modify credit_repayments
    op.add_column('credit_repayments', sa.Column('payment_reference_id', sa.String(), nullable=True))
    op.add_column('credit_repayments', sa.Column('payment_screenshot_key', sa.String(), nullable=True))
    op.drop_column('credit_repayments', 'razorpay_order_id')
    op.drop_column('credit_repayments', 'razorpay_payment_id')


def downgrade() -> None:
    op.add_column('credit_repayments', sa.Column('razorpay_payment_id', sa.String(), nullable=True))
    op.add_column('credit_repayments', sa.Column('razorpay_order_id', sa.String(), nullable=True))
    op.drop_column('credit_repayments', 'payment_screenshot_key')
    op.drop_column('credit_repayments', 'payment_reference_id')
    
    op.drop_table('platform_payment_settings')
