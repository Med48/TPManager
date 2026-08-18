from pydantic import BaseModel, Field, computed_field
from typing import Optional
from datetime import datetime


class UserBase(BaseModel):
    username: str
    email: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    is_admin: bool = False
    is_active: bool = True
    department: Optional[str] = None
    speciality: Optional[str] = None


class UserCreate(UserBase):
    password: str


class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    is_admin: Optional[bool] = None
    is_active: Optional[bool] = None
    department: Optional[str] = None
    speciality: Optional[str] = None
    password: Optional[str] = None


class UserInDB(UserBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class User(UserInDB):
    @computed_field
    @property
    def role(self) -> str:
        return "admin" if self.is_admin else "teacher"

    @computed_field
    @property
    def nom(self) -> str:
        return self.last_name or ""

    @computed_field
    @property
    def prenom(self) -> str:
        return self.first_name or ""

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[int] = None


class LoginRequest(BaseModel):
    username: str
    password: str