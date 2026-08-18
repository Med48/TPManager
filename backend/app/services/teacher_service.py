from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List
from app.models.teacher_module import TeacherModule
from app.models.module import Module
from app.models.user import User


async def get_teacher_modules(db: AsyncSession, teacher_id: int, annee_universitaire: str) -> List[Module]:
    """Get all modules assigned to a teacher for a specific academic year"""
    query = (
        select(Module)
        .join(TeacherModule)
        .where(
            TeacherModule.user_id == teacher_id,
            TeacherModule.annee_universitaire == annee_universitaire
        )
        .options(
            selectinload(Module.semestre),
            selectinload(Module.filiere),
            selectinload(Module.groupes)
        )
    )

    result = await db.execute(query)
    return result.scalars().all()


async def get_teacher_assigned_modules_with_details(db: AsyncSession, teacher_id: int, annee_universitaire: str):
    """Get teacher's assigned modules with full details"""
    query = (
        select(TeacherModule, Module)
        .join(Module)
        .join(Module.semestre)
        .join(Module.filiere)
        .where(
            TeacherModule.user_id == teacher_id,
            TeacherModule.annee_universitaire == annee_universitaire
        )
        .options(
            selectinload(Module.semestre),
            selectinload(Module.filiere),
            selectinload(Module.groupes)
        )
    )

    result = await db.execute(query)
    return result.all()


async def is_teacher_assigned_to_module(db: AsyncSession, teacher_id: int, module_id: int, annee_universitaire: str) -> bool:
    """Check if a teacher is assigned to a specific module for the academic year"""
    query = select(TeacherModule).where(
        TeacherModule.user_id == teacher_id,
        TeacherModule.module_id == module_id,
        TeacherModule.annee_universitaire == annee_universitaire
    )

    result = await db.execute(query)
    return result.scalar_one_or_none() is not None