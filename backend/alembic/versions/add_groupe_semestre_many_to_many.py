"""Add many-to-many relationship between groups and semesters

Revision ID: add_groupe_semestre_many_to_many
Revises: 2024_09_22_semester_groups
Create Date: 2024-10-01 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'add_groupe_semestre_many_to_many'
down_revision = '2024_09_22_semester_groups'
branch_labels = None
depends_on = None


def upgrade():
    # Create the association table for many-to-many relationship
    op.create_table('groupe_semestres',
        sa.Column('groupe_id', sa.Integer(), nullable=False),
        sa.Column('semestre_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['groupe_id'], ['groupes.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['semestre_id'], ['semestres.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('groupe_id', 'semestre_id')
    )

    # Migrate existing data from the old one-to-many relationship
    op.execute("""
        INSERT INTO groupe_semestres (groupe_id, semestre_id)
        SELECT id, semestre_id FROM groupes WHERE semestre_id IS NOT NULL
    """)

    # Drop the old foreign key constraint and column
    op.drop_constraint('fk_groupes_semestre_id', 'groupes', type_='foreignkey')
    op.drop_column('groupes', 'semestre_id')


def downgrade():
    # Add back the old semestre_id column
    op.add_column('groupes', sa.Column('semestre_id', sa.Integer(), nullable=True))

    # Migrate data back (take the first semester for each group)
    op.execute("""
        UPDATE groupes
        SET semestre_id = (
            SELECT semestre_id
            FROM groupe_semestres
            WHERE groupe_semestres.groupe_id = groupes.id
            LIMIT 1
        )
    """)

    # Make the column non-nullable and add foreign key
    op.alter_column('groupes', 'semestre_id', nullable=False)
    op.create_foreign_key('fk_groupes_semestre_id', 'groupes', 'semestres', ['semestre_id'], ['id'])

    # Drop the association table
    op.drop_table('groupe_semestres')