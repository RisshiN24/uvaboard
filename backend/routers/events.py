from datetime import datetime, timezone
from io import BytesIO
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from PIL import Image, UnidentifiedImageError
from starlette.concurrency import run_in_threadpool

from ..schemas import EventIDs, TagName, TagNames
from ..security import CurrentUser

router = APIRouter(prefix="/events", tags=["Events"])
POSTER_MAX_BYTES = 1_000_000
POSTER_FORMATS = {"image/jpeg": "JPEG", "image/png": "PNG"}


def validate_poster(poster: UploadFile) -> bytes:
    data = poster.file.read(POSTER_MAX_BYTES + 1)
    if len(data) > POSTER_MAX_BYTES:
        raise HTTPException(413, "Poster must be 1 MB (1,000,000 bytes) or smaller.")
    expected_format = POSTER_FORMATS.get(poster.content_type or "")
    if expected_format is None:
        raise HTTPException(415, "Poster must be a JPEG or PNG image.")
    try:
        with Image.open(BytesIO(data), formats=[expected_format]) as image:
            if expected_format == "PNG":
                image.verify()
            else:
                image.load()
    except UnidentifiedImageError as exc:
        raise HTTPException(415, "Poster contents must match the declared image type.") from exc
    except (OSError, SyntaxError, ValueError, Image.DecompressionBombError) as exc:
        raise HTTPException(422, "Poster contains invalid image data.") from exc
    return data


@router.get("")
async def list_events(
    name: Annotated[str | None, Query(max_length=200)] = None,
    tags: Annotated[list[TagName] | None, Query()] = None,
    org: Annotated[str | None, Query(max_length=200)] = None,
):
    current_time = datetime.now(timezone.utc)
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Event listing is not implemented.")


@router.post("", status_code=201)
async def create_event(
    user_id: CurrentUser,
    name: Annotated[str, Form(max_length=200)],
    poster: Annotated[UploadFile, File()],
    event_date: Annotated[datetime, Form()],
    tags: Annotated[list[TagName] | None, Form()] = None,
    org_name: Annotated[str | None, Form(max_length=200)] = None,
):
    poster_bytes = await run_in_threadpool(validate_poster, poster)
    event_id = uuid4()
    creation_date = datetime.now(timezone.utc)
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Event creation is not implemented.")


@router.delete("", status_code=204)
async def delete_events(data: EventIDs, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Event deletion is not implemented.")


@router.patch("/{event_id}")
async def update_event(
    event_id: UUID,
    user_id: CurrentUser,
    name: Annotated[str | None, Form(max_length=200)] = None,
    poster: Annotated[UploadFile | None, File()] = None,
    event_date: Annotated[datetime | None, Form()] = None,
):
    poster_bytes = await run_in_threadpool(validate_poster, poster) if poster is not None else None
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Event updates are not implemented.")


@router.post("/{event_id}/tags", status_code=201)
async def add_event_tags(event_id: UUID, data: TagNames, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Event tag creation is not implemented.")


@router.delete("/{event_id}/tags", status_code=204)
async def delete_event_tags(event_id: UUID, data: TagNames, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Event tag deletion is not implemented.")
