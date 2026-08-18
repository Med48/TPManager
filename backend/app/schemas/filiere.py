from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class FiliereBase(BaseModel):
    nom: str
    code: str
    description: Optional[str] = None
    responsable: Optional[str] = None
    departement: Optional[str] = None
    niveau_diplome: Optional[str] = None
    duree_formation: Optional[int] = None


class FiliereCreate(FiliereBase):
    pass


class FiliereUpdate(BaseModel):
    nom: Optional[str] = None
    code: Optional[str] = None
    description: Optional[str] = None
    responsable: Optional[str] = None
    departement: Optional[str] = None
    niveau_diplome: Optional[str] = None
    duree_formation: Optional[int] = None


class Filiere(FiliereBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True