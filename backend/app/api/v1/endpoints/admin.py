from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Request
from fastapi.exceptions import RequestValidationError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List
from openpyxl import load_workbook
import io
import json
from datetime import datetime, date

from app.core.database import get_db
from app.core.deps import get_current_admin_user
from app.models.user import User
from app.models.filiere import Filiere
from app.models.semestre import Semestre
from app.models.module import Module
from app.models.teacher_module import TeacherModule
from app.models.groupe import Groupe, groupe_semestres
from app.models.etudiant import Etudiant
from app.models.presence import Presence
from app.models.note import Note
from app.schemas.user import User as UserSchema, UserCreate, UserUpdate
from app.schemas.filiere import Filiere as FiliereSchema, FiliereCreate, FiliereUpdate
from app.schemas.semestre import Semestre as SemestreSchema, SemestreCreate, SemestreUpdate
from app.schemas.module import Module as ModuleSchema, ModuleCreate, ModuleUpdate
from app.schemas.teacher_module import TeacherModule as TeacherModuleSchema, TeacherModuleCreate
from app.schemas.groupe import Groupe as GroupeSchema, GroupeCreate, GroupeUpdate
from app.schemas.etudiant import Etudiant as EtudiantSchema, EtudiantCreate, EtudiantUpdate

router = APIRouter()


@router.get("/dashboard")
async def admin_dashboard(
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    # Get basic statistics
    from sqlalchemy import func

    users_result = await db.execute(select(func.count(User.id)))
    users_count = users_result.scalar()

    filieres_result = await db.execute(select(func.count(Filiere.id)))
    filieres_count = filieres_result.scalar()

    modules_result = await db.execute(select(func.count(Module.id)))
    modules_count = modules_result.scalar()

    return {
        "message": f"Welcome {current_user.first_name}",
        "stats": {
            "users_count": users_count or 0,
            "filieres_count": filieres_count or 0,
            "modules_count": modules_count or 0
        }
    }


@router.get("/users", response_model=List[UserSchema])
async def list_users(
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(User))
    users = result.scalars().all()
    return users


@router.post("/users", response_model=UserSchema)
async def create_user(
    user_data: UserCreate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    # Check if username already exists
    result = await db.execute(select(User).where(User.username == user_data.username))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered"
        )

    # Check if email already exists
    result = await db.execute(select(User).where(User.email == user_data.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    from app.core.security import get_password_hash

    # Create new user
    db_user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        phone=user_data.phone,
        is_admin=user_data.is_admin,
        is_active=user_data.is_active,
        department=user_data.department,
        speciality=user_data.speciality
    )

    db.add(db_user)
    await db.commit()
    await db.refresh(db_user)

    return db_user


@router.get("/users/{user_id}", response_model=UserSchema)
async def get_user(
    user_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get a specific user"""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    return user


@router.put("/users/{user_id}", response_model=UserSchema)
async def update_user(
    user_id: int,
    user_data: UserUpdate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a user"""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    # Check if username already exists (if being updated)
    if user_data.username and user_data.username != user.username:
        result = await db.execute(
            select(User).where(
                User.username == user_data.username,
                User.id != user_id
            )
        )
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already exists"
            )

    # Check if email already exists (if being updated)
    if user_data.email and user_data.email != user.email:
        result = await db.execute(
            select(User).where(
                User.email == user_data.email,
                User.id != user_id
            )
        )
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already exists"
            )

    # Update user fields
    update_data = user_data.model_dump(exclude_unset=True)

    # Handle password update separately
    if update_data.get('password'):
        from app.core.security import get_password_hash
        update_data['hashed_password'] = get_password_hash(update_data.pop('password'))

    for field, value in update_data.items():
        setattr(user, field, value)

    await db.commit()
    await db.refresh(user)

    return user


@router.delete("/users/{user_id}")
async def delete_user(
    user_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a user"""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    # Prevent deleting self
    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own account"
        )

    await db.delete(user)
    await db.commit()

    return {"message": "User deleted successfully"}


# Filière Management
@router.get("/filieres", response_model=List[FiliereSchema])
async def list_filieres(
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all filières with statistics"""
    result = await db.execute(select(Filiere))
    filieres = result.scalars().all()
    return filieres


@router.post("/filieres", response_model=FiliereSchema)
async def create_filiere(
    filiere_data: FiliereCreate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new filière"""
    # Check if code already exists
    result = await db.execute(select(Filiere).where(Filiere.code == filiere_data.code))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Filière code already exists"
        )

    # Create new filière
    db_filiere = Filiere(**filiere_data.model_dump())
    db.add(db_filiere)
    await db.commit()
    await db.refresh(db_filiere)

    return db_filiere


@router.get("/filieres/{filiere_id}", response_model=FiliereSchema)
async def get_filiere(
    filiere_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get a specific filière by ID"""
    result = await db.execute(select(Filiere).where(Filiere.id == filiere_id))
    filiere = result.scalar_one_or_none()

    if not filiere:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Filière not found"
        )

    return filiere


@router.put("/filieres/{filiere_id}", response_model=FiliereSchema)
async def update_filiere(
    filiere_id: int,
    filiere_data: FiliereUpdate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a filière"""
    result = await db.execute(select(Filiere).where(Filiere.id == filiere_id))
    filiere = result.scalar_one_or_none()

    if not filiere:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Filière not found"
        )

    # Check if new code conflicts with existing one
    if filiere_data.code and filiere_data.code != filiere.code:
        result = await db.execute(select(Filiere).where(Filiere.code == filiere_data.code))
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Filière code already exists"
            )

    # Update fields
    update_data = filiere_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(filiere, field, value)

    await db.commit()
    await db.refresh(filiere)

    return filiere


@router.delete("/filieres/{filiere_id}")
async def delete_filiere(
    filiere_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a filière"""
    result = await db.execute(select(Filiere).where(Filiere.id == filiere_id))
    filiere = result.scalar_one_or_none()

    if not filiere:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Filière not found"
        )

    # Check if filière has semestres
    result = await db.execute(select(Semestre).where(Semestre.filiere_id == filiere_id))
    semestres = result.scalars().all()
    if semestres:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete filière: it has associated semestres"
        )

    await db.delete(filiere)
    await db.commit()

    return {"message": "Filière deleted successfully"}


# Semestre Management
@router.get("/semestres", response_model=List[SemestreSchema])
async def list_semestres(
    filiere_id: int = None,  # Optional filter by filiere
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all semestres, optionally filtered by filière"""
    if filiere_id:
        # Get semestres for specific filière
        query = (
            select(Semestre)
            .where(Semestre.filiere_id == filiere_id)
            .order_by(Semestre.numero)
        )
    else:
        # Get all semestres
        query = select(Semestre).order_by(Semestre.filiere_id, Semestre.numero)

    result = await db.execute(query)
    semestres = result.scalars().all()
    return semestres


@router.post("/semestres", response_model=SemestreSchema)
async def create_semestre(
    semestre_data: SemestreCreate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new semestre"""
    # Check if filière exists
    result = await db.execute(select(Filiere).where(Filiere.id == semestre_data.filiere_id))
    if not result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Filière not found"
        )

    # Check if semestre numero already exists for this filière
    result = await db.execute(
        select(Semestre).where(
            Semestre.filiere_id == semestre_data.filiere_id,
            Semestre.numero == semestre_data.numero
        )
    )
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Semestre number already exists for this filière"
        )

    # Create new semestre
    db_semestre = Semestre(**semestre_data.model_dump())
    db.add(db_semestre)
    await db.commit()
    await db.refresh(db_semestre)

    return db_semestre


