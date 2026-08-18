from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class ModuleBase(BaseModel):
    nom: str
    code: str
    semestre_id: int
    filiere_id: int
    nombre_seances_tp: int = 12
    credits: Optional[int] = None
    coefficient: Optional[float] = None
    objectifs: Optional[str] = None


class ModuleCreate(ModuleBase):
    pass


class ModuleUpdate(BaseModel):
    nom: Optional[str] = None
    code: Optional[str] = None
    semestre_id: Optional[int] = None
    filiere_id: Optional[int] = None
    nombre_seances_tp: Optional[int] = None
    credits: Optional[int] = None
    coefficient: Optional[float] = None
    objectifs: Optional[str] = None


class Module(ModuleBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True