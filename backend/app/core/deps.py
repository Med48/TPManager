from typing import Generator, Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import verify_token, verify_refresh_token
from app.models.user import User

security = HTTPBearer()


async def get_current_user(
    db: AsyncSession = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> User:
    print(f"DEBUG: get_current_user called")
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if not credentials:
        print("DEBUG: No credentials provided")
        raise credentials_exception

    print(f"DEBUG: Token received: {credentials.credentials[:20]}...")
    user_id = verify_token(credentials.credentials)
    if user_id is None:
        print("DEBUG: Token verification failed")
        raise credentials_exception

    print(f"DEBUG: Looking up user with ID: {user_id}")
    # Get user from database
    result = await db.execute(select(User).where(User.id == int(user_id)))
    user = result.scalar_one_or_none()

    if user is None:
        print(f"DEBUG: User not found in database for ID: {user_id}")
        raise credentials_exception

    if not user.is_active:
        print(f"DEBUG: User {user_id} is not active")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user"
        )

    print(f"DEBUG: User found: {user.username}, admin: {user.is_admin}")
    return user


async def get_current_admin_user(
    current_user: User = Depends(get_current_user)
) -> User:
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    return current_user


async def get_current_active_user(
    current_user: User = Depends(get_current_user)
) -> User:
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user"
        )
    return current_user


async def get_current_teacher_user(
    current_user: User = Depends(get_current_user)
) -> User:
    print(f"DEBUG: get_current_teacher_user called with user: {current_user.id if current_user else 'None'}")
    if not current_user.is_active:
        print(f"DEBUG: User {current_user.id} is not active")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user"
        )
    # Allow both teachers (non-admin) and admins to access teacher endpoints
    # This allows admins to test teacher functionality
    print(f"DEBUG: Teacher user authentication successful for user {current_user.id}")
    return current_user


async def get_user_from_refresh_token(
    db: AsyncSession = Depends(get_db),
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate refresh token",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if not credentials:
        raise credentials_exception

    user_id = verify_refresh_token(credentials.credentials)
    if user_id is None:
        raise credentials_exception

    # Get user from database
    result = await db.execute(select(User).where(User.id == int(user_id)))
    user = result.scalar_one_or_none()

    if user is None:
        raise credentials_exception

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user"
        )

    return user