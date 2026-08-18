from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date


class NoteBase(BaseModel):
    etudiant_id: int
    groupe_id: int
    type_note: str  # tp, examen_pratique, rattrapage
    numero_seance: Optional[int] = None
    note: float
    note_sur: float = 20.0
    date_evaluation: date
    is_validated: bool = False
    commentaires: Optional[str] = None
    competences_evaluees: Optional[str] = None


class NoteCreate(NoteBase):
    pass


class NoteUpdate(BaseModel):
    etudiant_id: Optional[int] = None
    groupe_id: Optional[int] = None
    type_note: Optional[str] = None
    numero_seance: Optional[int] = None
    note: Optional[float] = None
    note_sur: Optional[float] = None
    date_evaluation: Optional[date] = None
    is_validated: Optional[bool] = None
    commentaires: Optional[str] = None
    competences_evaluees: Optional[str] = None


class Note(NoteBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True