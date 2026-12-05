from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Path
from pydantic import Field, StrictBool

from ..errors import connection_error, id_lookup_pending
from ..schemas import EventIDs, Name, OrgID, RequestBody
from ..security import CurrentUser

from ..db.orgs import get_org_id, is_org_admin, delete_org, update_org, get_org_events, unlink_org_events
from ..db.events import check_event

router = APIRouter(prefix="/orgs", tags=["Organizations"])
OrgIDPath = Annotated[OrgID, Path()]


class OrgDetails(RequestBody):
    org_id: Annotated[str, Field(max_length=36)]
    org_name: Name
    uva_status: bool
    creation_date: datetime


# TODO: Does the body need to provide uva_status = None even if we're not updating
# Does the validation on the backend just fill it in as None if it wasn't mentioned?
class UpdateOrg(RequestBody):
    name: Name
    uva_status: StrictBool


@router.get("")
async def list_orgs() -> list[OrgDetails]:
    # TODO: Return all organization records from the handwritten database layer.
    return []


@router.get("/{org_id}/events", dependencies=[Depends(id_lookup_pending)])
async def list_org_events(org_id: OrgIDPath, user_id: CurrentUser):
    # TODO: Update the handwritten org event listing to use org_id, then remove the dependency.
    try:
        org_id = await get_org_id(org_name)
    except Exception:
        raise connection_error()

    if org_id is None:
        raise HTTPException(404, "Org presented is not valid.")
    
    # Verify org admin status
    try:
        admin_status = await is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()

    if not admin_status:
        raise HTTPException(403, "Forbidden from deleting this org - you are not an admin.")
    
    # Get the org events from OrgEvents
    try:
        res = await get_org_events(org_id)
    except:
        raise connection_error()
    return res


@router.delete("/{org_id}/events", status_code=204, dependencies=[Depends(id_lookup_pending)])
async def unlink_org_events(org_id: OrgIDPath, data: EventIDs, user_id: CurrentUser):
    # TODO: Update the handwritten org event unlinking to use org_id, then remove the dependency.
    try:
        org_id = await get_org_id(org_name)
    except Exception:
        raise connection_error()

    if org_id is None:
        raise HTTPException(404, "Org presented is not valid.")
    
    # Verify org admin status
    try:
        admin_status = await is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()

    if not admin_status:
        raise HTTPException(403, "Forbidden from deleting this org - you are not an admin.")
    
    # Now, we need to validate that the event IDs are proper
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
        await unlink_org_events(org_id, event_ids)
    except Exception:
        raise connection_error()



@router.patch("/{org_id}", dependencies=[Depends(id_lookup_pending)])
async def update_org(org_id: OrgIDPath, data: UpdateOrg, user_id: CurrentUser):
    # TODO: Update the handwritten org update logic to use org_id, then remove the dependency.
    try:
        org_id = await get_org_id(org_name)
    except Exception:
        raise connection_error()

    if org_id is None:
        raise HTTPException(404, "Org presented is not valid.")
    
    # Verify org admin status
    try:
        admin_status = await is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()

    if not admin_status:
        raise HTTPException(403, "Forbidden from deleting this org - you are not an admin.")
    
    # If admin, then proceed with the update
    try:
        await delete_org(org_id, data.name, data.uva_status)
    except Exception:
        raise connection_error()

@router.delete("/{org_id}", status_code=204, dependencies=[Depends(id_lookup_pending)])
async def delete_org(org_id: OrgIDPath, user_id: CurrentUser):
    # TODO: Update the handwritten org deletion logic to use org_id, then remove the dependency.
    # Get org id from org name
    try:
        org_id = await get_org_id(org_name)
    except Exception:
        raise connection_error()

    if org_id is None:
        raise HTTPException(404, "Org presented is not valid.")
    
    # Verify org admin status
    try:
        admin_status = await is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()

    if not admin_status:
        raise HTTPException(403, "Forbidden from deleting this org - you are not an admin.")
    
    # Delete now that authorization is complete
    try:
        await delete_org(org_id)
    except:
        raise connection_error()


# TODO: Need to have a route where we just get org names so that this can support filtering
