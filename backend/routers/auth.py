from datetime import datetime, timezone
from typing import Literal
from uuid import UUID, uuid4

from fastapi import APIRouter
from pydantic import BaseModel, EmailStr, Field, SecretStr, field_validator
from starlette.concurrency import run_in_threadpool

from ..db.auth import db_get_user_hashed_password
from ..db.tags import db_check_tag
from ..db.users import db_add_interests, db_create_user
from ..errors import connection_error, tag_not_found
from ..schemas import Name, RequestBody, TagID
from ..security import hash_password, issue_access_token, unauthorized, verify_password

router = APIRouter(prefix="/auth", tags=["Authentication"])


class Login(RequestBody):
    email: EmailStr = Field(max_length=200)
    password: SecretStr


class Signup(Login):
    name: Name
    tag_ids: list[TagID]

    @field_validator("email")
    @classmethod
    def require_uva_email(cls, email: str) -> str:
        if not email.lower().endswith("@virginia.edu"):
            raise ValueError("Email must end in @virginia.edu.")
        return email


class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"]


@router.post("/login", response_model=TokenResponse)
async def login(data: Login) -> dict[str, str]:
    invalid_credentials = "Invalid email or password."
    try:
        row = await db_get_user_hashed_password(data.email)
    except Exception:
        raise connection_error()
    if not isinstance(row, dict):
        raise unauthorized(invalid_credentials)

    raw_user_id = row.get("user_id")
    stored_hash = row.get("hashed_password")
    if not isinstance(raw_user_id, (str, UUID)) or not isinstance(stored_hash, str) or not stored_hash:
        raise unauthorized(invalid_credentials)
    try:
        user_id = UUID(str(raw_user_id))
    except ValueError:
        raise unauthorized(invalid_credentials)

    if not await run_in_threadpool(
        verify_password, data.password.get_secret_value(), stored_hash
    ):
        raise unauthorized(invalid_credentials)
    return issue_access_token(user_id)


@router.post("/signup", status_code=201, response_model=TokenResponse)
async def signup(data: Signup) -> dict[str, str]:
    user_id = uuid4()
    creation_date = datetime.now(timezone.utc)
    hashed_password = await run_in_threadpool(hash_password, data.password.get_secret_value())
    account_created = False

    for tag_id in data.tag_ids:
        try:
            found_tag_id = await db_check_tag(tag_id)
        except Exception:
            raise connection_error()
        if found_tag_id is None:
            raise tag_not_found()

    try:
        # TODO: This is potentially problematic if only create_user() runs and then we have a crash
        await db_create_user(user_id, data.name, data.email, creation_date, data.password)
        await db_add_interests(user_id, data.tag_ids)
    except Exception:
        raise connection_error()

    return issue_access_token(user_id)
