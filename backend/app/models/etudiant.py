from sqlalchemy import Column, Integer, String, ForeignKey, Date, DateTime, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class Etudiant(Base):
    __tablename__ = "etudiants"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String(50), nullable=False)
    prenom = Column(String(50), nullable=False)
    numero_apogee = Column(String(20), unique=True, index=True, nullable=False)

    # Foreign Keys
    groupe_id = Column(Integer, ForeignKey("groupes.id"), nullable=False)

    # Contact info
    email = Column(String(100))
    telephone = Column(String(20))
    date_naissance = Column(Date)

    # Additional info
    adresse = Column(Text)
    contact_urgence = Column(String(100))
    photo_url = Column(String(255))
    statut_etudiant = Column(String(50), default="actif")  # actif, suspendu, diplômé
    remarques = Column(Text)  # Teacher remarks about the student

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    groupe = relationship("Groupe", back_populates="etudiants")
    presences = relationship("Presence", back_populates="etudiant", cascade="all, delete-orphan")
    notes = relationship("Note", back_populates="etudiant", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Etudiant(numero_apogee='{self.numero_apogee}', nom='{self.nom}', prenom='{self.prenom}')>"