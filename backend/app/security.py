from secrets import token_hex
from time import time
from typing import Any

from jose import JWTError, jwt
from passlib.context import CryptContext
from passlib.exc import UnknownHashError
from sqlalchemy.orm import Session

from .config import settings
from .models import LoginSession

ALGORITHM = "HS256"
# NOTE: bcrypt backend is failing in some environments due to the 72-byte limit behavior.
# pbkdf2_sha256 is a pure-passlib implementation and avoids that runtime failure.
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except (UnknownHashError, ValueError):
        return False


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def _start_session(db: Session, claims: dict[str, Any], minutes: int, user_id: int | None) -> str:
    now = int(time())
    session_id = token_hex(32)
    expiry = now + minutes * 60
    token = jwt.encode({**claims, "exp": expiry, "jti": session_id}, settings.secret_key, algorithm=ALGORITHM)
    db.query(LoginSession).filter(LoginSession.expires_at <= now).delete(synchronize_session=False)
    db.add(LoginSession(session_id=session_id, user_id=user_id, expires_at=expiry))
    db.commit()
    return token


def create_access_token(db: Session, subject: int, email: str) -> str:
    return _start_session(db, {"sub": str(subject), "email": email}, settings.access_token_exp_minutes, subject)


def create_admin_token(db: Session) -> str:
    claims = {"admin": True, "email": settings.admin_email, "name": settings.admin_name}
    return _start_session(db, claims, settings.admin_token_exp_minutes, None)


def decode_access_token(db: Session, token: str) -> dict[str, Any]:
    payload = jwt.decode(token, settings.secret_key, algorithms=[ALGORITHM],
                         options={"require_exp": True, "require_jti": True})
    session = db.get(LoginSession, payload["jti"])
    if not session or session.expires_at <= int(time()):
        raise JWTError("Session unavailable")
    if session.user_id is None:
        if payload.get("admin") is not True or "sub" in payload:
            raise JWTError("Invalid session type")
    elif payload.get("sub") != str(session.user_id) or "admin" in payload:
        raise JWTError("Invalid session owner")
    return payload


def revoke_user_sessions(db: Session, user_id: int) -> None:
    db.query(LoginSession).filter(LoginSession.user_id == user_id).delete(synchronize_session=False)