@router.get("/semestres/{semestre_id}", response_model=SemestreSchema)
async def get_semestre(
    semestre_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get a specific semestre by ID"""
    result = await db.execute(select(Semestre).where(Semestre.id == semestre_id))
    semestre = result.scalar_one_or_none()

    if not semestre:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Semestre not found"
        )

    return semestre


@router.put("/semestres/{semestre_id}", response_model=SemestreSchema)
async def update_semestre(
    semestre_id: int,
    semestre_data: SemestreUpdate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a semestre"""
    result = await db.execute(select(Semestre).where(Semestre.id == semestre_id))
    semestre = result.scalar_one_or_none()

    if not semestre:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Semestre not found"
        )

    # Check if new numero conflicts with existing one (if numero is being changed)
    if semestre_data.numero and semestre_data.numero != semestre.numero:
        filiere_id = semestre_data.filiere_id or semestre.filiere_id
        result = await db.execute(
            select(Semestre).where(
                Semestre.filiere_id == filiere_id,
                Semestre.numero == semestre_data.numero,
                Semestre.id != semestre_id
            )
        )
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Semestre number already exists for this filière"
            )

    # Update fields
    update_data = semestre_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(semestre, field, value)

    await db.commit()
    await db.refresh(semestre)

    return semestre


@router.delete("/semestres/{semestre_id}")
async def delete_semestre(
    semestre_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a semestre"""
    result = await db.execute(select(Semestre).where(Semestre.id == semestre_id))
    semestre = result.scalar_one_or_none()

    if not semestre:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Semestre not found"
        )

    # Check if semestre has modules
    result = await db.execute(select(Module).where(Module.semestre_id == semestre_id))
    modules = result.scalars().all()
    if modules:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete semestre: it has associated modules"
        )

    await db.delete(semestre)
    await db.commit()

    return {"message": "Semestre deleted successfully"}


# Module Management
@router.get("/modules", response_model=List[ModuleSchema])
async def list_modules(
    semestre_id: int = None,  # Optional filter by semestre
    filiere_id: int = None,   # Optional filter by filiere
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all modules, optionally filtered by semestre or filière"""
    query = select(Module)

    if semestre_id:
        query = query.where(Module.semestre_id == semestre_id)
    elif filiere_id:
        query = query.where(Module.filiere_id == filiere_id)

    query = query.order_by(Module.filiere_id, Module.semestre_id, Module.nom)

    result = await db.execute(query)
    modules = result.scalars().all()
    return modules


@router.post("/modules", response_model=ModuleSchema)
async def create_module(
    module_data: ModuleCreate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new module"""
    # Check if semestre exists
    result = await db.execute(select(Semestre).where(Semestre.id == module_data.semestre_id))
    if not result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Semestre not found"
        )

    # Check if filière exists
    result = await db.execute(select(Filiere).where(Filiere.id == module_data.filiere_id))
    if not result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Filière not found"
        )

    # Check if module code already exists
    result = await db.execute(select(Module).where(Module.code == module_data.code))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Module code already exists"
        )

    # Verify semestre belongs to the specified filière
    result = await db.execute(
        select(Semestre).where(
            Semestre.id == module_data.semestre_id,
            Semestre.filiere_id == module_data.filiere_id
        )
    )
    if not result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Semestre does not belong to the specified filière"
        )

    # Create new module
    db_module = Module(**module_data.model_dump())
    db.add(db_module)
    await db.commit()
    await db.refresh(db_module)

    return db_module


@router.get("/modules/{module_id}", response_model=ModuleSchema)
async def get_module(
    module_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get a specific module by ID"""
    result = await db.execute(select(Module).where(Module.id == module_id))
    module = result.scalar_one_or_none()

    if not module:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Module not found"
        )

    return module


@router.put("/modules/{module_id}", response_model=ModuleSchema)
async def update_module(
    module_id: int,
    module_data: ModuleUpdate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a module"""
    result = await db.execute(select(Module).where(Module.id == module_id))
    module = result.scalar_one_or_none()

    if not module:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Module not found"
        )

    # Check if new code conflicts with existing one
    if module_data.code and module_data.code != module.code:
        result = await db.execute(select(Module).where(Module.code == module_data.code))
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Module code already exists"
            )

    # Update fields
    update_data = module_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(module, field, value)

    await db.commit()
    await db.refresh(module)

    return module


@router.delete("/modules/{module_id}")
async def delete_module(
    module_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a module"""
    result = await db.execute(select(Module).where(Module.id == module_id))
    module = result.scalar_one_or_none()

    if not module:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Module not found"
        )

    # Check if module has groups
    from app.models.groupe import Groupe, groupe_semestres
    result = await db.execute(select(Groupe).where(Groupe.module_id == module_id))
    groupes = result.scalars().all()
    if groupes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete module: it has associated groups"
        )

    await db.delete(module)
    await db.commit()

    return {"message": "Module deleted successfully"}


