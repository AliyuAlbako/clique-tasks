
from datetime import datetime, timedelta, timezone
from uuid import uuid4
from app.core.dependencies import get_db, get_current_user

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Response,
    status,
    Request,
)
from fastapi.security import HTTPBearer
from jose import JWTError, jwt
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.dependencies import get_db
from app.core.jwt import (
    ALGORITHM,
    create_access_token,
    create_refresh_token,
)
from app.core.security import hash_password, verify_password
from app.models import User, RefreshSession
from app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    UserResponse,
    TokenResponse,
)

router = APIRouter()

# Local development: secure=False.
# Change to True when deploying behind HTTPS.
COOKIE_SECURE = settings.COOKIE_SECURE

COOKIE_NAME = "refresh_token"
COOKIE_PATH = "/api/auth"


def set_refresh_cookie(response: Response, token: str):
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        path=COOKIE_PATH,
    )


def clear_refresh_cookie(response: Response):
    response.delete_cookie(
        key=COOKIE_NAME,
        path=COOKIE_PATH,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
    )


def create_session(db: Session, user_id: int):
    token_id = str(uuid4())

    expires_at = datetime.now(timezone.utc) + timedelta(
        days=settings.REFRESH_TOKEN_EXPIRE_DAYS
    )

    session = RefreshSession(
        user_id=user_id,
        token_id=token_id,
        expires_at=expires_at,
    )

    db.add(session)

    return token_id


def decode_refresh_token(token: str):
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[ALGORITHM],
        )

        if payload.get("type") != "refresh":
            raise ValueError("Invalid token type")

        user_id = int(payload["sub"])
        token_id = payload["jti"]

        return user_id, token_id

    except (JWTError, ValueError, KeyError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    data: RegisterRequest,
    db: Session = Depends(get_db),
):
    if len(data.password.encode("utf-8")) > 72:
        raise HTTPException(
            status_code=400,
            detail="Password must not exceed 72 bytes",
        )

    email = str(data.email).strip().lower() if data.email else None
    username = data.username.strip().lower() if data.username else None

    conditions = []

    if email:
        conditions.append(func.lower(User.email) == email)

    if username:
        conditions.append(func.lower(User.username) == username)

    existing_user = db.scalar(
        select(User).where(or_(*conditions))
    )

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email or username is already registered",
        )

    user = User(
        full_name=data.full_name.strip(),
        email=email,
        username=username,
        password_hash=hash_password(data.password),
    )

    try:
        db.add(user)
        db.commit()
        db.refresh(user)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Email or username is already registered",
        )

    return user


@router.post("/login", response_model=TokenResponse)
def login(
    data: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    identifier = data.identifier.strip().lower()

    user = db.scalar(
        select(User).where(
            or_(
                func.lower(User.email) == identifier,
                func.lower(User.username) == identifier,
            )
        )
    )

    if (
        not user
        or not user.is_active
        or not verify_password(data.password, user.password_hash)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email/username or password",
        )

    token_id = create_session(db, user.id)

    refresh_token = create_refresh_token(
        user_id=user.id,
        token_id=token_id,
    )

    access_token = create_access_token(user.id)

    db.commit()

    set_refresh_cookie(response, refresh_token)

    return {
        "access_token": access_token,
        "token_type": "bearer",
    }



@router.post("/refresh", response_model=TokenResponse)
def refresh_access_token(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    old_token = request.cookies.get(COOKIE_NAME)

    if not old_token:
        raise HTTPException(
            status_code=401,
            detail="Refresh token is missing",
        )

    user_id, token_id = decode_refresh_token(old_token)

    session = db.scalar(
        select(RefreshSession)
        .where(RefreshSession.token_id == token_id)
        .with_for_update()
    )

    now = datetime.now(timezone.utc)

    if (
        not session
        or session.user_id != user_id
        or session.revoked_at is not None
    ):
        raise HTTPException(
            status_code=401,
            detail="Refresh session is invalid or revoked",
        )

    expires_at = session.expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if expires_at <= now:
        raise HTTPException(
            status_code=401,
            detail="Refresh session has expired",
        )

    user = db.get(User, user_id)

    if not user or not user.is_active:
        raise HTTPException(
            status_code=401,
            detail="User account is unavailable",
        )

    # Revoke the old session before creating its replacement.
    session.revoked_at = now

    new_token_id = create_session(db, user.id)

    new_refresh_token = create_refresh_token(
        user_id=user.id,
        token_id=new_token_id,
    )

    new_access_token = create_access_token(user.id)

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not refresh session",
        )

    set_refresh_cookie(response, new_refresh_token)

    return {
        "access_token": new_access_token,
        "token_type": "bearer",
    }


@router.post("/logout")
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    old_token = request.cookies.get(COOKIE_NAME)

    if old_token:
        try:
            user_id, token_id = decode_refresh_token(old_token)

            session = db.scalar(
                select(RefreshSession).where(
                    RefreshSession.token_id == token_id,
                    RefreshSession.user_id == user_id,
                )
            )

            if session and session.revoked_at is None:
                session.revoked_at = datetime.now(timezone.utc)
                db.commit()

        except HTTPException:
            db.rollback()

    clear_refresh_cookie(response)

    return {"message": "Successfully logged out"}

@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: User = Depends(get_current_user),
):
    return current_user
