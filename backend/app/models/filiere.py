from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class Filiere(Base):
    __tablename__ = "filieres"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String(100), nullable=False)
    code = Column(String(10), unique=True, index=True, nullable=False)

    # Details
    description = Column(Text)
    responsable = Column(String(100))
    departement = Column(String(100))
    niveau_diplome = Column(String(50))  # Licence, Master, etc.
    duree_formation = Column(Integer)  # En semestres

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    semestres = relationship("Semestre", back_populates="filiere", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Filiere(code='{self.code}', nom='{self.nom}')>"