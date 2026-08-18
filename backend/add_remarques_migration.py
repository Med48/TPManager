#!/usr/bin/env python3

import asyncio
import asyncpg
from sqlalchemy import text
from app.core.database import engine

async def add_remarques_column():
    """Add remarques column to etudiants table"""

    async with engine.begin() as conn:
        try:
            # Check if column already exists
            result = await conn.execute(text("""
                SELECT column_name
                FROM information_schema.columns
                WHERE table_name = 'etudiants' AND column_name = 'remarques'
            """))

            existing_column = result.fetchone()

            if existing_column:
                print("✅ Column 'remarques' already exists in 'etudiants' table")
                return

            # Add the remarques column
            await conn.execute(text("""
                ALTER TABLE etudiants
                ADD COLUMN remarques TEXT
            """))

            print("✅ Successfully added 'remarques' column to 'etudiants' table")

        except Exception as e:
            print(f"❌ Error adding remarques column: {str(e)}")
            raise

if __name__ == "__main__":
    asyncio.run(add_remarques_column())