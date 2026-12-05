from datetime import datetime, timezone
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import EmailStr, Field, SecretStr, field_validator
from starlette.concurrency import run_in_threadpool

from ..db.auth import get_user_hashed_password
from ..db.tags import check_tag
from ..db.users import create_interests, create_user
from ..errors import connection_error, id_lookup_pending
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


@router.post("/login")
async def login(data: Login) -> dict[str, str]:
    user_id: UUID | None = None
    stored_hash: str | None = None
    try:
        user_id, stored_hash = await get_user_hashed_password(data.email)
    except Exception:
        raise connection_error()
    if not await run_in_threadpool(verify_password, data.password.get_secret_value(), stored_hash):
        raise unauthorized("Invalid email or password.")
    return issue_access_token(user_id)


@router.post("/signup", status_code=201, dependencies=[Depends(id_lookup_pending)])
async def signup(data: Signup) -> dict[str, str]:
    # TODO: Update the handwritten signup logic to use tag_ids, then remove the dependency.
    user_id = uuid4()
    creation_date = datetime.now(timezone.utc)
    hashed_password = await run_in_threadpool(hash_password, data.password.get_secret_value())
    account_created = False
    tag_ids = []
    # First, verify that tag names are proper, save tag IDs
    for tag_name in data.tags:
        try:
            tag_id = await check_tag(tag_name)
            if tag_id is None:
                raise HTTPException(404, "Not all tags provided are proper.")
            tag_ids.add(tag_id)
        except Exception:
            raise connection_error()
    # Now, once all tag_ids are collected, we can actually create the user and create user interests
    # We can only create interests after the user has been created
    try:
        await create_user(user_id, data.name, data.email, creation_date, data.hashed_password)
        await create_interests(user_id, tag_ids)
    except Exception:
        raise connection_error()

    return issue_access_token(user_id)
