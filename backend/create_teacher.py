#!/usr/bin/env python3

import asyncio
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import settings
from app.core.security import get_password_hash
from app.models.user import User

async def create_teacher_user():
    """Create a teacher user for testing"""
    engine = create_async_engine(settings.database_url)
    AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with AsyncSessionLocal() as session:
        # Check if teacher already exists
        from sqlalchemy import select
        result = await session.execute(select(User).where(User.username == "teacher"))
        existing_teacher = result.scalar_one_or_none()

        if existing_teacher:
            print("❌ Teacher user already exists!")
            return

        # Create teacher user
        teacher_user = User(
            username="teacher",
            email="teacher@tpmanager.com",
            hashed_password=get_password_hash("teacher123"),
            first_name="Marie",
            last_name="Dubois",
            is_admin=False,
            is_active=True,
            department="Informatique",
            speciality="Développement Web"
        )

        session.add(teacher_user)
        await session.commit()
        await session.refresh(teacher_user)

        print("✅ Teacher user created successfully!")
        print(f"   Username: teacher")
        print(f"   Password: teacher123")
        print(f"   Email: teacher@tpmanager.com")
        print(f"   Name: Marie Dubois")
        print(f"   Role: Teacher (is_admin: False)")

    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(create_teacher_user())