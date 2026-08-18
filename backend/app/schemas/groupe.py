from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class GroupeBase(BaseModel):
    nom: str
    code: Optional[str] = None
    enseignant_responsable_id: Optional[int] = None
    capacite_max: Optional[int] = None
    salle_principale: Optional[str] = None
    annee_universitaire: str


class GroupeCreate(GroupeBase):
    semestre_ids: List[int]


class GroupeUpdate(BaseModel):
    nom: Optional[str] = None
    code: Optional[str] = None
    semestre_ids: Optional[List[int]] = None
    enseignant_responsable_id: Optional[int] = None
    capacite_max: Optional[int] = None
    salle_principale: Optional[str] = None
    annee_universitaire: Optional[str] = None


class Groupe(GroupeBase):
    id: int
    semestre_ids: List[int] = []
    nombre_etudiants: Optional[int] = 0
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True