"""Update groups to be semester-based

Revision ID: 2024_09_22_semester_groups
Revises: ab4b0e27c527
Create Date: 2024-09-22 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '2024_09_22_semester_groups'
down_revision = 'ab4b0e27c527'
branch_labels = None
depends_on = None


def upgrade():
    # Add new columns first
    op.add_column('groupes', sa.Column('semestre_id', sa.Integer(), nullable=True))
    op.add_column('groupes', sa.Column('annee_universitaire', sa.String(length=9), nullable=True))
    op.add_column('groupes', sa.Column('salle_principale', sa.String(length=50), nullable=True))

    # Create foreign key constraint for semestre_id
    op.create_foreign_key('fk_groupes_semestre_id', 'groupes', 'semestres', ['semestre_id'], ['id'])

    # Migrate existing data: set semestre_id based on module's semestre_id
    # This query updates groups to use the semestre_id from their associated module
    op.execute("""
        UPDATE groupes
        SET semestre_id = modules.semestre_id,
            annee_universitaire = '2024-2025',
            salle_principale = salle_tp
        FROM modules
        WHERE groupes.module_id = modules.id
    """)

    # Now make the new columns non-nullable
    op.alter_column('groupes', 'semestre_id', nullable=False)
    op.alter_column('groupes', 'annee_universitaire', nullable=False)

    # Drop old columns and constraints
    op.drop_constraint('groupes_module_id_fkey', 'groupes', type_='foreignkey')
    op.drop_column('groupes', 'module_id')
    op.drop_column('groupes', 'salle_tp')
    op.drop_column('groupes', 'horaire')


def downgrade():
    # Add back old columns
    op.add_column('groupes', sa.Column('module_id', sa.INTEGER(), autoincrement=False, nullable=True))
    op.add_column('groupes', sa.Column('salle_tp', sa.VARCHAR(length=50), autoincrement=False, nullable=True))
    op.add_column('groupes', sa.Column('horaire', sa.TIME(), autoincrement=False, nullable=True))

    # Migrate data back (this is approximate - we'll assign to first module of the semester)
    op.execute("""
        UPDATE groupes
        SET module_id = (
            SELECT id FROM modules
            WHERE modules.semestre_id = groupes.semestre_id
            LIMIT 1
        ),
        salle_tp = salle_principale
    """)

    # Make module_id non-nullable and add foreign key
    op.alter_column('groupes', 'module_id', nullable=False)
    op.create_foreign_key('groupes_module_id_fkey', 'groupes', 'modules', ['module_id'], ['id'])

    # Drop new columns and constraints
    op.drop_constraint('fk_groupes_semestre_id', 'groupes', type_='foreignkey')
    op.drop_column('groupes', 'semestre_id')
    op.drop_column('groupes', 'annee_universitaire')
    op.drop_column('groupes', 'salle_principale')