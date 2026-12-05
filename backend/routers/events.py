from datetime import datetime, timezone
from io import BytesIO
from typing import Annotated
from uuid import UUID, uuid4

import mysql.connector.aio
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from PIL import Image, UnidentifiedImageError
from starlette.concurrency import run_in_threadpool

from ..db.config import db_config
from ..db.events import get_events
from ..db.orgs import is_org_admin
from ..db.tags import check_tag

from ..schemas import EventIDs, OrgID, TagID, TagIDs
from ..security import CurrentUser
from ..errors import connection_error, id_lookup_pending

router = APIRouter(prefix="/events", tags=["Events"])
POSTER_MAX_BYTES = 1_000_000
POSTER_FORMATS = {"image/jpeg": "JPEG", "image/png": "PNG"}

async def check_event(event_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "SELECT event_id FROM Events WHERE event_id = %s"
            try:
                await cur.execute(query, (event_id,))
                res = await cur.fetchone()
            except mysql.connector.Error:
                raise Exception
            return res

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
    tag_ids: Annotated[list[TagID] | None, Query()] = None,
    org_id: Annotated[OrgID | None, Query()] = None,
):
    current_time = datetime.now(timezone.utc)
    try:
        res = await get_events(name, tag_ids, current_time)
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

    try:
        admin_status = await is_org_admin(user_id, org_id)
        if not admin_status:
             raise HTTPException(403, "Not authorized to link this event to specified org.")
        for tag_id in requested_tag_ids:
            found_tag_id = await check_tag(tag_id)
            if found_tag_id is None:
                raise HTTPException(404, "Not all tags provided are proper.")
        
        # If requested tag_ids and org_id are valid, then create event

        await create_event(event_id, name, poster, event_date, creation_date, user_id, requested_tag_ids, org_id)
    except Exception:
        connection_error()
    


@router.delete("", status_code=204)
async def delete_events(data: EventIDs, user_id: CurrentUser):
    # Verify event_ids are good using check_event()
    try:
        for event_id in data.event_ids:
            found_event_id = await check_event(event_id)
            if found_event_id is None:
                raise HTTPException(404, "Not all events provided are proper.")
        await delete_events(user_id, event_ids)
        await cnx.commit()
    except Exception:
        connection_error()


@router.patch("/{event_id}")
async def update_event(
    event_id: UUID,
    user_id: CurrentUser,
    name: Annotated[str | None, Form(max_length=200)] = None,
    poster: Annotated[UploadFile | None, File()] = None,
    event_date: Annotated[datetime | None, Form()] = None,
):
    poster_bytes = await run_in_threadpool(validate_poster, poster) if poster is not None else None
    
    # TODO: Update the handwritten org update logic to use org_id, then remove the dependency.
    try:
        found_event_id = await check_event(event_id)
    except Exception:
        raise connection_error()

    if found_event_id is None:
        raise HTTPException(404, "Event presented is not valid.")

    try:
        await update_event(event_id, user_id, name, poster, event_date)
    except Exception:
        raise connection_error()


@router.post("/{event_id}/tags", status_code=201)
async def add_event_tags(event_id: UUID, data: TagIDs, user_id: CurrentUser):
    try:
        for tag_id in data.tag_ids:
            found_tag_id = await check_tag(tag_id)
            if found_tag_id is None:
                raise HTTPException(404, "Not all tags provided are proper.")
        await add_event_tags(event_id, tag_ids)
    except Exception:
        connection_error()



@router.delete("/{event_id}/tags", status_code=204)
async def delete_event_tags(event_id: UUID, data: TagIDs, user_id: CurrentUser):
    try:
        for tag_id in data.tag_ids:
            found_tag_id = await check_tag(tag_id)
            if found_tag_id is None:
                raise HTTPException(404, "Not all tags provided are proper.")
        await delete_event_tags(event_id, tag_ids)
    except Exception:
        connection_error()
