from fastapi import APIRouter

from app.api.v1.endpoints import auth, teacher, admin

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["authentication"])
api_router.include_router(teacher.router, prefix="/teacher", tags=["teacher"])
api_router.include_router(admin.router, prefix="/admin", tags=["admin"])  # Admin endpoints re-enabled