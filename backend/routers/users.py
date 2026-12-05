from uuid import UUID

from fastapi import APIRouter, HTTPException

from ..schemas import EventIDs, Name, RequestBody, TagNames
from ..security import CurrentUser

router = APIRouter(prefix="/users", tags=["Users"])


class UpdateUser(RequestBody):
    name: Name


@router.get("/me/events")
async def list_created_events(user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Created event listing is not implemented.")


@router.get("/me/saved-events")
async def list_saved_events(user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Saved event listing is not implemented.")


@router.post("/me/saved-events", status_code=201)
async def save_events(data: EventIDs, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Saving events is not implemented.")


@router.delete("/me/saved-events", status_code=204)
async def remove_saved_events(data: EventIDs, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Removing saved events is not implemented.")


@router.get("/me/interests")
async def list_interests(user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Interest listing is not implemented.")


@router.post("/me/interests", status_code=201)
async def add_interests(data: TagNames, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Interest creation is not implemented.")


@router.delete("/me/interests", status_code=204)
async def delete_interests(data: TagNames, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Interest deletion is not implemented.")


@router.get("/me/orgs")
async def list_administered_orgs(user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Organization listing is not implemented.")


@router.patch("/{user_id}")
async def update_user(user_id: UUID, data: UpdateUser, actor_id: CurrentUser):
    if user_id != actor_id:
        raise HTTPException(403, "You can only update your own account.")
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Account updates are not implemented.")


@router.delete("/{user_id}", status_code=204)
async def delete_user(user_id: UUID, actor_id: CurrentUser):
    if user_id != actor_id:
        raise HTTPException(403, "You can only delete your own account.")
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Account deletion is not implemented.")
