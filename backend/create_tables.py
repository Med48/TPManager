#!/usr/bin/env python3

import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from app.core.config import settings
from app.core.database import Base

# Import all models to register them
from app.models import *

async def create_tables():
    """Create all database tables"""
    engine = create_async_engine(settings.database_url)

    async with engine.begin() as conn:
        # Drop all tables first (for clean setup)
        await conn.run_sync(Base.metadata.drop_all)
        # Create all tables
        await conn.run_sync(Base.metadata.create_all)

    await engine.dispose()
    print("✅ Database tables created successfully!")

if __name__ == "__main__":
    asyncio.run(create_tables())