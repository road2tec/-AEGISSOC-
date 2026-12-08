from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field
from pymongo.errors import DuplicateKeyError

from ..audit import audit
from ..config import get_settings
from ..db import get_db
from ..ratelimit import limit_auth
from ..security import create_token, current_user, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


def _out(user: dict, token: str) -> dict:
    return {"token": token, "user": {"name": user["name"], "email": user["email"], "role": user["role"]}}


@router.post("/register", status_code=201, dependencies=[Depends(limit_auth)])
def register(body: RegisterIn):
    role = get_settings().default_role if get_settings().default_role in ("viewer", "analyst") else "viewer"
    user = {
        "name": body.name.strip(),
        "email": body.email.lower(),
        "password_hash": hash_password(body.password),
        "role": role,
        "active": True,
        "created_at": datetime.now(timezone.utc),
    }
    try:
        user["_id"] = get_db().users.insert_one(user).inserted_id
    except DuplicateKeyError:
        raise HTTPException(409, "An account with this email already exists")
    audit("register", user["email"])
    return _out(user, create_token(str(user["_id"])))


@router.post("/login", dependencies=[Depends(limit_auth)])
def login(body: LoginIn):
    user = get_db().users.find_one({"email": body.email.lower()})
    if not user or not verify_password(body.password, user["password_hash"]) or not user.get("active", True):
        audit("login_failed", body.email.lower())
        raise HTTPException(401, "Invalid email or password")
    audit("login", user["email"])
    return _out(user, create_token(str(user["_id"])))


@router.post("/logout")
def logout(user: dict = Depends(current_user)):
    tok = user["_token"]
    get_db().revoked_tokens.update_one(
        {"jti": tok["jti"]},
        {"$setOnInsert": {"jti": tok["jti"], "expires_at": datetime.fromtimestamp(tok["exp"], timezone.utc)}},
        upsert=True,
    )
    audit("logout", user["email"])
    return {"ok": True}


@router.get("/me")
def me(user: dict = Depends(current_user)):
    return {"name": user["name"], "email": user["email"], "role": user["role"]}
