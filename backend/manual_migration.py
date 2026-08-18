#!/usr/bin/env python3
"""Manually run the database migration"""

import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def run_migration():
    # Database connection parameters - use Docker service name with correct credentials
    DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://tpmanager:tpmanager123@postgres:5432/tpmanager_db")

    # Parse the DATABASE_URL to get connection parameters
    if DATABASE_URL.startswith("postgresql://"):
        # Remove postgresql:// prefix
        url = DATABASE_URL[13:]
        # Parse user:password@host:port/database
        auth_host, database = url.split('/')
        if '@' in auth_host:
            auth, host_port = auth_host.split('@')
            user, password = auth.split(':') if ':' in auth else (auth, '')
        else:
            host_port = auth_host
            user, password = 'postgres', 'postgres'

        if ':' in host_port:
            host, port = host_port.split(':')
            port = int(port)
        else:
            host, port = host_port, 5432
    else:
        host, port, user, password, database = 'postgres', 5432, 'postgres', 'postgres', 'tpmanager_db'

    print(f"Connecting to database: {host}:{port}/{database} as {user}")

    try:
        # Connect to the database
        conn = await asyncpg.connect(
            host=host,
            port=port,
            user=user,
            password=password,
            database=database
        )

        print("Connected to database successfully!")

        # Run migration SQL
        migration_sql = """
        -- Add new columns first
        ALTER TABLE groupes ADD COLUMN IF NOT EXISTS semestre_id INTEGER;
        ALTER TABLE groupes ADD COLUMN IF NOT EXISTS annee_universitaire VARCHAR(9);
        ALTER TABLE groupes ADD COLUMN IF NOT EXISTS salle_principale VARCHAR(50);

        -- Migrate existing data: set semestre_id based on module's semestre_id
        UPDATE groupes
        SET semestre_id = modules.semestre_id,
            annee_universitaire = '2024-2025',
            salle_principale = salle_tp
        FROM modules
        WHERE groupes.module_id = modules.id
        AND groupes.semestre_id IS NULL;

        -- Add foreign key constraint for semestre_id
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM pg_constraint
                WHERE conname = 'fk_groupes_semestre_id'
            ) THEN
                ALTER TABLE groupes
                ADD CONSTRAINT fk_groupes_semestre_id
                FOREIGN KEY (semestre_id) REFERENCES semestres(id);
            END IF;
        END $$;

        -- Make the new columns non-nullable (only if they have data)
        ALTER TABLE groupes ALTER COLUMN semestre_id SET NOT NULL;
        ALTER TABLE groupes ALTER COLUMN annee_universitaire SET NOT NULL;

        -- Drop old columns and constraints (only if new columns exist and have data)
        DO $$
        BEGIN
            -- Drop foreign key constraint if it exists
            IF EXISTS (
                SELECT 1 FROM pg_constraint
                WHERE conname = 'groupes_module_id_fkey'
            ) THEN
                ALTER TABLE groupes DROP CONSTRAINT groupes_module_id_fkey;
            END IF;
        END $$;

        ALTER TABLE groupes DROP COLUMN IF EXISTS module_id;
        ALTER TABLE groupes DROP COLUMN IF EXISTS salle_tp;
        ALTER TABLE groupes DROP COLUMN IF EXISTS horaire;
        """

        # Execute the migration
        await conn.execute(migration_sql)
        print("Migration executed successfully!")

        # Update alembic version table
        await conn.execute("""
            INSERT INTO alembic_version (version_num)
            VALUES ('2024_09_22_semester_groups')
            ON CONFLICT (version_num) DO NOTHING;
        """)
        print("Alembic version updated!")

    except Exception as e:
        print(f"Error during migration: {e}")
        raise
    finally:
        if 'conn' in locals():
            await conn.close()
            print("Database connection closed.")

if __name__ == "__main__":
    asyncio.run(run_migration())