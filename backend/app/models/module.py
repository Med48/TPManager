from sqlalchemy import Column, Integer, String, ForeignKey, Text, Float, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class Module(Base):
    __tablename__ = "modules"

    id = Column(Integer, primary_key=True, index=True)
    nom = Column(String(100), nullable=False)
    code = Column(String(20), unique=True, index=True, nullable=False)

    # Foreign Keys
    semestre_id = Column(Integer, ForeignKey("semestres.id"), nullable=False)
    filiere_id = Column(Integer, ForeignKey("filieres.id"), nullable=False)

    # Critical field for dynamic columns
    nombre_seances_tp = Column(Integer, nullable=False, default=12)

    # Details
    credits = Column(Integer)
    coefficient = Column(Float)
    objectifs = Column(Text)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    semestre = relationship("Semestre", back_populates="modules")
    filiere = relationship("Filiere")
    teacher_modules = relationship("TeacherModule", back_populates="module")

    def __repr__(self):
        return f"<Module(code='{self.code}', nom='{self.nom}')>"