import hashlib
import hmac
import re
import secrets
import time

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.security import HTTPBearer
from pydantic import BaseModel, ConfigDict, Field, SecretStr
from sqlalchemy import Column, ForeignKey, Integer, String, Table, delete, insert, select
from sqlalchemy.exc import IntegrityError

from app import db

router = APIRouter(prefix="/api/v1/auth")
accounts = Table("accounts", db.metadata,
                 Column("id", String, primary_key=True),
                 Column("email", String, unique=True, nullable=False),
                 Column("salt", String, nullable=False),
                 Column("password_hash", String, nullable=False))
sessions = Table("account_sessions", db.metadata,
                 Column("digest", String, primary_key=True),
                 Column("account_id", ForeignKey("accounts.id"), nullable=False),
                 Column("expires", Integer, nullable=False))
bearer = HTTPBearer(auto_error=False, description="Account session issued by login or registration.")


class Credentials(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: str = Field(max_length=254)
    password: SecretStr = Field(min_length=8, max_length=256)


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def password_hash(password, salt):
    return hashlib.scrypt(password.get_secret_value().encode(), salt=bytes.fromhex(salt),
                          n=32768, r=8, p=1, maxmem=64 * 1024 * 1024).hex()


def session(conn, account_id, response):
    token = secrets.token_urlsafe(32)
    now = int(time.time())
    conn.execute(delete(sessions).where(sessions.c.expires <= now))
    conn.execute(insert(sessions).values(digest=digest(token), account_id=account_id, expires=now + 43200))
    response.headers["Cache-Control"] = "no-store"
    return {"access_token": token, "account_id": account_id}


def resolve_session(token):
    with db.engine.connect() as conn:
        account = conn.scalar(select(sessions.c.account_id).where(
            sessions.c.digest == digest(token), sessions.c.expires > int(time.time())))
    if account is None:
        raise HTTPException(401, "Session expired. Sign in again.")
    return account


@router.post("/register", status_code=201)
def register(body: Credentials, response: Response):
    email = body.email.strip().casefold()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise HTTPException(422, "Enter a valid email address.")
    account = secrets.token_hex(16)
    salt = secrets.token_hex(16)
    hashed = password_hash(body.password, salt)
    try:
        with db.engine.begin() as conn:
            conn.execute(insert(accounts).values(id=account, email=email, salt=salt, password_hash=hashed))
            return session(conn, account, response)
    except IntegrityError:
        raise HTTPException(409, "An account with this email already exists.") from None


@router.post("/login")
def login(body: Credentials, response: Response):
    with db.engine.connect() as conn:
        row = conn.execute(select(accounts).where(accounts.c.email == body.email.strip().casefold())).mappings().first()
    hashed = password_hash(body.password, row["salt"] if row else "00" * 16)
    if not row or not hmac.compare_digest(hashed, row["password_hash"]):
        raise HTTPException(401, "Incorrect email or password.")
    with db.engine.begin() as conn:
        return session(conn, row["id"], response)


@router.post("/logout", status_code=204)
def logout(credentials=Depends(bearer)):
    if credentials:
        with db.engine.begin() as conn:
            conn.execute(delete(sessions).where(sessions.c.digest == digest(credentials.credentials)))
    return Response(status_code=204)
