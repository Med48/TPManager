from sqlalchemy import Column, Integer, String, ForeignKey, UniqueConstraint, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class TeacherModule(Base):
    __tablename__ = "teacher_modules"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    module_id = Column(Integer, ForeignKey("modules.id"), nullable=False)
    annee_universitaire = Column(String(9), nullable=False)  # Format: "2023-2024"

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    teacher = relationship("User", back_populates="teacher_modules")
    module = relationship("Module", back_populates="teacher_modules")

    # Ensure a teacher can't be assigned to the same module twice in the same year
    __table_args__ = (
        UniqueConstraint('user_id', 'module_id', 'annee_universitaire',
                        name='unique_teacher_module_year'),
    )