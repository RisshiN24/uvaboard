from datetime import datetime, timezone
from io import BytesIO
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from PIL import Image, UnidentifiedImageError
from starlette.concurrency import run_in_threadpool

from ..db.events import db_check_event, db_get_events, db_create_event, db_update_event, db_delete_events
from ..db.orgs import db_is_org_admin
from ..db.tags import db_check_tag

from ..schemas import EventDetails, EventIDs, EventTimestamp, OrgID, TagID
from ..security import CurrentUser
from ..errors import connection_error, event_not_found, org_admin_required, tag_not_found
from .logging import LoggingRoute

router = APIRouter(prefix="/events", tags=["Events"], route_class=LoggingRoute)
POSTER_MAX_BYTES = 1_000_000
POSTER_FORMATS = {"image/jpeg": "JPEG", "image/png": "PNG"}

def validate_poster(poster: UploadFile) -> bytes:
    data = poster.file.read(POSTER_MAX_BYTES + 1)
    if len(data) > POSTER_MAX_BYTES:
        raise HTTPException(413, "Poster must be at most 1 MB.")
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
        raise HTTPException(415, "Poster does not match its declared type.") from exc
    except (OSError, SyntaxError, ValueError, Image.DecompressionBombError) as exc:
        raise HTTPException(422, "Invalid poster image.") from exc
    return data


@router.get("", response_model=list[EventDetails], response_model_exclude_unset=True)
async def list_events(
    name: Annotated[str | None, Query(max_length=200)] = None,
    tag_ids: Annotated[list[TagID] | None, Query()] = None,
    event_id: Annotated[UUID | None, Query()] = None,
):
    current_time = datetime.now(timezone.utc)
    try:
        res = await db_get_events(event_id, name, tag_ids, current_time)
    except Exception:
        raise connection_error()
    return res


@router.post("", status_code=201, response_model=None)
async def create_event(
    user_id: CurrentUser,
    name: Annotated[str, Form(max_length=200)],
    poster: Annotated[UploadFile, File()],
    event_date: Annotated[EventTimestamp, Form()],
    requested_tag_ids: Annotated[list[TagID] | None, Form(alias="tag_ids")] = None,
    org_id: Annotated[OrgID | None, Form()] = None,
):

    poster_bytes = await run_in_threadpool(validate_poster, poster)
    event_id = uuid4()
    creation_date = datetime.now(timezone.utc)

    try:
        if org_id:
            admin_status = await db_is_org_admin(user_id, org_id)
            if not admin_status:
                raise org_admin_required()
        if requested_tag_ids:
            for tag_id in requested_tag_ids:
                found_tag_id = await db_check_tag(tag_id)
                if found_tag_id is None:
                    raise tag_not_found()

        # If requested tag_ids and org_id are valid, then create event

        await db_create_event(event_id, name, poster, event_date, creation_date, user_id, requested_tag_ids, org_id)
    except HTTPException:
        raise
    except Exception:
        raise connection_error()


@router.delete("", status_code=204, response_model=None)
async def delete_events(data: EventIDs, user_id: CurrentUser):
    # Verify event_ids are good using check_event()
    try:
        for event_id in data.event_ids:
            found_event_id = await db_check_event(event_id)
            if found_event_id is None:
                raise event_not_found()
        await db_delete_events(user_id, data.event_ids)
    except HTTPException:
        raise
    except Exception:
        raise connection_error()


@router.patch("/{event_id}", response_model=None)
async def update_event(
    event_id: UUID,
    user_id: CurrentUser,
    name: Annotated[str | None, Form(max_length=200)] = None,
    poster: Annotated[UploadFile | None, File()] = None,
    event_date: Annotated[EventTimestamp | None, Form()] = None,
    add_tag_ids: Annotated[list[TagID] | None, Form()] = None,
    remove_tag_ids: Annotated[list[TagID] | None, Form()] = None,
):
    poster_bytes = await run_in_threadpool(validate_poster, poster) if poster is not None else None

    try:
        found_event_id = await db_check_event(event_id)
    except Exception:
        raise connection_error()

    if found_event_id is None:
        raise event_not_found()

    # Verify tag_ids passed are good
    try:
        if add_tag_ids:
            for tag_id in add_tag_ids:
                found_tag_id = await db_check_tag(tag_id)
                if found_tag_id is None:
                    raise tag_not_found()
        if remove_tag_ids:
            for tag_id in remove_tag_ids:
                found_tag_id = await db_check_tag(tag_id)
                if found_tag_id is None:
                    raise tag_not_found()

        await db_update_event(event_id, name, poster_bytes, event_date, add_tag_ids, remove_tag_ids)
    except HTTPException:
        raise
    except Exception:
        raise connection_error()
