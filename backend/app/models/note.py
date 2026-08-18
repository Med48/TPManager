from sqlalchemy import Column, Integer, String, ForeignKey, Float, Boolean, Date, DateTime, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class Note(Base):
    __tablename__ = "notes"

    id = Column(Integer, primary_key=True, index=True)

    # Foreign Keys
    etudiant_id = Column(Integer, ForeignKey("etudiants.id"), nullable=False)
    groupe_id = Column(Integer, ForeignKey("groupes.id"), nullable=False)

    # Note info
    type_note = Column(String(50), nullable=False)  # tp, examen_pratique, rattrapage
    numero_seance = Column(Integer)  # Si c'est une note de TP
    note = Column(Float, nullable=False)
    note_sur = Column(Float, default=20.0, nullable=False)

    # Evaluation details
    date_evaluation = Column(Date, nullable=False)
    is_validated = Column(Boolean, default=False)
    commentaires = Column(Text)
    competences_evaluees = Column(Text)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    etudiant = relationship("Etudiant", back_populates="notes")
    groupe = relationship("Groupe", back_populates="notes")

    def __repr__(self):
        return f"<Note(etudiant_id={self.etudiant_id}, type='{self.type_note}', note={self.note}/{self.note_sur})>"