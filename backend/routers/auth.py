from datetime import datetime, timezone
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException
from pydantic import EmailStr, Field, SecretStr, field_validator

from ..schemas import Name, RequestBody, TagName
from ..security import hash_password, issue_access_token, unauthorized, verify_password

router = APIRouter(prefix="/auth", tags=["Authentication"])


class Login(RequestBody):
    email: EmailStr = Field(max_length=200)
    password: SecretStr


class Signup(Login):
    name: Name
    tags: list[TagName]

    @field_validator("email")
    @classmethod
    def require_uva_email(cls, email: str) -> str:
        if not email.lower().endswith("@virginia.edu"):
            raise ValueError("Email must end in @virginia.edu.")
        return email


@router.post("/login")
def login(data: Login) -> dict[str, str]:
    user_id: UUID | None = None
    stored_hash: str | None = None
    # TODO: See planning-backend.md for DB checks and logic.
    if user_id is None or stored_hash is None:
        raise HTTPException(501, "Account lookup is not implemented.")
    if not verify_password(data.password.get_secret_value(), stored_hash):
        raise unauthorized("Invalid email or password.")
    return issue_access_token(user_id)


@router.post("/signup", status_code=201)
def signup(data: Signup) -> dict[str, str]:
    user_id = uuid4()
    creation_date = datetime.now(timezone.utc)
    hashed_password = hash_password(data.password.get_secret_value())
    account_created = False
    # TODO: See planning-backend.md for DB checks and logic.
    if not account_created:
        raise HTTPException(501, "Account creation is not implemented.")
    return issue_access_token(user_id)
