"""make groupe_id nullable

Revision ID: make_groupe_id_nullable
Revises: add_groupe_semestre_many_to_many
Create Date: 2024-11-04

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'make_groupe_id_nullable'
down_revision = 'add_groupe_semestre_many_to_many'
branch_labels = None
depends_on = None


def upgrade():
    # Make groupe_id nullable in etudiants table
    op.alter_column('etudiants', 'groupe_id',
                    existing_type=sa.Integer(),
                    nullable=True)


def downgrade():
    # Make groupe_id not nullable again (revert)
    op.alter_column('etudiants', 'groupe_id',
                    existing_type=sa.Integer(),
                    nullable=False)
