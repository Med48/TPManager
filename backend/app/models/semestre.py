from sqlalchemy import Column, Integer, String, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class Semestre(Base):
    __tablename__ = "semestres"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String(50), nullable=False)  # S1, S2, S3, etc.
    numero = Column(Integer, nullable=False)

    # Foreign Keys
    filiere_id = Column(Integer, ForeignKey("filieres.id"), nullable=False)

    # Details
    credits_total = Column(Integer)
    duree_semaines = Column(Integer)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    filiere = relationship("Filiere", back_populates="semestres")
    modules = relationship("Module", back_populates="semestre", cascade="all, delete-orphan")
    groupes = relationship("Groupe", secondary="groupe_semestres", back_populates="semestres")

    def __repr__(self):
        return f"<Semestre(nom='{self.nom}', filiere_id={self.filiere_id})>"