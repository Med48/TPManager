from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date


class PresenceBase(BaseModel):
    etudiant_id: int
    groupe_id: int
    numero_seance: int
    date_seance: date
    present: bool = True
    retard: bool = False
    retard_minutes: int = 0
    absence_justifiee: bool = False
    motif_absence: Optional[str] = None
    rattrapage_effectue: bool = False
    date_rattrapage: Optional[date] = None


class PresenceCreate(PresenceBase):
    pass


class PresenceUpdate(BaseModel):
    etudiant_id: Optional[int] = None
    groupe_id: Optional[int] = None
    numero_seance: Optional[int] = None
    date_seance: Optional[date] = None
    present: Optional[bool] = None
    retard: Optional[bool] = None
    retard_minutes: Optional[int] = None
    absence_justifiee: Optional[bool] = None
    motif_absence: Optional[str] = None
    rattrapage_effectue: Optional[bool] = None
    date_rattrapage: Optional[date] = None


class Presence(PresenceBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True