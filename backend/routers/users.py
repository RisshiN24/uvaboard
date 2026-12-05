from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from ..errors import connection_error, id_lookup_pending
from ..schemas import EventIDs, Name, RequestBody, TagIDs
from ..security import CurrentUser
from ..db.tags import check_tag
from ..db.events import check_event
from ..db.users import (
    create_interests,
    create_saved_events,
    delete_saved_events,
    find_created_events,
    find_interests,
    find_saved_events,
)

router = APIRouter(prefix="/users", tags=["Users"])


class UpdateUser(RequestBody):
    name: Name


@router.get("/me/events")
async def list_created_events(user_id: CurrentUser):
    try:
        res = await find_created_events(user_id)
    except Exception:
        raise connection_error()
    return res


@router.get("/me/saved-events")
async def list_saved_events(user_id: CurrentUser):
    try:
        res = await find_saved_events(user_id)
    except Exception:
        raise connection_error()
    return res


@router.post("/me/saved-events", status_code=201)
async def save_events(data: EventIDs, user_id: CurrentUser):
    event_ids = []
    # First verify that all events in data: EventIDs are good
    for event_id in data.event_ids:
        try:
            event_id = await check_event(event_id)
            if event_id is None:
                raise HTTPException(404, "Not all events provided are proper.")
            event_ids.add(event_id)
        except Exception:
            raise connection_error()
    
    # Now that all of these are proper, we can add to SavedEvents
    try:
        await create_saved_events(user_id, event_ids)
    except Exception:
        raise connection_error()

@router.delete("/me/saved-events", status_code=204)
async def remove_saved_events(data: EventIDs, user_id: CurrentUser):
    event_ids = []
    # First verify that all events in data: EventIDs are good
    for event_id in data.event_ids:
        try:
            event_id = await check_event(event_id)
            if event_id is None:
                raise HTTPException(404, "Not all events provided are proper.")
            event_ids.add(event_id)
        except Exception:
            raise connection_error()
    
    try:
        await delete_saved_events(user_id, event_ids)
    except Exception:
        raise connection_error()


@router.get("/me/interests")
async def list_interests(user_id: CurrentUser):
    try:
        res = await find_interests(user_id)
    except Exception:
        raise connection_error()
    return res


@router.post("/me/interests", status_code=201, dependencies=[Depends(id_lookup_pending)])
async def add_interests(data: TagIDs, user_id: CurrentUser):
    # TODO: Update the handwritten interest creation logic to use tag_ids, then remove the dependency.
    tag_ids = []
    # First verify that all tags in data: TagNames are good
    for tag_id in data.tag_ids:
        try:
            tag_id = await check_tag(tag_id)
            if tag_id is None:
                raise HTTPException(404, "Not all tags provided are proper.")
            tag_ids.add(tag_id)
        except Exception:
            raise connection_error()
    try:
        await create_interests(user_id, event_ids)
    except Exception:
        raise connection_error()


@router.delete("/me/interests", status_code=204, dependencies=[Depends(id_lookup_pending)])
async def delete_interests(data: TagIDs, user_id: CurrentUser):
    # TODO: Update the handwritten interest removal logic to use tag_ids, then remove the dependency.
    tag_ids = []
    # First verify that all tags in data: TagNames are good
    for tag_id in data.tag_ids:
        try:
            tag_id = await check_tag(tag_id)
            if tag_id is None:
                raise HTTPException(404, "Not all tags provided are proper.")
            tag_ids.add(tag_id)
        except Exception:
            raise connection_error()
    try:
        await delete_interests(user_id, tag_ids)
    except Exception:
        raise connection_error()


@router.get("/me/orgs")
async def list_administered_orgs(user_id: CurrentUser):
    try:
        res = await find_administered_orgs(user_id)
    except Exception:
        raise connection_error()
    return res


@router.patch("/{user_id}")
async def update_user(user_id: UUID, data: UpdateUser, actor_id: CurrentUser):
    if user_id != actor_id:
        raise HTTPException(403, "You can only update your own account.")
    try:
        await update_user_data(user_id, data.name)
    except Exception:
        raise connection_error()


@router.delete("/{user_id}", status_code=204)
async def delete_user(user_id: UUID, actor_id: CurrentUser):
    if user_id != actor_id:
        raise HTTPException(403, "You can only delete your own account.")
    # We're going to do a cascade delete, but in the future, not sure if we'd want to cascade delete reports or feedback
    # if the user deletes their account, something to think about if we were to take this project further
    # TODO: Perhaps the frontend could set a warning saying this will delete XYZ information as well, including reports + feedback
    try:
        await delete_user_data(user_id)
    except Exception:
        raise connection_error()
