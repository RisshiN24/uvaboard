from datetime import datetime, timezone
from io import BytesIO
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from PIL import Image, UnidentifiedImageError
from starlette.concurrency import run_in_threadpool

from ..db.events import get_events
from ..db.tags import check_tag

from ..schemas import EventIDs, OrgID, TagID, TagIDs
from ..security import CurrentUser
from ..errors import connection_error, id_lookup_pending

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


@router.get("", dependencies=[Depends(id_lookup_pending)])
async def list_events(
    name: Annotated[str | None, Query(max_length=200)] = None,
    tag_ids: Annotated[list[TagID] | None, Query()] = None,
    org_id: Annotated[OrgID | None, Query()] = None,
):
    # TODO: Update the handwritten event filters to use tag_ids and org_id, then remove the dependency.
    current_time = datetime.now(timezone.utc)
    # Recall that we want to be able to filter on name (search)
    # Filter on tags
    # Sort by events that happen after the current time
    # Sort in ascending order by event date
    try:
        res = await get_events(name, tags, current_time)
    except Exception:
        connection_error()
    return res

@router.post("", status_code=201)
async def create_event(
    user_id: CurrentUser,
    name: Annotated[str, Form(max_length=200)],
    poster: Annotated[UploadFile, File()],
    event_date: Annotated[datetime, Form()],
    requested_tag_ids: Annotated[list[TagID] | None, Form(alias="tag_ids")] = None,
    org_id: Annotated[OrgID | None, Form()] = None,
):
    # TODO: Wire the submitted tag IDs and org_id into the handwritten event creation logic.
    poster_bytes = await run_in_threadpool(validate_poster, poster)
    event_id = uuid4()
    creation_date = datetime.now(timezone.utc)
    # TODO: See planning-backend.md for DB checks and logic.



@router.delete("", status_code=204)
async def delete_events(data: EventIDs, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    pass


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


@router.post("/{event_id}/tags", status_code=201)
async def add_event_tags(event_id: UUID, data: TagIDs, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    pass


@router.delete("/{event_id}/tags", status_code=204)
async def delete_event_tags(event_id: UUID, data: TagIDs, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    pass
