import logging
from collections.abc import Awaitable, Callable
from datetime import datetime, timezone
from time import perf_counter
from typing import Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.routing import APIRoute
from pydantic import BaseModel, EmailStr, Field, SecretStr, field_validator
from starlette.concurrency import run_in_threadpool
from starlette.exceptions import HTTPException

from ..db.auth import db_get_user_hashed_password
from ..db.tags import db_check_tag
from ..db.users import db_add_interests, db_create_user
from ..errors import connection_error, tag_not_found
from ..schemas import Name, RequestBody, TagID
from ..security import hash_password, issue_access_token, unauthorized, verify_password

logger = logging.getLogger("uvicorn.error.uvaboard.auth")


class AuthLoggingRoute(APIRoute):
    def get_route_handler(self) -> Callable[[Request], Awaitable[Response]]:
        handler = super().get_route_handler()

        async def log_outcome(request: Request) -> Response:
            start = perf_counter()
            try:
                response = await handler(request)
            except HTTPException as exc:
                log_status(exc.status_code, start)
                raise
            except RequestValidationError:
                log_status(422, start)
                raise
            except Exception:
                log_status(500, start)
                raise

            log_status(response.status_code, start)
            return response

        def log_status(status_code: int, start: float) -> None:
            level = logging.ERROR if status_code >= 500 else logging.INFO
            logger.log(
                level,
                "Auth %s returned HTTP %d in %.1f ms",
                self.name,
                status_code,
                (perf_counter() - start) * 1000,
            )

        return log_outcome


router = APIRouter(prefix="/auth", tags=["Authentication"], route_class=AuthLoggingRoute)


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
    logger.info("Signup endpoint hit")
    user_id = uuid4()
    creation_date = datetime.now(timezone.utc)
    logger.info("Signup: hashing password")
    hashed_password = await run_in_threadpool(hash_password, data.password.get_secret_value())

    logger.info("Signup: checking requested tags")
    for tag_id in data.tag_ids:
        try:
            found_tag_id = await db_check_tag(str(tag_id))
        except Exception as exc:
            logger.error("Signup: tag check failed (%s)", type(exc).__name__)
            raise connection_error()
        if found_tag_id is None:
            logger.info("Signup: requested tag was not found")
            raise tag_not_found()

    stage = "creating account"
    try:
        logger.info("Signup: %s", stage)
        # TODO: This is potentially problematic if only create_user() runs and then we have a crash
        await db_create_user(str(user_id), data.name, data.email, creation_date, hashed_password)
        stage = "saving interests"
        logger.info("Signup: %s", stage)
        await db_add_interests(str(user_id), data.tag_ids)
    except Exception as exc:
        logger.error("Signup: error while %s (%s)", stage, type(exc).__name__)
        raise connection_error()

    logger.info("Signup: issuing access token")
    return issue_access_token(user_id)
