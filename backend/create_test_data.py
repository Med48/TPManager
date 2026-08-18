#!/usr/bin/env python3

import asyncio
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
from app.core.config import settings
from app.models.user import User
from app.models.filiere import Filiere
from app.models.semestre import Semestre
from app.models.module import Module
from app.models.groupe import Groupe
from app.models.teacher_module import TeacherModule

async def create_test_data():
    """Create test academic structure and assign teacher to modules"""
    engine = create_async_engine(settings.database_url)
    AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with AsyncSessionLocal() as session:
        # Get or create Filière Informatique
        result = await session.execute(select(Filiere).where(Filiere.code == "INFO"))
        filiere = result.scalar_one_or_none()

        if not filiere:
            filiere = Filiere(
                nom="Informatique",
                code="INFO",
                description="Filière Informatique et Développement"
            )
            session.add(filiere)
            await session.commit()
            await session.refresh(filiere)
            print("✅ Created Filière: Informatique")

        # Get or create Semestre S1
        result = await session.execute(select(Semestre).where(
            Semestre.filiere_id == filiere.id,
            Semestre.numero == 1
        ))
        semestre_s1 = result.scalar_one_or_none()

        if not semestre_s1:
            semestre_s1 = Semestre(
                nom="Semestre 1",
                numero=1,
                filiere_id=filiere.id
            )
            session.add(semestre_s1)
            await session.commit()
            await session.refresh(semestre_s1)
            print("✅ Created Semestre: S1")

        # Get or create Semestre S2
        result = await session.execute(select(Semestre).where(
            Semestre.filiere_id == filiere.id,
            Semestre.numero == 2
        ))
        semestre_s2 = result.scalar_one_or_none()

        if not semestre_s2:
            semestre_s2 = Semestre(
                nom="Semestre 2",
                numero=2,
                filiere_id=filiere.id
            )
            session.add(semestre_s2)
            await session.commit()
            await session.refresh(semestre_s2)
            print("✅ Created Semestre: S2")

        # Create modules for S1
        modules_s1 = [
            {"nom": "Programmation C", "code": "PROG_C", "credits": 5, "coefficient": 2.0, "nombre_seances_tp": 12},
            {"nom": "Mathématiques", "code": "MATH", "credits": 4, "coefficient": 1.5, "nombre_seances_tp": 8},
            {"nom": "Anglais", "code": "ANG", "credits": 2, "coefficient": 1.0, "nombre_seances_tp": 6}
        ]

        created_modules = []
        for module_data in modules_s1:
            result = await session.execute(select(Module).where(Module.code == module_data["code"]))
            module = result.scalar_one_or_none()

            if not module:
                module = Module(
                    nom=module_data["nom"],
                    code=module_data["code"],
                    credits=module_data["credits"],
                    coefficient=module_data["coefficient"],
                    nombre_seances_tp=module_data["nombre_seances_tp"],
                    semestre_id=semestre_s1.id,
                    filiere_id=filiere.id
                )
                session.add(module)
                created_modules.append(module)

        # Create modules for S2
        modules_s2 = [
            {"nom": "Base de Données", "code": "BDD", "credits": 5, "coefficient": 2.0, "nombre_seances_tp": 12},
            {"nom": "Développement Web", "code": "WEB", "credits": 4, "coefficient": 1.5, "nombre_seances_tp": 10}
        ]

        for module_data in modules_s2:
            result = await session.execute(select(Module).where(Module.code == module_data["code"]))
            module = result.scalar_one_or_none()

            if not module:
                module = Module(
                    nom=module_data["nom"],
                    code=module_data["code"],
                    credits=module_data["credits"],
                    coefficient=module_data["coefficient"],
                    nombre_seances_tp=module_data["nombre_seances_tp"],
                    semestre_id=semestre_s2.id,
                    filiere_id=filiere.id
                )
                session.add(module)
                created_modules.append(module)

        await session.commit()
        print("✅ Created modules for S1 and S2")

        # Get teacher user
        result = await session.execute(select(User).where(User.username == "teacher"))
        teacher = result.scalar_one_or_none()

        if not teacher:
            print("❌ Teacher user not found. Please run create_teacher.py first")
            return

        # Assign teacher to specific modules (Programmation C and Base de Données)
        modules_to_assign = ["PROG_C", "BDD"]

        for module_code in modules_to_assign:
            result = await session.execute(select(Module).where(Module.code == module_code))
            module = result.scalar_one_or_none()

            if module:
                # Check if assignment already exists
                result = await session.execute(select(TeacherModule).where(
                    TeacherModule.user_id == teacher.id,
                    TeacherModule.module_id == module.id,
                    TeacherModule.annee_universitaire == "2024-2025"
                ))
                existing = result.scalar_one_or_none()

                if not existing:
                    teacher_module = TeacherModule(
                        user_id=teacher.id,
                        module_id=module.id,
                        annee_universitaire="2024-2025"
                    )
                    session.add(teacher_module)
                    print(f"✅ Assigned teacher to module: {module.nom}")

        await session.commit()
        print("✅ Teacher assignments completed!")
        print(f"Teacher '{teacher.first_name} {teacher.last_name}' is now assigned to:")
        print(f"   - Programmation C (S1)")
        print(f"   - Base de Données (S2)")
        print(f"   Academic Year: 2024-2025")

    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(create_test_data())