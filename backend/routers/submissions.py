from datetime import datetime, timezone
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException
from pydantic import Field

from ..errors import connection_error
from ..schemas import RequestBody, ShortText
from ..security import OptionalUser, unauthorized
from ..db.submissions import db_create_feedback, db_create_report

router = APIRouter(tags=["Feedback and reports"])


class Submission(RequestBody):
    event_id: UUID | None = None
    user_id: UUID | None = None


class Feedback(Submission):
    content: ShortText
    stars: Annotated[int, Field(strict=True, ge=1, le=5)]


class Report(Submission):
    category: Annotated[str, Field(max_length=36)]
    notes: ShortText


def check_submitter(user_id: UUID | None, actor_id: UUID | None) -> None:
    if user_id is not None:
        if actor_id is None:
            raise unauthorized()
        if user_id != actor_id:
            raise HTTPException(403, "You can only submit under your own user ID.")


@router.post("/feedback", status_code=201)
async def create_feedback(data: Feedback, actor_id: OptionalUser):
    check_submitter(data.user_id, actor_id)
    feedback_id = uuid4()
    submit_date = datetime.now(timezone.utc)
    try:
        await db_create_feedback(feedback_id, data.content, data.stars, submit_date, data.event_id, data.user_id)
    except Exception:
        raise connection_error()


@router.post("/reports", status_code=201)
async def create_report(data: Report, actor_id: OptionalUser):
    check_submitter(data.user_id, actor_id)
    report_id = uuid4()
    submit_date = datetime.now(timezone.utc)
    try:
        await db_create_report(report_id, data.notes, data.category, submit_date, data.event_id, data.user_id)
    except Exception:
        raise connection_error()
