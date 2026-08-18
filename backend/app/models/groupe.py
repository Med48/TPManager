from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Time, Table
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base

# Association table for many-to-many relationship between groupes and semestres
groupe_semestres = Table(
    'groupe_semestres',
    Base.metadata,
    Column('groupe_id', Integer, ForeignKey('groupes.id', ondelete='CASCADE'), primary_key=True),
    Column('semestre_id', Integer, ForeignKey('semestres.id', ondelete='CASCADE'), primary_key=True)
)


class Groupe(Base):
    __tablename__ = "groupes"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String(50), nullable=False)  # Groupe A, Groupe B, etc.
    code = Column(String(20), index=True)

    # Foreign Keys
    enseignant_responsable_id = Column(Integer, ForeignKey("users.id"))

    # Details
    capacite_max = Column(Integer)
    salle_principale = Column(String(50))  # Main classroom for this group
    annee_universitaire = Column(String(9), nullable=False)  # "2024-2025"

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    semestres = relationship("Semestre", secondary=groupe_semestres, back_populates="groupes")
    enseignant_responsable = relationship("User")
    etudiants = relationship("Etudiant", back_populates="groupe", cascade="all, delete-orphan")
    presences = relationship("Presence", back_populates="groupe", cascade="all, delete-orphan")
    notes = relationship("Note", back_populates="groupe", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Groupe(nom='{self.nom}', semestres={[s.nom for s in self.semestres]})>"