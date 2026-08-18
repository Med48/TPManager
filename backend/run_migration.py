#!/usr/bin/env python3
"""Run the database migration"""

from alembic.config import Config
from alembic import command
import os

def run_migration():
    # Get the directory where this script is located
    script_dir = os.path.dirname(os.path.abspath(__file__))

    # Create Alembic configuration
    alembic_cfg = Config(os.path.join(script_dir, "alembic.ini"))

    # Run the migration
    command.upgrade(alembic_cfg, "head")
    print("Migration completed successfully!")

if __name__ == "__main__":
    run_migration()