# Teacher Management
@router.get("/teachers", response_model=List[UserSchema])
async def list_teachers(
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all teachers (users who are not admins and are active)"""
    query = select(User).where(User.is_admin == False, User.is_active == True)
    result = await db.execute(query)
    teachers = result.scalars().all()
    return teachers


# Teacher-Module Assignment Management
@router.get("/teacher-modules", response_model=List[TeacherModuleSchema])
async def list_teacher_module_assignments(
    teacher_id: int = None,
    module_id: int = None,
    annee_universitaire: str = None,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all teacher-module assignments with optional filters"""
    query = select(TeacherModule)

    if teacher_id:
        query = query.where(TeacherModule.user_id == teacher_id)
    if module_id:
        query = query.where(TeacherModule.module_id == module_id)
    if annee_universitaire:
        query = query.where(TeacherModule.annee_universitaire == annee_universitaire)

    query = query.order_by(TeacherModule.annee_universitaire.desc(), TeacherModule.created_at.desc())

    result = await db.execute(query)
    assignments = result.scalars().all()
    return assignments


@router.post("/teacher-modules", response_model=TeacherModuleSchema)
async def assign_teacher_to_module(
    assignment_data: TeacherModuleCreate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Assign a teacher to a module for a specific academic year"""
    # Check if teacher exists and is a teacher
    result = await db.execute(
        select(User).where(
            User.id == assignment_data.user_id,
            User.is_admin == False,
            User.is_active == True
        )
    )
    teacher = result.scalar_one_or_none()
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher not found or user is not a teacher"
        )

    # Check if module exists
    result = await db.execute(select(Module).where(Module.id == assignment_data.module_id))
    module = result.scalar_one_or_none()
    if not module:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Module not found"
        )

    # Check if assignment already exists
    result = await db.execute(
        select(TeacherModule).where(
            TeacherModule.user_id == assignment_data.user_id,
            TeacherModule.module_id == assignment_data.module_id,
            TeacherModule.annee_universitaire == assignment_data.annee_universitaire
        )
    )
    existing_assignment = result.scalar_one_or_none()
    if existing_assignment:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Teacher is already assigned to this module for this academic year"
        )

    # Create new assignment
    db_assignment = TeacherModule(**assignment_data.model_dump())
    db.add(db_assignment)
    await db.commit()
    await db.refresh(db_assignment)

    return db_assignment


@router.delete("/teacher-modules/{assignment_id}")
async def unassign_teacher_from_module(
    assignment_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Remove a teacher-module assignment"""
    result = await db.execute(select(TeacherModule).where(TeacherModule.id == assignment_id))
    assignment = result.scalar_one_or_none()

    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assignment not found"
        )

    await db.delete(assignment)
    await db.commit()

    return {"message": "Teacher-module assignment deleted successfully"}


# Groups Management
@router.get("/groupes", response_model=List[GroupeSchema])
async def list_groupes(
    semestre_id: int = None,
    filiere_id: int = None,
    annee_universitaire: str = None,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all groups, optionally filtered by semester, filiere, or academic year"""
    from sqlalchemy import func
    from app.models.etudiant import Etudiant

    # First get the groups with student counts
    if semestre_id:
        # Filter groups that include this semester
        query = (
            select(Groupe, func.count(Etudiant.id).label('student_count'))
            .options(selectinload(Groupe.semestres))
            .outerjoin(Etudiant, Groupe.id == Etudiant.groupe_id)
            .join(Groupe.semestres)
            .where(Semestre.id == semestre_id)
            .group_by(Groupe.id)
        )
    elif filiere_id:
        # Filter by filiere - need to join with semestres through the many-to-many relationship
        query = (
            select(Groupe, func.count(Etudiant.id).label('student_count'))
            .options(selectinload(Groupe.semestres))
            .outerjoin(Etudiant, Groupe.id == Etudiant.groupe_id)
            .join(Groupe.semestres)
            .where(Semestre.filiere_id == filiere_id)
            .group_by(Groupe.id)
        )
    else:
        # No joins needed for basic filtering
        query = (
            select(Groupe, func.count(Etudiant.id).label('student_count'))
            .options(selectinload(Groupe.semestres))
            .outerjoin(Etudiant, Groupe.id == Etudiant.groupe_id)
            .group_by(Groupe.id)
        )

    if annee_universitaire:
        query = query.where(Groupe.annee_universitaire == annee_universitaire)

    query = query.order_by(Groupe.annee_universitaire.desc(), Groupe.nom)

    result = await db.execute(query)
    rows = result.all()

    # Manually construct the response with proper data
    groupes_response = []
    for row in rows:
        groupe = row[0]  # The Groupe object
        student_count = row[1]  # The count

        # Get semester IDs from the loaded relationship
        semestre_ids = [s.id for s in groupe.semestres] if groupe.semestres else []

        # Create the response dict manually
        groupe_dict = {
            "id": groupe.id,
            "nom": groupe.nom,
            "code": groupe.code,
            "semestre_ids": semestre_ids,
            "enseignant_responsable_id": groupe.enseignant_responsable_id,
            "capacite_max": groupe.capacite_max,
            "salle_principale": groupe.salle_principale,
            "annee_universitaire": groupe.annee_universitaire,
            "nombre_etudiants": student_count,
            "created_at": groupe.created_at,
            "updated_at": groupe.updated_at
        }
        groupes_response.append(groupe_dict)

    return groupes_response


@router.post("/groupes", response_model=GroupeSchema)
async def create_groupe(
    groupe_data: GroupeCreate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new group"""
    # Check if all semesters exist
    if not groupe_data.semestre_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one semester must be selected"
        )

    semestres = []
    for semestre_id in groupe_data.semestre_ids:
        result = await db.execute(select(Semestre).where(Semestre.id == semestre_id))
        semestre = result.scalar_one_or_none()
        if not semestre:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Semester with ID {semestre_id} not found"
            )
        semestres.append(semestre)

    # Check if enseignant exists (if provided)
    if groupe_data.enseignant_responsable_id:
        result = await db.execute(
            select(User).where(
                User.id == groupe_data.enseignant_responsable_id,
                User.is_active == True
            )
        )
        if not result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Teacher not found"
            )

    # Check if group code already exists for any of these semesters and academic year (if provided)
    if groupe_data.code:
        for semestre_id in groupe_data.semestre_ids:
            # Need to check through the association table
            result = await db.execute(
                select(Groupe)
                .join(Groupe.semestres)
                .where(
                    Groupe.code == groupe_data.code,
                    Semestre.id == semestre_id,
                    Groupe.annee_universitaire == groupe_data.annee_universitaire
                )
            )
            existing_groupe = result.scalar_one_or_none()
            if existing_groupe:
                semestre_name = next(s.nom for s in semestres if s.id == semestre_id)
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Group code already exists for semester {semestre_name} and academic year {groupe_data.annee_universitaire}"
                )

    # Create new group (excluding semestre_ids from the data)
    groupe_dict = groupe_data.model_dump()
    del groupe_dict['semestre_ids']
    db_groupe = Groupe(**groupe_dict)

    # Add semesters to the group
    db_groupe.semestres = semestres

    db.add(db_groupe)
    await db.commit()
    await db.refresh(db_groupe)

    # Return manually constructed response (new groups have 0 students)
    return {
        "id": db_groupe.id,
        "nom": db_groupe.nom,
        "code": db_groupe.code,
        "semestre_ids": groupe_data.semestre_ids,
        "enseignant_responsable_id": db_groupe.enseignant_responsable_id,
        "capacite_max": db_groupe.capacite_max,
        "salle_principale": db_groupe.salle_principale,
        "annee_universitaire": db_groupe.annee_universitaire,
        "nombre_etudiants": 0,
        "created_at": db_groupe.created_at,
        "updated_at": db_groupe.updated_at
    }


