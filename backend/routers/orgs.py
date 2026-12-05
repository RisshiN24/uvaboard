from typing import Annotated

from fastapi import APIRouter, HTTPException, Path
from pydantic import StrictBool

from ..schemas import EventIDs, Name, RequestBody
from ..security import CurrentUser

router = APIRouter(prefix="/orgs", tags=["Organizations"])
OrgName = Annotated[str, Path(max_length=200)]


class UpdateOrg(RequestBody):
    name: Name
    uva_status: StrictBool


@router.get("/{org_name}/events")
async def list_org_events(org_name: OrgName, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Organization event listing is not implemented.")


@router.delete("/{org_name}/events", status_code=204)
async def unlink_org_events(org_name: OrgName, data: EventIDs, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Removing organization event links is not implemented.")


@router.patch("/{org_name}")
async def update_org(org_name: OrgName, data: UpdateOrg, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Organization updates are not implemented.")


@router.delete("/{org_name}", status_code=204)
async def delete_org(org_name: OrgName, user_id: CurrentUser):
    # TODO: See planning-backend.md for DB checks and logic.
    raise HTTPException(501, "Organization deletion is not implemented.")
