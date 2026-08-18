#!/usr/bin/env python3

import asyncio
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import settings
from app.core.security import get_password_hash
from app.models.user import User

async def create_admin_user():
    """Create an admin user for testing"""
    engine = create_async_engine(settings.database_url)
    AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with AsyncSessionLocal() as session:
        # Check if admin already exists
        from sqlalchemy import select
        result = await session.execute(select(User).where(User.username == "admin"))
        existing_admin = result.scalar_one_or_none()

        if existing_admin:
            print("❌ Admin user already exists!")
            return

        # Create admin user
        admin_user = User(
            username="admin",
            email="admin@tpmanager.com",
            hashed_password=get_password_hash("admin123"),
            first_name="Admin",
            last_name="TPManager",
            is_admin=True,
            is_active=True,
            department="Administration",
            speciality="System Administration"
        )

        session.add(admin_user)
        await session.commit()
        await session.refresh(admin_user)

        print("✅ Admin user created successfully!")
        print(f"   Username: admin")
        print(f"   Password: admin123")
        print(f"   Email: admin@tpmanager.com")

    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(create_admin_user())