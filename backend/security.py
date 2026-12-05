import os
from datetime import datetime, timedelta, timezone
from typing import Annotated
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pwdlib import PasswordHash

ALGORITHM = "HS256"
TOKEN_LIFETIME = timedelta(minutes=30)
bearer = HTTPBearer(auto_error=False)
password_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, stored_hash: str) -> bool:
    return password_hasher.verify(password, stored_hash)


def signing_key() -> str:
    key = os.environ.get("UVABOARD_JWT_SECRET")
    if not key or len(key.encode()) < 32:
        raise HTTPException(503, "JWT signing is not configured.")
    return key


def issue_access_token(user_id: UUID) -> dict[str, str]:
    token = jwt.encode(
        {"sub": str(user_id), "exp": datetime.now(timezone.utc) + TOKEN_LIFETIME},
        signing_key(),
        algorithm=ALGORITHM,
    )
    return {"access_token": token, "token_type": "bearer"}


def unauthorized(detail: str = "A valid bearer token is required.") -> HTTPException:
    return HTTPException(401, detail, headers={"WWW-Authenticate": "Bearer"})


def optional_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> UUID | None:
    if credentials is None:
        return None
    try:
        claims = jwt.decode(
            credentials.credentials,
            signing_key(),
            algorithms=[ALGORITHM],
            options={"require": ["exp", "sub"]},
        )
        return UUID(claims["sub"])
    except (jwt.InvalidTokenError, ValueError) as exc:
        raise unauthorized() from exc


OptionalUser = Annotated[UUID | None, Depends(optional_user)]


def current_user(user_id: OptionalUser) -> UUID:
    if user_id is None:
        raise unauthorized()
    return user_id


CurrentUser = Annotated[UUID, Depends(current_user)]
