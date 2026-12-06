from uuid import UUID

from fastapi import APIRouter, HTTPException

from ..errors import account_mismatch, connection_error, event_not_found, tag_not_found
from ..schemas import EventIDs, Name, RequestBody, TagIDs
from ..security import CurrentUser
from ..db.tags import db_check_tag
from ..db.events import db_check_event
from ..db.users import (
    db_add_interests,
    db_save_events,
    db_remove_saved_events,
    db_list_created_events,
    db_list_interests,
    db_list_saved_events,
    db_delete_interests,
    db_list_administered_orgs,
    db_get_user,
    db_update_user,
    db_delete_user
)

router = APIRouter(prefix="/users", tags=["Users"])


class UpdateUser(RequestBody):
    name: Name


@router.get("/me/events")
async def list_created_events(user_id: CurrentUser):
    try:
        res = await db_list_created_events(user_id)
    except Exception:
        raise connection_error()
    return res


@router.get("/me/saved-events")
async def list_saved_events(user_id: CurrentUser):
    try:
        res = await db_list_saved_events(user_id)
    except Exception:
        raise connection_error()
    return res


@router.post("/me/saved-events", status_code=201)
async def save_events(data: EventIDs, user_id: CurrentUser):
    for event_id in data.event_ids:
        try:
            found_event_id = await db_check_event(event_id)
        except Exception:
            raise connection_error()
        if found_event_id is None:
            raise event_not_found()

    # Now that all of these are proper, we can add to SavedEvents
    try:
        await db_save_events(user_id, data.event_ids)
    except Exception:
        raise connection_error()

@router.delete("/me/saved-events", status_code=204)
async def remove_saved_events(data: EventIDs, user_id: CurrentUser):
    for event_id in data.event_ids:
        try:
            found_event_id = await db_check_event(event_id)
        except Exception:
            raise connection_error()
        if found_event_id is None:
            raise event_not_found()

    try:
        await db_remove_saved_events(user_id, data.event_ids)
    except Exception:
        raise connection_error()


@router.get("/me/interests")
async def list_interests(user_id: CurrentUser):
    try:
        res = await db_list_interests(user_id)
    except Exception:
        raise connection_error()
    return res


@router.post("/me/interests", status_code=201)
async def add_interests(data: TagIDs, user_id: CurrentUser):
    for tag_id in data.tag_ids:
        try:
            found_tag_id = await db_check_tag(tag_id)
        except Exception:
            raise connection_error()
        if found_tag_id is None:
            raise tag_not_found()
    try:
        await db_add_interests(user_id, data.tag_ids)
    except Exception:
        raise connection_error()


@router.delete("/me/interests", status_code=204)
async def delete_interests(data: TagIDs, user_id: CurrentUser):
    for tag_id in data.tag_ids:
        try:
            found_tag_id = await db_check_tag(tag_id)
        except Exception:
            raise connection_error()
        if found_tag_id is None:
            raise tag_not_found()
    try:
        await db_delete_interests(user_id, data.tag_ids)
    except Exception:
        raise connection_error()


@router.get("/me/orgs")
async def list_administered_orgs(user_id: CurrentUser):
    try:
        res = await db_list_administered_orgs(user_id)
    except Exception:
        raise connection_error()
    return res


@router.get("/{user_id}")
async def get_user(user_id: UUID, actor_id: CurrentUser):
    if user_id != actor_id:
        raise account_mismatch()
    try:
        user = await db_get_user(user_id)
    except Exception:
        raise connection_error()
    if user is None:
        raise HTTPException(404, "User not found.")
    return user


@router.patch("/{user_id}")
async def update_user(user_id: UUID, data: UpdateUser, actor_id: CurrentUser):
    if user_id != actor_id:
        raise account_mismatch()
    try:
        await db_update_user(user_id, data.name)
    except Exception:
        raise connection_error()


@router.delete("/{user_id}", status_code=204)
async def delete_user(user_id: UUID, actor_id: CurrentUser):
    if user_id != actor_id:
        raise account_mismatch()
    # We're going to do a cascade delete, but in the future, not sure if we'd want to cascade delete reports or feedback
    # if the user deletes their account, something to think about if we were to take this project further
    # TODO: Perhaps the frontend could set a warning saying this will delete XYZ information as well, including reports + feedback
    try:
        await db_delete_user(user_id)
    except Exception:
        raise connection_error()