@router.get("/groupes/{groupe_id}", response_model=GroupeSchema)
async def get_groupe(
    groupe_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get a specific group"""
    from sqlalchemy import func
    from app.models.etudiant import Etudiant

    # Get group with student count
    result = await db.execute(
        select(Groupe, func.count(Etudiant.id).label('student_count'))
        .options(selectinload(Groupe.semestres))
        .outerjoin(Etudiant, Groupe.id == Etudiant.groupe_id)
        .where(Groupe.id == groupe_id)
        .group_by(Groupe.id)
    )
    row = result.first()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    groupe = row[0]
    student_count = row[1]

    # Get semester IDs from the loaded relationship
    semestre_ids = [s.id for s in groupe.semestres] if groupe.semestres else []

    # Return manually constructed response
    return {
        "id": groupe.id,
        "nom": groupe.nom,
        "code": groupe.code,
        "semestre_ids": semestre_ids,
        "enseignant_responsable_id": groupe.enseignant_responsable_id,
        "capacite_max": groupe.capacite_max,
        "salle_principale": groupe.salle_principale,
        "annee_universitaire": groupe.annee_universitaire,
        "nombre_etudiants": student_count,
        "created_at": groupe.created_at,
        "updated_at": groupe.updated_at
    }


@router.put("/groupes/{groupe_id}", response_model=GroupeSchema)
async def update_groupe(
    groupe_id: int,
    groupe_data: GroupeUpdate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a group"""
    result = await db.execute(
        select(Groupe)
        .options(selectinload(Groupe.semestres))
        .where(Groupe.id == groupe_id)
    )
    groupe = result.scalar_one_or_none()

    if not groupe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    # Check if all semesters exist (if being updated)
    if groupe_data.semestre_ids is not None:
        if not groupe_data.semestre_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="At least one semester must be selected"
            )

        semestres = []
        for semestre_id in groupe_data.semestre_ids:
            result = await db.execute(select(Semestre).where(Semestre.id == semestre_id))
            semestre = result.scalar_one_or_none()
            if not semestre:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Semester with ID {semestre_id} not found"
                )
            semestres.append(semestre)

    # Check if enseignant exists (if being updated)
    if groupe_data.enseignant_responsable_id:
        result = await db.execute(
            select(User).where(
                User.id == groupe_data.enseignant_responsable_id,
                User.is_active == True
            )
        )
        if not result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Teacher not found"
            )

    # Check if group code already exists for any of the semesters and academic year (if being updated)
    if groupe_data.code and groupe_data.code != groupe.code:
        semestre_ids_to_check = groupe_data.semestre_ids if groupe_data.semestre_ids is not None else [s.id for s in groupe.semestres]
        annee_universitaire = groupe_data.annee_universitaire if groupe_data.annee_universitaire is not None else groupe.annee_universitaire

        for semestre_id in semestre_ids_to_check:
            result = await db.execute(
                select(Groupe)
                .join(Groupe.semestres)
                .where(
                    Groupe.code == groupe_data.code,
                    Semestre.id == semestre_id,
                    Groupe.annee_universitaire == annee_universitaire,
                    Groupe.id != groupe_id
                )
            )
            if result.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Group code already exists for a semester in the academic year {annee_universitaire}"
                )

    # Update group fields (excluding semestre_ids)
    update_data = groupe_data.model_dump(exclude_unset=True)
    if 'semestre_ids' in update_data:
        del update_data['semestre_ids']

    for field, value in update_data.items():
        setattr(groupe, field, value)

    # Update semesters relationship if provided
    if groupe_data.semestre_ids is not None:
        groupe.semestres = semestres
        updated_semestre_ids = groupe_data.semestre_ids
    else:
        # Keep existing semestre_ids
        updated_semestre_ids = [s.id for s in groupe.semestres] if groupe.semestres else []

    await db.commit()
    await db.refresh(groupe)

    # Get student count for the updated group
    from sqlalchemy import func
    from app.models.etudiant import Etudiant

    result = await db.execute(
        select(func.count(Etudiant.id))
        .where(Etudiant.groupe_id == groupe.id)
    )
    student_count = result.scalar()

    # Return manually constructed response
    return {
        "id": groupe.id,
        "nom": groupe.nom,
        "code": groupe.code,
        "semestre_ids": updated_semestre_ids,
        "enseignant_responsable_id": groupe.enseignant_responsable_id,
        "capacite_max": groupe.capacite_max,
        "salle_principale": groupe.salle_principale,
        "annee_universitaire": groupe.annee_universitaire,
        "nombre_etudiants": student_count,
        "created_at": groupe.created_at,
        "updated_at": groupe.updated_at
    }


