"""Password hashing, JWT tokens, and the current-user / role dependencies."""
import uuid
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from bson import ObjectId

from .config import get_settings
from .db import get_db

_bearer = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:
        return False


def _secret() -> str:
    secret = get_settings().jwt_secret
    if len(secret) < 32:
        raise RuntimeError("JWT_SECRET must be set to at least 32 characters")
    return secret


def create_token(user_id: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "jti": uuid.uuid4().hex,
        "iat": now,
        "exp": now + timedelta(minutes=get_settings().jwt_expire_minutes),
    }
    return jwt.encode(payload, _secret(), algorithm="HS256")


def decode_token(token: str) -> dict:
    return jwt.decode(token, _secret(), algorithms=["HS256"], options={"require": ["exp", "sub", "jti"]})


_UNAUTH = HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated", headers={"WWW-Authenticate": "Bearer"})


def current_user(creds: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> dict:
    if creds is None:
        raise _UNAUTH
    try:
        payload = decode_token(creds.credentials)
    except jwt.PyJWTError:
        raise _UNAUTH
    db = get_db()
    if db.revoked_tokens.find_one({"jti": payload["jti"]}):
        raise _UNAUTH
    try:
        user = db.users.find_one({"_id": ObjectId(payload["sub"])})
    except Exception:
        user = None
    if not user or not user.get("active", True):
        raise _UNAUTH
    user["_token"] = payload
    return user


def require_analyst(user: dict = Depends(current_user)) -> dict:
    if user.get("role") != "analyst":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only analysts can perform this action")
    return user
