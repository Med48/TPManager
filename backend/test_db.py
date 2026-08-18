import asyncio
from app.core.database import get_db
from app.models.groupe import Groupe
from sqlalchemy import text

async def test_database():
    try:
        # Test basic database connection
        db = get_db().__anext__()
        db_session = await db

        # Test if groupe_semestres table exists
        result = await db_session.execute(text("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'groupe_semestres')"))
        table_exists = result.scalar()
        print(f"groupe_semestres table exists: {table_exists}")

        # Test basic query
        result = await db_session.execute(text("SELECT COUNT(*) FROM groupes"))
        count = result.scalar()
        print(f"Number of groups in database: {count}")

        await db_session.close()
        print("Database connection test successful")

    except Exception as e:
        print(f"Database error: {e}")

if __name__ == "__main__":
    asyncio.run(test_database())