@router.delete("/groupes/{groupe_id}")
async def delete_groupe(
    groupe_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a group"""
    result = await db.execute(select(Groupe).where(Groupe.id == groupe_id))
    groupe = result.scalar_one_or_none()

    if not groupe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    # Check if group has students
    from app.models.etudiant import Etudiant
    result = await db.execute(select(Etudiant).where(Etudiant.groupe_id == groupe_id))
    etudiants = result.scalars().all()
    if etudiants:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete group: it has associated students"
        )

    await db.delete(groupe)
    await db.commit()

    return {"message": "Group deleted successfully"}


# Students Management
@router.get("/etudiants", response_model=List[EtudiantSchema])
async def list_etudiants(
    groupe_id: int = None,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all students, optionally filtered by group"""
    query = select(Etudiant)

    if groupe_id:
        query = query.where(Etudiant.groupe_id == groupe_id)

    query = query.order_by(Etudiant.nom, Etudiant.prenom)

    result = await db.execute(query)
    etudiants = result.scalars().all()
    return etudiants


@router.post("/etudiants", response_model=EtudiantSchema)
async def create_etudiant(
    etudiant_data: EtudiantCreate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new student or reassign an existing student without a group"""
    # Check if group exists
    result = await db.execute(select(Groupe).where(Groupe.id == etudiant_data.groupe_id))
    groupe = result.scalar_one_or_none()
    if not groupe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    # Check if student with this numero_apogee already exists
    result = await db.execute(select(Etudiant).where(Etudiant.numero_apogee == etudiant_data.numero_apogee))
    existing_student = result.scalar_one_or_none()

    if existing_student:
        # If student exists but has no group, reassign them to the new group
        if existing_student.groupe_id is None:
            # Update the existing student with new data
            for field, value in etudiant_data.model_dump().items():
                setattr(existing_student, field, value)

            await db.commit()
            await db.refresh(existing_student)
            return existing_student
        else:
            # Student is already in another group
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Student with Apogee number {etudiant_data.numero_apogee} already exists in another group"
            )

    # Create new student
    db_etudiant = Etudiant(**etudiant_data.model_dump())
    db.add(db_etudiant)
    await db.commit()
    await db.refresh(db_etudiant)

    return db_etudiant


@router.get("/etudiants/{etudiant_id}", response_model=EtudiantSchema)
async def get_etudiant(
    etudiant_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get a specific student"""
    result = await db.execute(select(Etudiant).where(Etudiant.id == etudiant_id))
    etudiant = result.scalar_one_or_none()

    if not etudiant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )

    return etudiant


@router.put("/etudiants/{etudiant_id}", response_model=EtudiantSchema)
async def update_etudiant(
    etudiant_id: int,
    etudiant_data: EtudiantUpdate,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a student"""
    result = await db.execute(select(Etudiant).where(Etudiant.id == etudiant_id))
    etudiant = result.scalar_one_or_none()

    if not etudiant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )

    # Check if group exists (if being updated to a non-null value)
    update_dict = etudiant_data.model_dump(exclude_unset=True)
    if 'groupe_id' in update_dict and update_dict['groupe_id'] is not None:
        if update_dict['groupe_id'] != etudiant.groupe_id:
            result = await db.execute(select(Groupe).where(Groupe.id == update_dict['groupe_id']))
            if not result.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Group not found"
                )

    # Check if numero_apogee already exists (if being updated)
    if etudiant_data.numero_apogee and etudiant_data.numero_apogee != etudiant.numero_apogee:
        result = await db.execute(
            select(Etudiant).where(
                Etudiant.numero_apogee == etudiant_data.numero_apogee,
                Etudiant.id != etudiant_id
            )
        )
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Student number (numero_apogee) already exists"
            )

    # Update student
    for field, value in update_dict.items():
        setattr(etudiant, field, value)

    await db.commit()
    await db.refresh(etudiant)

    return etudiant


@router.delete("/etudiants/{etudiant_id}")
async def delete_etudiant(
    etudiant_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a student"""
    result = await db.execute(select(Etudiant).where(Etudiant.id == etudiant_id))
    etudiant = result.scalar_one_or_none()

    if not etudiant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )

    await db.delete(etudiant)
    await db.commit()

    return {"message": "Student deleted successfully"}


@router.get("/etudiants/{etudiant_id}/profile")
async def get_student_profile(
    etudiant_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get complete student profile with academic history"""
    # Get student with related data
    result = await db.execute(
        select(Etudiant)
        .options(selectinload(Etudiant.groupe).selectinload(Groupe.semestre).selectinload(Semestre.filiere))
        .where(Etudiant.id == etudiant_id)
    )
    etudiant = result.scalar_one_or_none()

    if not etudiant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )

    # Get all presences for this student
    presences_result = await db.execute(
        select(Presence)
        .where(Presence.etudiant_id == etudiant_id)
        .order_by(Presence.date_seance.desc())
    )
    presences_data = presences_result.scalars().all()

    # Get all notes for this student
    notes_result = await db.execute(
        select(Note)
        .where(Note.etudiant_id == etudiant_id)
        .order_by(Note.created_at.desc())
    )
    notes_data = notes_result.scalars().all()

    # Calculate statistics
    total_seances = len(presences_data)
    seances_presentes = sum(1 for p in presences_data if p.present)
    seances_absentes = sum(1 for p in presences_data if not p.present and not p.absence_justifiee)
    seances_justifiees = sum(1 for p in presences_data if not p.present and p.absence_justifiee)
    taux_presence = (seances_presentes / total_seances * 100) if total_seances > 0 else 0

    # Calculate average grade
    valid_notes = [n.note for n in notes_data if n.note is not None and n.note > 0]
    moyenne_generale = sum(valid_notes) / len(valid_notes) if valid_notes else 0

    # Get unique modules count
    modules_with_notes = set()
    modules_with_presences = set()

    # Get modules for presences - we need to find the module through the groupe
    for presence in presences_data:
        # Get modules that this group is associated with
        module_result = await db.execute(
            select(Module)
            .join(groupe_semestres, Module.semestre_id == groupe_semestres.c.semestre_id)
            .where(groupe_semestres.c.groupe_id == presence.groupe_id)
        )
        modules_for_group = module_result.scalars().all()
        modules_with_presences.update(m.id for m in modules_for_group)

    modules_count = len(modules_with_notes.union(modules_with_presences))

    # Format presences with module info
    presences_formatted = []
    for presence in presences_data:
        # Get module for this presence
        module_result = await db.execute(
            select(Module)
            .join(groupe_semestres, Module.semestre_id == groupe_semestres.c.semestre_id)
            .where(groupe_semestres.c.groupe_id == presence.groupe_id)
            .limit(1)
        )
        module = module_result.scalar_one_or_none()

        presence_dict = {
            "id": presence.id,
            "etudiant_id": presence.etudiant_id,
            "groupe_id": presence.groupe_id,
            "numero_seance": presence.numero_seance,
            "date_seance": presence.date_seance.isoformat(),
            "present": presence.present,
            "retard": presence.retard,
            "retard_minutes": presence.retard_minutes,
            "absence_justifiee": presence.absence_justifiee,
            "motif_absence": presence.motif_absence,
            "rattrapage_effectue": presence.rattrapage_effectue,
            "date_rattrapage": presence.date_rattrapage.isoformat() if presence.date_rattrapage else None,
            "created_at": presence.created_at.isoformat(),
            "updated_at": presence.updated_at.isoformat() if presence.updated_at else None,
            "module": {
                "id": module.id if module else 0,
                "nom": module.nom if module else "Module inconnu",
                "code": module.code if module else ""
            }
        }
        presences_formatted.append(presence_dict)

    # Format notes with module info
    notes_formatted = []
    for note in notes_data:
        # Get module for this note through the groupe
        module_result = await db.execute(
            select(Module)
            .join(groupe_semestres, Module.semestre_id == groupe_semestres.c.semestre_id)
            .where(groupe_semestres.c.groupe_id == note.groupe_id)
            .limit(1)
        )
        module = module_result.scalar_one_or_none()

        note_dict = {
            "id": note.id,
            "etudiant_id": note.etudiant_id,
            "groupe_id": note.groupe_id,
            "type_evaluation": note.type_note,
            "note": note.note,
            "coefficient": 1.0,  # Default coefficient since it's not in the model
            "commentaire": note.commentaires,
            "created_at": note.created_at.isoformat(),
            "updated_at": note.updated_at.isoformat() if note.updated_at else None,
            "module": {
                "id": module.id if module else 0,
                "nom": module.nom if module else "Module inconnu",
                "code": module.code if module else ""
            }
        }
        notes_formatted.append(note_dict)

        # Add module to set for counting
        if module:
            modules_with_notes.add(module.id)

    # Build response
    profile_data = {
        "etudiant": {
            "id": etudiant.id,
            "nom": etudiant.nom,
            "prenom": etudiant.prenom,
            "numero_apogee": etudiant.numero_apogee,
            "groupe_id": etudiant.groupe_id,
            "email": etudiant.email,
            "telephone": etudiant.telephone,
            "date_naissance": etudiant.date_naissance.isoformat() if etudiant.date_naissance else None,
            "adresse": etudiant.adresse,
            "contact_urgence": etudiant.contact_urgence,
            "photo_url": etudiant.photo_url,
            "statut_etudiant": etudiant.statut_etudiant,
            "remarques": etudiant.remarques,
            "created_at": etudiant.created_at.isoformat(),
            "updated_at": etudiant.updated_at.isoformat() if etudiant.updated_at else None
        },
        "groupe": {
            "id": etudiant.groupe.id,
            "nom": etudiant.groupe.nom,
            "annee_universitaire": etudiant.groupe.annee_universitaire,
            "semestre_id": etudiant.groupe.semestre_id
        },
        "semestre": {
            "id": etudiant.groupe.semestre.id,
            "nom": etudiant.groupe.semestre.nom,
            "numero": etudiant.groupe.semestre.numero,
            "filiere_id": etudiant.groupe.semestre.filiere_id
        },
        "filiere": {
            "id": etudiant.groupe.semestre.filiere.id,
            "nom": etudiant.groupe.semestre.filiere.nom,
            "code": etudiant.groupe.semestre.filiere.code,
            "description": etudiant.groupe.semestre.filiere.description
        },
        "presences": presences_formatted,
        "notes": notes_formatted,
        "statistics": {
            "total_seances": total_seances,
            "seances_presentes": seances_presentes,
            "seances_absentes": seances_absentes,
            "seances_justifiees": seances_justifiees,
            "taux_presence": taux_presence,
            "moyenne_generale": moyenne_generale,
            "modules_count": modules_count
        }
    }

    return profile_data


# Navigation endpoints for admin (similar to teacher but for all data)
@router.get("/navigation/filieres", response_model=List[FiliereSchema])
async def get_all_filieres_for_navigation(
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all filières for admin navigation"""
    result = await db.execute(select(Filiere).order_by(Filiere.nom))
    filieres = result.scalars().all()
    return filieres


@router.get("/navigation/semestres/{filiere_id}", response_model=List[SemestreSchema])
async def get_semestres_by_filiere_for_navigation(
    filiere_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all semestres for a filière for admin navigation"""
    result = await db.execute(
        select(Semestre)
        .where(Semestre.filiere_id == filiere_id)
        .order_by(Semestre.numero)
    )
    semestres = result.scalars().all()
    return semestres


@router.get("/navigation/modules/{semestre_id}", response_model=List[ModuleSchema])
async def get_modules_by_semestre_for_navigation(
    semestre_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all modules for a semestre for admin navigation"""
    result = await db.execute(
        select(Module)
        .where(Module.semestre_id == semestre_id)
        .order_by(Module.nom)
    )
    modules = result.scalars().all()
    return modules


@router.get("/navigation/groupes/{module_id}", response_model=List[GroupeSchema])
async def get_groupes_by_module_for_navigation(
    module_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all groups for a module's semester for admin navigation"""
    # First get the module to find its semestre_id
    module_result = await db.execute(select(Module).where(Module.id == module_id))
    module = module_result.scalar_one_or_none()

    if not module:
        return []

    # Then get all groups for that semester
    result = await db.execute(
        select(Groupe)
        .join(groupe_semestres)
        .where(groupe_semestres.c.semestre_id == module.semestre_id)
        .order_by(Groupe.nom)
    )
    groupes = result.scalars().all()
    return groupes


# Presence Management for Admin
from app.models.presence import Presence
from app.schemas.presence import Presence as PresenceSchema, PresenceCreate, PresenceUpdate

@router.get("/presences/module/{module_id}/groupe/{groupe_id}", response_model=List[PresenceSchema])
async def get_presences_by_module_and_group(
    module_id: int,
    groupe_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all presences for a specific module and group"""
    # Get all presences for this group - same logic as teacher navigation
    result = await db.execute(
        select(Presence)
        .where(Presence.groupe_id == groupe_id)
        .order_by(Presence.date_seance.desc(), Presence.numero_seance.desc(), Presence.etudiant_id)
    )
    presences = result.scalars().all()
    return presences


# Notes Management for Admin
from app.models.note import Note
from app.schemas.note import Note as NoteSchema, NoteCreate, NoteUpdate

@router.get("/notes/module/{module_id}/groupe/{groupe_id}", response_model=List[NoteSchema])
async def get_notes_by_module_and_group(
    module_id: int,
    groupe_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all notes for a specific module and group"""
    result = await db.execute(
        select(Note)
        .where(Note.module_id == module_id, Note.groupe_id == groupe_id)
        .order_by(Note.date_evaluation.desc())
    )
    notes = result.scalars().all()
    return notes


@router.get("/statistics/module/{module_id}/groupe/{groupe_id}")
async def get_module_group_statistics(
    module_id: int,
    groupe_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get statistics for a specific module and group"""
    from sqlalchemy import func

    # Count students in group
    students_result = await db.execute(
        select(func.count(Etudiant.id))
        .where(Etudiant.groupe_id == groupe_id)
    )
    students_count = students_result.scalar() or 0

    # Count unique seances from presences
    seances_result = await db.execute(
        select(func.count(func.distinct(Presence.numero_seance)))
        .where(Presence.groupe_id == groupe_id)
    )
    seances_count = seances_result.scalar() or 0

    # Count notes
    notes_result = await db.execute(
        select(func.count(Note.id))
        .where(Note.module_id == module_id, Note.groupe_id == groupe_id)
    )
    notes_count = notes_result.scalar() or 0

    # Calculate attendance rate
    if seances_count > 0 and students_count > 0:
        total_possible_presences = seances_count * students_count
        present_count_result = await db.execute(
            select(func.count(Presence.id))
            .where(
                Presence.groupe_id == groupe_id,
                Presence.present == True
            )
        )
        present_count = present_count_result.scalar() or 0
        attendance_rate = (present_count / total_possible_presences) * 100 if total_possible_presences > 0 else 0
    else:
        attendance_rate = 0

    return {
        "students_count": students_count,
        "seances_count": seances_count,
        "notes_count": notes_count,
        "attendance_rate": round(attendance_rate, 2)
    }


@router.post("/etudiants/upload-excel")
async def upload_students_excel(
    groupe_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Upload students from Excel file"""
    # Check if group exists
    result = await db.execute(select(Groupe).where(Groupe.id == groupe_id))
    groupe = result.scalar_one_or_none()
    if not groupe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    # Check file type
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be an Excel file (.xlsx or .xls)"
        )

    try:
        # Read Excel file
        contents = await file.read()
        workbook = load_workbook(io.BytesIO(contents))
        worksheet = workbook.active

        # Get headers from first row
        headers = {}
        for col_idx, cell in enumerate(worksheet[1], 1):
            if cell.value:
                headers[cell.value.lower().strip()] = col_idx

        # Validate required columns
        required_columns = ['nom', 'prenom', 'numero_apogee']
        missing_columns = [col for col in required_columns if col not in headers]
        if missing_columns:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Missing required columns: {', '.join(missing_columns)}"
            )

        # Parse students from Excel
        students_data = []
        errors = []
        total_rows = worksheet.max_row - 1  # Exclude header row

        for row_idx in range(2, worksheet.max_row + 1):  # Start from row 2 (skip header)
            try:
                # Get cell values
                nom = worksheet.cell(row=row_idx, column=headers['nom']).value
                prenom = worksheet.cell(row=row_idx, column=headers['prenom']).value
                numero_apogee = worksheet.cell(row=row_idx, column=headers['numero_apogee']).value

                # Check required fields
                if not nom or not prenom or not numero_apogee:
                    errors.append(f"Row {row_idx}: Missing required fields (nom, prenom, or numero_apogee)")
                    continue

                student_data = {
                    'nom': str(nom).strip(),
                    'prenom': str(prenom).strip(),
                    'numero_apogee': str(numero_apogee).strip(),
                    'groupe_id': groupe_id,
                }

                # Add optional fields if they exist
                optional_fields = ['email', 'telephone', 'date_naissance', 'adresse', 'contact_urgence', 'statut_etudiant']
                for field in optional_fields:
                    if field in headers:
                        value = worksheet.cell(row=row_idx, column=headers[field]).value
                        if value:
                            if field == 'statut_etudiant':
                                student_data[field] = str(value).strip()
                            elif field == 'date_naissance':
                                student_data[field] = value
                            else:
                                student_data[field] = str(value).strip()
                        else:
                            student_data[field] = 'actif' if field == 'statut_etudiant' else None
                    else:
                        student_data[field] = 'actif' if field == 'statut_etudiant' else None

                # Check if student already exists
                result = await db.execute(select(Etudiant).where(Etudiant.numero_apogee == student_data['numero_apogee']))
                if result.scalar_one_or_none():
                    errors.append(f"Row {row_idx}: Student with numero_apogee '{student_data['numero_apogee']}' already exists")
                    continue

                students_data.append(student_data)

            except Exception as e:
                errors.append(f"Row {row_idx}: Error processing row - {str(e)}")

        return {
            "message": f"Excel file processed successfully",
            "total_rows": total_rows,
            "valid_students": len(students_data),
            "errors": errors,
            "students_preview": students_data[:10],  # Return first 10 for preview
            "students_data": students_data  # Full data for frontend to submit
        }

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Error processing Excel file: {str(e)}"
        )


@router.post("/etudiants/confirm-upload")
async def confirm_students_upload(
    students_data: List[EtudiantCreate],
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Confirm and save the uploaded students"""
    print(f"Received {len(students_data)} students")
    try:
        created_students = []

        for student_data in students_data:
            # Double-check if student already exists
            result = await db.execute(select(Etudiant).where(Etudiant.numero_apogee == student_data.numero_apogee))
            if result.scalar_one_or_none():
                continue  # Skip if already exists

            # Convert student data and handle date conversion
            student_dict = student_data.model_dump()

            # Convert date_naissance string to date object if present
            if student_dict.get('date_naissance'):
                try:
                    if isinstance(student_dict['date_naissance'], str):
                        # Parse various date formats
                        date_str = student_dict['date_naissance']
                        if 'T' in date_str:
                            # ISO format with time
                            student_dict['date_naissance'] = datetime.fromisoformat(date_str.replace('Z', '+00:00')).date()
                        else:
                            # Just date format
                            student_dict['date_naissance'] = datetime.strptime(date_str, '%Y-%m-%d').date()
                except (ValueError, TypeError) as e:
                    print(f"Date parsing error for {student_dict['date_naissance']}: {e}")
                    student_dict['date_naissance'] = None

            # Create student
            db_etudiant = Etudiant(**student_dict)
            db.add(db_etudiant)
            created_students.append(db_etudiant)

        await db.commit()

        # Refresh all created students
        for student in created_students:
            await db.refresh(student)

        return {
            "message": f"Successfully created {len(created_students)} students",
            "created_count": len(created_students),
            "students": created_students
        }

    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Error creating students: {str(e)}"
        )


# ============ SPREADSHEET ENDPOINTS FOR ADMIN ============

@router.get("/filieres/{filiere_id}/semestres", response_model=List[SemestreSchema])
async def get_semestres_by_filiere_admin(
    filiere_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get semestres for a specific filière (admin access)"""
    query = select(Semestre).where(Semestre.filiere_id == filiere_id).order_by(Semestre.numero)
    result = await db.execute(query)
    semestres = result.scalars().all()
    return semestres


@router.get("/semestres/{semestre_id}/modules", response_model=List[ModuleSchema])
async def get_modules_by_semestre_admin(
    semestre_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all modules for a specific semestre (admin access - no restrictions)"""
    query = select(Module).where(Module.semestre_id == semestre_id).order_by(Module.code)
    result = await db.execute(query)
    modules = result.scalars().all()
    return modules


@router.get("/modules/{module_id}/groupes", response_model=List[GroupeSchema])
async def get_groupes_by_module_admin(
    module_id: int,
    annee_universitaire: str = "2024-2025",
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get groups for a specific module (admin access)"""
    # Get module to find its semestre
    module_query = select(Module).where(Module.id == module_id)
    module_result = await db.execute(module_query)
    module = module_result.scalar_one_or_none()

    if not module:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Module not found"
        )

    # Get groups for the semestre and year
    groups_query = select(Groupe).join(
        groupe_semestres
    ).where(
        groupe_semestres.c.semestre_id == module.semestre_id,
        Groupe.annee_universitaire == annee_universitaire
    ).order_by(Groupe.nom)

    groups_result = await db.execute(groups_query)
    groups = groups_result.scalars().all()
    return groups


@router.get("/module-data/{module_id}/groupe/{groupe_id}")
async def get_module_spreadsheet_data_admin(
    module_id: int,
    groupe_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all data for spreadsheet view: students, presences, and notes for a module and group (admin access)"""
    # Import models for this endpoint
    from app.models.presence import Presence
    from app.models.note import Note

    # Get module info to know number of seances
    result = await db.execute(select(Module).where(Module.id == module_id))
    module = result.scalar_one_or_none()
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")

    # Get all students in the group
    result = await db.execute(
        select(Etudiant)
        .where(Etudiant.groupe_id == groupe_id)
        .order_by(Etudiant.nom, Etudiant.prenom)
    )
    students = result.scalars().all()

    # Get all presences for this group
    result = await db.execute(
        select(Presence)
        .where(Presence.groupe_id == groupe_id)
        .order_by(Presence.etudiant_id, Presence.numero_seance)
    )
    presences = result.scalars().all()

    # Get all notes for this group
    result = await db.execute(
        select(Note)
        .where(Note.groupe_id == groupe_id)
        .order_by(Note.etudiant_id, Note.numero_seance, Note.type_note)
    )
    notes = result.scalars().all()

    # Organize data by student
    students_data = []
    for student in students:
        student_data = {
            "etudiant": {
                "id": student.id,
                "nom": student.nom,
                "prenom": student.prenom,
                "numero_apogee": student.numero_apogee
            },
            "presences": {},  # {seance_number: presence_data}
            "notes_tp": {},   # {seance_number: note_data}
            "note_examen_pratique": None,
            "note_finale": 0.0,
            "remarques": student.remarques or ""
        }

        # Organize presences by seance
        student_presences = [p for p in presences if p.etudiant_id == student.id]
        for presence in student_presences:
            student_data["presences"][presence.numero_seance] = {
                "id": presence.id,
                "present": presence.present,
                "retard": presence.retard,
                "retard_minutes": presence.retard_minutes,
                "absence_justifiee": presence.absence_justifiee,
                "motif_absence": presence.motif_absence,
                "date_seance": presence.date_seance.isoformat() if presence.date_seance else None
            }

        # Organize notes by type and seance
        student_notes = [n for n in notes if n.etudiant_id == student.id]
        for note in student_notes:
            if note.type_note == "tp":
                student_data["notes_tp"][note.numero_seance] = {
                    "id": note.id,
                    "note": note.note,
                    "note_sur": note.note_sur,
                    "commentaires": note.commentaires,
                    "date_evaluation": note.date_evaluation.isoformat() if note.date_evaluation else None
                }
            elif note.type_note == "examen_pratique":
                student_data["note_examen_pratique"] = {
                    "id": note.id,
                    "note": note.note,
                    "note_sur": note.note_sur,
                    "commentaires": note.commentaires,
                    "date_evaluation": note.date_evaluation.isoformat() if note.date_evaluation else None
                }

        # Calculate final grade
        # Average of TP notes + Practical exam note / 2
        tp_notes = list(student_data["notes_tp"].values())
        if tp_notes:
            # Filter out empty or zero notes for TP average calculation
            valid_tp_notes = [n for n in tp_notes if n["note"] != '' and n["note"] is not None and n["note"] > 0]
            if valid_tp_notes:
                tp_average = sum(n["note"] * 20 / n["note_sur"] for n in valid_tp_notes) / len(valid_tp_notes)
            else:
                tp_average = 0
        else:
            tp_average = 0

        exam_note = 0
        if student_data["note_examen_pratique"] and student_data["note_examen_pratique"]["note"] != '' and student_data["note_examen_pratique"]["note"] is not None and student_data["note_examen_pratique"]["note"] > 0:
            exam_note = student_data["note_examen_pratique"]["note"] * 20 / student_data["note_examen_pratique"]["note_sur"]

        # Calculate final grade: if both TP and exam have values, take average; otherwise take the one that has a value
        if tp_average > 0 and exam_note > 0:
            student_data["note_finale"] = (tp_average + exam_note) / 2
        elif tp_average > 0:
            student_data["note_finale"] = tp_average
        elif exam_note > 0:
            student_data["note_finale"] = exam_note
        else:
            student_data["note_finale"] = 0

        students_data.append(student_data)

    return {
        "module": {
            "id": module.id,
            "nom": module.nom,
            "code": module.code,
            "nombre_seances_tp": module.nombre_seances_tp
        },
        "students_data": students_data
    }


@router.post("/module-data/{module_id}/groupe/{groupe_id}/save")
async def save_module_spreadsheet_data_admin(
    module_id: int,
    groupe_id: int,
    request_data: dict,
    current_user: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Save all data from spreadsheet view: presences, notes, and remarks (admin access)"""
    # Import models for this endpoint
    from app.models.presence import Presence
    from app.models.note import Note

    print(f"DEBUG: Admin save endpoint called with module_id={module_id}, groupe_id={groupe_id}")
    print(f"DEBUG: User: {current_user.id if current_user else 'None'}")
    print(f"DEBUG: Request data keys: {list(request_data.keys()) if request_data else 'None'}")

    students_data = request_data.get("students_data", [])
    saved_items = {"presences": 0, "notes": 0, "errors": []}

    try:
        for student_data in students_data:
            student_id = student_data["etudiant"]["id"]

            # Save student remarks
            if "remarques" in student_data:
                try:
                    result = await db.execute(select(Etudiant).where(Etudiant.id == student_id))
                    etudiant = result.scalar_one_or_none()
                    if etudiant:
                        etudiant.remarques = student_data["remarques"]
                except Exception as e:
                    saved_items["errors"].append(f"Remarks error for student {student_id}: {str(e)}")

            # Save presences (same logic as teacher endpoint)
            for seance_num, presence_data in student_data.get("presences", {}).items():
                try:
                    if presence_data.get("id") and presence_data["id"] > 0:
                        # Update existing presence
                        result = await db.execute(select(Presence).where(Presence.id == presence_data["id"]))
                        presence = result.scalar_one_or_none()
                        if presence:
                            presence.present = presence_data.get("present", True)
                            presence.retard = presence_data.get("retard", False)
                            presence.retard_minutes = presence_data.get("retard_minutes", 0)
                            presence.absence_justifiee = presence_data.get("absence_justifiee", False)
                            presence.motif_absence = presence_data.get("motif_absence", "")
                            saved_items["presences"] += 1
                    else:
                        # Create new presence
                        new_presence = Presence(
                            etudiant_id=student_id,
                            groupe_id=groupe_id,
                            numero_seance=int(seance_num),
                            date_seance=datetime.strptime(presence_data.get("date_seance"), "%Y-%m-%d").date() if presence_data.get("date_seance") else datetime.now().date(),
                            present=presence_data.get("present", True),
                            retard=presence_data.get("retard", False),
                            retard_minutes=presence_data.get("retard_minutes", 0),
                            absence_justifiee=presence_data.get("absence_justifiee", False),
                            motif_absence=presence_data.get("motif_absence", "")
                        )
                        db.add(new_presence)
                        saved_items["presences"] += 1
                except Exception as e:
                    saved_items["errors"].append(f"Presence error for student {student_id}, seance {seance_num}: {str(e)}")

            # Save TP notes (same logic as teacher endpoint)
            for seance_num, note_data in student_data.get("notes_tp", {}).items():
                try:
                    if note_data.get("id") and note_data["id"] > 0:
                        # Update existing note
                        result = await db.execute(select(Note).where(Note.id == note_data["id"]))
                        note = result.scalar_one_or_none()
                        if note:
                            note.note = float(note_data.get("note", 0)) if note_data.get("note") != '' else 0
                            note.note_sur = float(note_data.get("note_sur", 20))
                            note.commentaires = note_data.get("commentaires", "")
                            saved_items["notes"] += 1
                    else:
                        # Create new note
                        note_value = float(note_data.get("note", 0)) if note_data.get("note") != '' else 0
                        if note_value > 0:  # Only create if there's a actual note
                            new_note = Note(
                                etudiant_id=student_id,
                                groupe_id=groupe_id,
                                type_note="tp",
                                numero_seance=int(seance_num),
                                note=note_value,
                                note_sur=float(note_data.get("note_sur", 20)),
                                date_evaluation=datetime.strptime(note_data.get("date_evaluation"), "%Y-%m-%d").date() if note_data.get("date_evaluation") else datetime.now().date(),
                                commentaires=note_data.get("commentaires", ""),
                                is_validated=False
                            )
                            db.add(new_note)
                            saved_items["notes"] += 1
                except Exception as e:
                    saved_items["errors"].append(f"TP note error for student {student_id}, seance {seance_num}: {str(e)}")

            # Save practical exam note (same logic as teacher endpoint)
            exam_note_data = student_data.get("note_examen_pratique")
            if exam_note_data:
                try:
                    if exam_note_data.get("id") and exam_note_data["id"] > 0:
                        # Update existing exam note
                        result = await db.execute(select(Note).where(Note.id == exam_note_data["id"]))
                        note = result.scalar_one_or_none()
                        if note:
                            note.note = float(exam_note_data.get("note", 0)) if exam_note_data.get("note") != '' else 0
                            note.note_sur = float(exam_note_data.get("note_sur", 20))
                            note.commentaires = exam_note_data.get("commentaires", "")
                            saved_items["notes"] += 1
                    else:
                        # Create new exam note
                        note_value = float(exam_note_data.get("note", 0)) if exam_note_data.get("note") != '' else 0
                        if note_value > 0:  # Only create if there's a actual note
                            new_note = Note(
                                etudiant_id=student_id,
                                groupe_id=groupe_id,
                                type_note="examen_pratique",
                                numero_seance=0,  # Exam doesn't have a specific seance number
                                note=note_value,
                                note_sur=float(exam_note_data.get("note_sur", 20)),
                                date_evaluation=datetime.strptime(exam_note_data.get("date_evaluation"), "%Y-%m-%d").date() if exam_note_data.get("date_evaluation") else datetime.now().date(),
                                commentaires=exam_note_data.get("commentaires", ""),
                                is_validated=False
                            )
                            db.add(new_note)
                            saved_items["notes"] += 1
                except Exception as e:
                    saved_items["errors"].append(f"Exam note error for student {student_id}: {str(e)}")

        await db.commit()

        return {
            "message": "Data saved successfully",
            "saved_presences": saved_items["presences"],
            "saved_notes": saved_items["notes"],
            "errors": saved_items["errors"]
        }

    except Exception as e:
        await db.rollback()
        print(f"ERROR in save_module_spreadsheet_data_admin: {str(e)}")
        print(f"ERROR type: {type(e)}")
        import traceback
        print(f"ERROR traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Error saving data: {str(e)}")