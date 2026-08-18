from pydantic import BaseModel, field_serializer
from typing import Optional
from datetime import datetime, date


class EtudiantBase(BaseModel):
    nom: str
    prenom: str
    numero_apogee: str
    groupe_id: int
    email: Optional[str] = None
    telephone: Optional[str] = None
    date_naissance: Optional[date] = None
    adresse: Optional[str] = None
    contact_urgence: Optional[str] = None
    photo_url: Optional[str] = None
    statut_etudiant: Optional[str] = "actif"
    remarques: Optional[str] = None

    @field_serializer('date_naissance')
    def serialize_date_naissance(self, value: Optional[date]) -> Optional[str]:
        return value.isoformat() if value else None


class EtudiantCreate(BaseModel):
    nom: str
    prenom: str
    numero_apogee: str
    groupe_id: int
    email: Optional[str] = None
    telephone: Optional[str] = None
    date_naissance: Optional[str] = None  # Accept string for input
    adresse: Optional[str] = None
    contact_urgence: Optional[str] = None
    photo_url: Optional[str] = None
    statut_etudiant: Optional[str] = "actif"
    remarques: Optional[str] = None


class EtudiantUpdate(BaseModel):
    nom: Optional[str] = None
    prenom: Optional[str] = None
    numero_apogee: Optional[str] = None
    groupe_id: Optional[int] = None
    email: Optional[str] = None
    telephone: Optional[str] = None
    date_naissance: Optional[str] = None
    adresse: Optional[str] = None
    contact_urgence: Optional[str] = None
    photo_url: Optional[str] = None
    statut_etudiant: Optional[str] = None
    remarques: Optional[str] = None


class Etudiant(EtudiantBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True