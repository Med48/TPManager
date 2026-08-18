from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class TeacherModuleBase(BaseModel):
    user_id: int
    module_id: int
    annee_universitaire: str


class TeacherModuleCreate(TeacherModuleBase):
    pass


class TeacherModuleUpdate(BaseModel):
    user_id: Optional[int] = None
    module_id: Optional[int] = None
    annee_universitaire: Optional[str] = None


class TeacherModuleInDB(TeacherModuleBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TeacherModule(TeacherModuleInDB):
    pass


class TeacherModuleWithDetails(TeacherModule):
    """TeacherModule with teacher and module details"""
    teacher_name: str
    module_name: str
    module_code: str
    semestre_name: str
    filiere_name: str