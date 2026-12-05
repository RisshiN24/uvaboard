from typing import Annotated

from fastapi import APIRouter, Path
from pydantic import StrictBool

from ..schemas import EventIDs, Name, RequestBody
from ..security import CurrentUser

from ..db.orgs import get_org_id, is_org_admin, delete_org, update_org, get_org_events, unlink_org_events
from ..db.users import check_event

router = APIRouter(prefix="/orgs", tags=["Organizations"])
OrgName = Annotated[str, Path(max_length=200)]

# TODO: Does the body need to provide uva_status = None even if we're not updating
# Does the validation on the backend just fill it in as None if it wasn't mentioned?
class UpdateOrg(RequestBody):
    name: Name
    uva_status: StrictBool


@router.get("/{org_name}/events")
async def list_org_events(org_name: OrgName, user_id: CurrentUser):
    try:
        org_id = await get_org_id(org_name)
    except Exception:
        raise HTTPException(500, "Connection issue.")

    if org_id is None:
        raise HTTPException(404, "Org presented is not valid.")
    
    # Verify org admin status
    try:
        admin_status = await is_org_admin(user_id, org_id)
    except Exception:
        raise HTTPException(500, "Connection issue.")

    if not admin_status:
        raise HTTPException(403, "Forbidden from deleting this org - you are not an admin.")
    
    # Get the org events from OrgEvents
    try:
        res = await get_org_events(org_id)
    except:
        raise HTTPException(500, "Connection issue.")
    return res


@router.delete("/{org_name}/events", status_code=204)
async def unlink_org_events(org_name: OrgName, data: EventIDs, user_id: CurrentUser):
    try:
        org_id = await get_org_id(org_name)
    except Exception:
        raise HTTPException(500, "Connection issue.")

    if org_id is None:
        raise HTTPException(404, "Org presented is not valid.")
    
    # Verify org admin status
    try:
        admin_status = await is_org_admin(user_id, org_id)
    except Exception:
        raise HTTPException(500, "Connection issue.")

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
            raise HTTPException(500, "Connection issue.")
    
    try:
        await unlink_org_events(org_id, event_ids)
    except Exception:
        raise HTTPException(500, "Connection issue.")



@router.patch("/{org_name}")
async def update_org(org_name: OrgName, data: UpdateOrg, user_id: CurrentUser):
    try:
        org_id = await get_org_id(org_name)
    except Exception:
        raise HTTPException(500, "Connection issue.")

    if org_id is None:
        raise HTTPException(404, "Org presented is not valid.")
    
    # Verify org admin status
    try:
        admin_status = await is_org_admin(user_id, org_id)
    except Exception:
        raise HTTPException(500, "Connection issue.")

    if not admin_status:
        raise HTTPException(403, "Forbidden from deleting this org - you are not an admin.")
    
    # If admin, then proceed with the update
    try:
        await delete_org(org_id, data.name, data.uva_status)
    except Exception:
        raise HTTPException(500, "Connection issue.")

@router.delete("/{org_name}", status_code=204)
async def delete_org(org_name: OrgName, user_id: CurrentUser):
    # Get org id from org name
    try:
        org_id = await get_org_id(org_name)
    except Exception:
        raise HTTPException(500, "Connection issue.")

    if org_id is None:
        raise HTTPException(404, "Org presented is not valid.")
    
    # Verify org admin status
    try:
        admin_status = await is_org_admin(user_id, org_id)
    except Exception:
        raise HTTPException(500, "Connection issue.")

    if not admin_status:
        raise HTTPException(403, "Forbidden from deleting this org - you are not an admin.")
    
    # Delete now that authorization is complete
    try:
        await delete_org(org_id)
    except:
        raise HTTPException(500, "Connection issue.")


