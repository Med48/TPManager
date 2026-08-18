from sqlalchemy import Column, Integer, String, ForeignKey, Boolean, Date, DateTime, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class Presence(Base):
    __tablename__ = "presences"

    id = Column(Integer, primary_key=True, index=True)

    # Foreign Keys
    etudiant_id = Column(Integer, ForeignKey("etudiants.id"), nullable=False)
    groupe_id = Column(Integer, ForeignKey("groupes.id"), nullable=False)

    # Session info
    numero_seance = Column(Integer, nullable=False)
    date_seance = Column(Date, nullable=False)

    # Presence status
    present = Column(Boolean, default=True, nullable=False)
    retard = Column(Boolean, default=False)
    retard_minutes = Column(Integer, default=0)

    # Absence info
    absence_justifiee = Column(Boolean, default=False)
    motif_absence = Column(Text)

    # Rattrapage
    rattrapage_effectue = Column(Boolean, default=False)
    date_rattrapage = Column(Date)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    etudiant = relationship("Etudiant", back_populates="presences")
    groupe = relationship("Groupe", back_populates="presences")

    def __repr__(self):
        return f"<Presence(etudiant_id={self.etudiant_id}, seance={self.numero_seance}, present={self.present})>"