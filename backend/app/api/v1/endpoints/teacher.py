from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List
from datetime import datetime, date

from app.core.database import get_db
from app.core.deps import get_current_active_user, get_current_teacher_user
from app.models.user import User
from app.models.filiere import Filiere
from app.models.semestre import Semestre
from app.models.module import Module
from app.models.groupe import Groupe, groupe_semestres
from app.models.etudiant import Etudiant
from app.models.presence import Presence
from app.models.note import Note
from app.models.teacher_module import TeacherModule
from app.schemas.filiere import Filiere as FiliereSchema
from app.schemas.semestre import Semestre as SemestreSchema
from app.schemas.module import Module as ModuleSchema
from app.schemas.groupe import Groupe as GroupeSchema
from app.schemas.etudiant import Etudiant as EtudiantSchema
from app.schemas.presence import Presence as PresenceSchema, PresenceCreate, PresenceUpdate
from app.schemas.note import Note as NoteSchema, NoteCreate, NoteUpdate
from app.schemas.teacher_module import TeacherModule as TeacherModuleSchema
from app.services.teacher_service import get_teacher_modules, is_teacher_assigned_to_module

router = APIRouter()


@router.get("/dashboard")
async def teacher_dashboard(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    return {
        "message": f"Welcome {current_user.first_name}",
        "user_info": {
            "id": current_user.id,
            "username": current_user.username,
            "is_admin": current_user.is_admin
        }
    }


@router.get("/my-assignments", response_model=List[TeacherModuleSchema])
async def get_my_assignments(
    annee_universitaire: str = None,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Get teacher's module assignments"""
    query = select(TeacherModule).where(TeacherModule.user_id == current_user.id)

    if annee_universitaire:
        query = query.where(TeacherModule.annee_universitaire == annee_universitaire)

    query = query.order_by(TeacherModule.annee_universitaire.desc(), TeacherModule.created_at.desc())

    result = await db.execute(query)
    assignments = result.scalars().all()
    return assignments


@router.get("/my-modules", response_model=List[ModuleSchema])
async def get_my_assigned_modules(
    annee_universitaire: str = None,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Get modules assigned to the current teacher"""
    # Get teacher assignments
    assignments_query = select(TeacherModule).where(TeacherModule.user_id == current_user.id)

    if annee_universitaire:
        assignments_query = assignments_query.where(TeacherModule.annee_universitaire == annee_universitaire)

    assignments_result = await db.execute(assignments_query)
    assignments = assignments_result.scalars().all()

    if not assignments:
        return []

    # Get module details
    module_ids = [assignment.module_id for assignment in assignments]
    modules_query = select(Module).where(Module.id.in_(module_ids))
    modules_result = await db.execute(modules_query)
    modules = modules_result.scalars().all()

    return modules


@router.get("/filieres", response_model=List[FiliereSchema])
async def get_filieres(
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all filieres for navigation"""
    query = select(Filiere).order_by(Filiere.code)
    result = await db.execute(query)
    filieres = result.scalars().all()
    return filieres


@router.get("/semestres", response_model=List[SemestreSchema])
async def get_semestres(
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all semestres for navigation"""
    query = select(Semestre).order_by(Semestre.filiere_id, Semestre.numero)
    result = await db.execute(query)
    semestres = result.scalars().all()
    return semestres


@router.get("/filieres/{filiere_id}/semestres", response_model=List[SemestreSchema])
async def get_semestres_by_filiere(
    filiere_id: int,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Get semestres for a specific filière"""
    query = select(Semestre).where(Semestre.filiere_id == filiere_id).order_by(Semestre.numero)
    result = await db.execute(query)
    semestres = result.scalars().all()
    return semestres


@router.get("/semestres/{semestre_id}/modules", response_model=List[ModuleSchema])
async def get_modules_by_semestre(
    semestre_id: int,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Get modules for a specific semestre (only those assigned to the teacher)"""
    # Get teacher's assigned modules for current year
    assignments_query = select(TeacherModule).where(
        TeacherModule.user_id == current_user.id,
        TeacherModule.annee_universitaire == "2024-2025"  # Current year
    )
    assignments_result = await db.execute(assignments_query)
    assignments = assignments_result.scalars().all()
    assigned_module_ids = [assignment.module_id for assignment in assignments]

    if not assigned_module_ids:
        return []

    # Get modules for the semestre that are assigned to the teacher
    query = select(Module).where(
        Module.semestre_id == semestre_id,
        Module.id.in_(assigned_module_ids)
    ).order_by(Module.code)

    result = await db.execute(query)
    modules = result.scalars().all()
    return modules


@router.get("/modules/{module_id}/groupes", response_model=List[GroupeSchema])
async def get_groupes_by_module(
    module_id: int,
    annee_universitaire: str = "2024-2025",
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Get groups for a specific module (only if teacher has access)"""
    # Check if teacher has access to this module
    assignment_query = select(TeacherModule).where(
        TeacherModule.user_id == current_user.id,
        TeacherModule.module_id == module_id,
        TeacherModule.annee_universitaire == annee_universitaire
    )
    assignment_result = await db.execute(assignment_query)
    assignment = assignment_result.scalar_one_or_none()

    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this module"
        )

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


@router.get("/modules/{module_id}/access")
async def check_module_access(
    module_id: int,
    annee_universitaire: str = "2024-2025",
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Check if teacher has access to a specific module"""
    assignment_query = select(TeacherModule).where(
        TeacherModule.user_id == current_user.id,
        TeacherModule.module_id == module_id,
        TeacherModule.annee_universitaire == annee_universitaire
    )
    assignment_result = await db.execute(assignment_query)
    assignment = assignment_result.scalar_one_or_none()

    return {"has_access": assignment is not None}


# ============ STUDENTS ENDPOINTS ============

@router.get("/groupes/{groupe_id}/etudiants", response_model=List[EtudiantSchema])
async def get_students_by_group(
    groupe_id: int,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Get students for a specific group"""
    # Get group info to verify access through module
    group_query = select(Groupe).where(Groupe.id == groupe_id)
    group_result = await db.execute(group_query)
    group = group_result.scalar_one_or_none()

    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    # Get modules for this group's semestre that teacher has access to
    modules_query = select(Module).where(Module.semestre_id == group.semestre_id)
    modules_result = await db.execute(modules_query)
    modules = modules_result.scalars().all()

    # Check if teacher has access to any module in this semestre
    teacher_modules_query = select(TeacherModule).where(
        TeacherModule.user_id == current_user.id,
        TeacherModule.module_id.in_([m.id for m in modules]),
        TeacherModule.annee_universitaire == group.annee_universitaire
    )
    teacher_modules_result = await db.execute(teacher_modules_query)
    teacher_modules = teacher_modules_result.scalars().all()

    if not teacher_modules:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this group"
        )

    # Get students
    students_query = select(Etudiant).where(Etudiant.groupe_id == groupe_id).order_by(Etudiant.nom, Etudiant.prenom)
    students_result = await db.execute(students_query)
    students = students_result.scalars().all()
    return students


# ============ PRESENCE ENDPOINTS ============

@router.get("/groupes/{groupe_id}/presences", response_model=List[PresenceSchema])
async def get_presences_by_group(
    groupe_id: int,
    numero_seance: int = None,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Get presences for a group and optional session"""
    # Verify teacher has access to this group (same logic as above)
    group_query = select(Groupe).where(Groupe.id == groupe_id)
    group_result = await db.execute(group_query)
    group = group_result.scalar_one_or_none()

    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    # Get modules for this group's semestre that teacher has access to
    modules_query = select(Module).where(Module.semestre_id == group.semestre_id)
    modules_result = await db.execute(modules_query)
    modules = modules_result.scalars().all()

    # Check if teacher has access to any module in this semestre
    teacher_modules_query = select(TeacherModule).where(
        TeacherModule.user_id == current_user.id,
        TeacherModule.module_id.in_([m.id for m in modules]),
        TeacherModule.annee_universitaire == group.annee_universitaire
    )
    teacher_modules_result = await db.execute(teacher_modules_query)
    teacher_modules = teacher_modules_result.scalars().all()

    if not teacher_modules:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this group"
        )

    # Get presences
    presences_query = select(Presence).where(Presence.groupe_id == groupe_id)

    if numero_seance:
        presences_query = presences_query.where(Presence.numero_seance == numero_seance)

    presences_query = presences_query.order_by(Presence.numero_seance, Presence.etudiant_id)
    presences_result = await db.execute(presences_query)
    presences = presences_result.scalars().all()
    return presences


@router.post("/presences", response_model=PresenceSchema)
async def create_presence(
    presence_data: PresenceCreate,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new presence record"""
    # Verify teacher has access to this group
    group_query = select(Groupe).where(Groupe.id == presence_data.groupe_id)
    group_result = await db.execute(group_query)
    group = group_result.scalar_one_or_none()

    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    # Check teacher access
    modules_query = select(Module).where(Module.semestre_id == group.semestre_id)
    modules_result = await db.execute(modules_query)
    modules = modules_result.scalars().all()

    teacher_modules_query = select(TeacherModule).where(
        TeacherModule.user_id == current_user.id,
        TeacherModule.module_id.in_([m.id for m in modules]),
        TeacherModule.annee_universitaire == group.annee_universitaire
    )
    teacher_modules_result = await db.execute(teacher_modules_query)
    teacher_modules = teacher_modules_result.scalars().all()

    if not teacher_modules:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this group"
        )

    # Check if presence already exists
    existing_query = select(Presence).where(
        Presence.etudiant_id == presence_data.etudiant_id,
        Presence.groupe_id == presence_data.groupe_id,
        Presence.numero_seance == presence_data.numero_seance
    )
    existing_result = await db.execute(existing_query)
    existing = existing_result.scalar_one_or_none()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Presence record already exists for this student and session"
        )

    # Create presence
    presence = Presence(**presence_data.model_dump())
    db.add(presence)
    await db.commit()
    await db.refresh(presence)
    return presence


@router.put("/presences/{presence_id}", response_model=PresenceSchema)
async def update_presence(
    presence_id: int,
    presence_data: PresenceUpdate,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a presence record"""
    # Get existing presence
    presence_query = select(Presence).where(Presence.id == presence_id)
    presence_result = await db.execute(presence_query)
    presence = presence_result.scalar_one_or_none()

    if not presence:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Presence record not found"
        )

    # Verify teacher has access to this group
    group_query = select(Groupe).where(Groupe.id == presence.groupe_id)
    group_result = await db.execute(group_query)
    group = group_result.scalar_one_or_none()

    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    # Check teacher access
    modules_query = select(Module).where(Module.semestre_id == group.semestre_id)
    modules_result = await db.execute(modules_query)
    modules = modules_result.scalars().all()

    teacher_modules_query = select(TeacherModule).where(
        TeacherModule.user_id == current_user.id,
        TeacherModule.module_id.in_([m.id for m in modules]),
        TeacherModule.annee_universitaire == group.annee_universitaire
    )
    teacher_modules_result = await db.execute(teacher_modules_query)
    teacher_modules = teacher_modules_result.scalars().all()

    if not teacher_modules:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this group"
        )

    # Update presence
    update_data = presence_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(presence, field, value)

    await db.commit()
    await db.refresh(presence)
    return presence


# ============ NOTES ENDPOINTS ============

@router.get("/groupes/{groupe_id}/notes", response_model=List[NoteSchema])
async def get_notes_by_group(
    groupe_id: int,
    type_note: str = None,
    numero_seance: int = None,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Get notes for a group with optional filters"""
    # Verify teacher has access to this group (same logic as presences)
    group_query = select(Groupe).where(Groupe.id == groupe_id)
    group_result = await db.execute(group_query)
    group = group_result.scalar_one_or_none()

    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    # Get modules for this group's semestre that teacher has access to
    modules_query = select(Module).where(Module.semestre_id == group.semestre_id)
    modules_result = await db.execute(modules_query)
    modules = modules_result.scalars().all()

    # Check if teacher has access to any module in this semestre
    teacher_modules_query = select(TeacherModule).where(
        TeacherModule.user_id == current_user.id,
        TeacherModule.module_id.in_([m.id for m in modules]),
        TeacherModule.annee_universitaire == group.annee_universitaire
    )
    teacher_modules_result = await db.execute(teacher_modules_query)
    teacher_modules = teacher_modules_result.scalars().all()

    if not teacher_modules:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this group"
        )

    # Get notes
    notes_query = select(Note).where(Note.groupe_id == groupe_id)

    if type_note:
        notes_query = notes_query.where(Note.type_note == type_note)

    if numero_seance:
        notes_query = notes_query.where(Note.numero_seance == numero_seance)

    notes_query = notes_query.order_by(Note.date_evaluation.desc(), Note.etudiant_id)
    notes_result = await db.execute(notes_query)
    notes = notes_result.scalars().all()
    return notes


@router.post("/notes", response_model=NoteSchema)
async def create_note(
    note_data: NoteCreate,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new note"""
    # Verify teacher has access to this group (same logic as presences)
    group_query = select(Groupe).where(Groupe.id == note_data.groupe_id)
    group_result = await db.execute(group_query)
    group = group_result.scalar_one_or_none()

    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    # Check teacher access
    modules_query = select(Module).where(Module.semestre_id == group.semestre_id)
    modules_result = await db.execute(modules_query)
    modules = modules_result.scalars().all()

    teacher_modules_query = select(TeacherModule).where(
        TeacherModule.user_id == current_user.id,
        TeacherModule.module_id.in_([m.id for m in modules]),
        TeacherModule.annee_universitaire == group.annee_universitaire
    )
    teacher_modules_result = await db.execute(teacher_modules_query)
    teacher_modules = teacher_modules_result.scalars().all()

    if not teacher_modules:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this group"
        )

    # Create note
    note = Note(**note_data.model_dump())
    db.add(note)
    await db.commit()
    await db.refresh(note)
    return note


@router.put("/notes/{note_id}", response_model=NoteSchema)
async def update_note(
    note_id: int,
    note_data: NoteUpdate,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a note"""
    # Get existing note
    note_query = select(Note).where(Note.id == note_id)
    note_result = await db.execute(note_query)
    note = note_result.scalar_one_or_none()

    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )

    # Verify teacher has access to this group
    group_query = select(Groupe).where(Groupe.id == note.groupe_id)
    group_result = await db.execute(group_query)
    group = group_result.scalar_one_or_none()

    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    # Check teacher access
    modules_query = select(Module).where(Module.semestre_id == group.semestre_id)
    modules_result = await db.execute(modules_query)
    modules = modules_result.scalars().all()

    teacher_modules_query = select(TeacherModule).where(
        TeacherModule.user_id == current_user.id,
        TeacherModule.module_id.in_([m.id for m in modules]),
        TeacherModule.annee_universitaire == group.annee_universitaire
    )
    teacher_modules_result = await db.execute(teacher_modules_query)
    teacher_modules = teacher_modules_result.scalars().all()

    if not teacher_modules:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this group"
        )

    # Update note
    update_data = note_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(note, field, value)

    await db.commit()
    await db.refresh(note)
    return note


@router.delete("/notes/{note_id}")
async def delete_note(
    note_id: int,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a note"""
    # Get existing note
    note_query = select(Note).where(Note.id == note_id)
    note_result = await db.execute(note_query)
    note = note_result.scalar_one_or_none()

    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )

    # Verify teacher has access to this group
    group_query = select(Groupe).where(Groupe.id == note.groupe_id)
    group_result = await db.execute(group_query)
    group = group_result.scalar_one_or_none()

    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found"
        )

    # Check teacher access
    modules_query = select(Module).where(Module.semestre_id == group.semestre_id)
    modules_result = await db.execute(modules_query)
    modules = modules_result.scalars().all()

    teacher_modules_query = select(TeacherModule).where(
        TeacherModule.user_id == current_user.id,
        TeacherModule.module_id.in_([m.id for m in modules]),
        TeacherModule.annee_universitaire == group.annee_universitaire
    )
    teacher_modules_result = await db.execute(teacher_modules_query)
    teacher_modules = teacher_modules_result.scalars().all()

    if not teacher_modules:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this group"
        )

    # Delete note
    await db.delete(note)
    await db.commit()
    return {"message": "Note deleted successfully"}


@router.get("/module-data/{module_id}/groupe/{groupe_id}")
async def get_module_spreadsheet_data(
    module_id: int,
    groupe_id: int,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all data for spreadsheet view: students, presences, and notes for a module and group"""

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
            tp_average = sum(n["note"] * 20 / n["note_sur"] for n in tp_notes) / len(tp_notes)
        else:
            tp_average = 0

        exam_note = 0
        if student_data["note_examen_pratique"]:
            exam_note = student_data["note_examen_pratique"]["note"] * 20 / student_data["note_examen_pratique"]["note_sur"]

        student_data["note_finale"] = (tp_average + exam_note) / 2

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
async def save_module_spreadsheet_data(
    module_id: int,
    groupe_id: int,
    request_data: dict,
    current_user: User = Depends(get_current_teacher_user),
    db: AsyncSession = Depends(get_db)
):
    """Save all data from spreadsheet view: presences and notes"""

    print(f"DEBUG: Save endpoint called with module_id={module_id}, groupe_id={groupe_id}")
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

            # Save presences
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

            # Save TP notes
            for seance_num, note_data in student_data.get("notes_tp", {}).items():
                try:
                    if note_data.get("id") and note_data["id"] > 0:
                        # Update existing note
                        result = await db.execute(select(Note).where(Note.id == note_data["id"]))
                        note = result.scalar_one_or_none()
                        if note:
                            note.note = float(note_data.get("note", 0))
                            note.note_sur = float(note_data.get("note_sur", 20))
                            note.commentaires = note_data.get("commentaires", "")
                            saved_items["notes"] += 1
                    else:
                        # Create new note
                        new_note = Note(
                            etudiant_id=student_id,
                            groupe_id=groupe_id,
                            type_note="tp",
                            numero_seance=int(seance_num),
                            note=float(note_data.get("note", 0)),
                            note_sur=float(note_data.get("note_sur", 20)),
                            date_evaluation=datetime.strptime(note_data.get("date_evaluation"), "%Y-%m-%d").date() if note_data.get("date_evaluation") else datetime.now().date(),
                            commentaires=note_data.get("commentaires", ""),
                            is_validated=False
                        )
                        db.add(new_note)
                        saved_items["notes"] += 1
                except Exception as e:
                    saved_items["errors"].append(f"TP note error for student {student_id}, seance {seance_num}: {str(e)}")

            # Save practical exam note
            exam_note_data = student_data.get("note_examen_pratique")
            if exam_note_data:
                try:
                    if exam_note_data.get("id") and exam_note_data["id"] > 0:
                        # Update existing exam note
                        result = await db.execute(select(Note).where(Note.id == exam_note_data["id"]))
                        note = result.scalar_one_or_none()
                        if note:
                            note.note = float(exam_note_data.get("note", 0))
                            note.note_sur = float(exam_note_data.get("note_sur", 20))
                            note.commentaires = exam_note_data.get("commentaires", "")
                            saved_items["notes"] += 1
                    else:
                        # Create new exam note
                        new_note = Note(
                            etudiant_id=student_id,
                            groupe_id=groupe_id,
                            type_note="examen_pratique",
                            numero_seance=0,  # Exam doesn't have a specific seance number
                            note=float(exam_note_data.get("note", 0)),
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
        print(f"ERROR in save_module_spreadsheet_data: {str(e)}")
        print(f"ERROR type: {type(e)}")
        import traceback
        print(f"ERROR traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Error saving data: {str(e)}")