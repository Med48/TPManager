from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class SemestreBase(BaseModel):
    nom: str
    numero: int
    filiere_id: int
    credits_total: Optional[int] = None
    duree_semaines: Optional[int] = None


class SemestreCreate(SemestreBase):
    pass


class SemestreUpdate(BaseModel):
    nom: Optional[str] = None
    numero: Optional[int] = None
    filiere_id: Optional[int] = None
    credits_total: Optional[int] = None
    duree_semaines: Optional[int] = None


class Semestre(SemestreBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True