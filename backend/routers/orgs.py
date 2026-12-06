from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Path, HTTPException
from pydantic import Field, StrictBool

from ..errors import connection_error, id_lookup_pending
from ..schemas import EventIDs, Name, OrgID, RequestBody
from ..security import CurrentUser

from ..db.orgs import db_list_orgs, db_is_org_admin, db_delete_org, db_update_org, db_get_org_events, db_unlink_org_events, db_link_org_events
from ..db.events import db_check_event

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
    try:
        res = await db_list_orgs()
    except Exception:
        raise connection_error()
    # TODO: review this error
    return res


@router.get("/{org_id}/events", dependencies=[Depends(id_lookup_pending)])
async def list_org_events(org_id: OrgIDPath, user_id: CurrentUser):   
    # Verify org admin status
    try:
        admin_status = await db_is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()

    if not admin_status:
        raise HTTPException(403, "Forbidden from deleting this org - you are not an admin.")
    
    # Get the org events from OrgEvents
    try:
        res = await db_get_org_events(org_id)
    except:
        raise connection_error()
    return res


@router.delete("/{org_id}/events", status_code=204)
async def unlink_org_events(org_id: OrgIDPath, data: EventIDs, user_id: CurrentUser):    
    try:
        admin_status = await db_is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()
    
    if not admin_status:
        raise HTTPException(403, "Forbidden from deleting this org - you are not an admin.")
    
    for event_id in data.event_ids:
        try:
            found_event_id = await db_check_event(event_id)
            if found_event_id is None:
                raise HTTPException(404, "Not all events provided are proper.")
        except Exception:
            raise connection_error()
    
    try:
        await db_unlink_org_events(org_id, data.event_ids)
    except Exception:
        raise connection_error()

@router.post("/{org_id}/events", status_code=204)
async def link_org_events(org_id: OrgIDPath, data: EventIDs, user_id: CurrentUser):    
    try:
        admin_status = await db_is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()
    
    if not admin_status:
        raise HTTPException(403, "Forbidden - you are not an admin.")
    
    for event_id in data.event_ids:
        try:
            found_event_id = await db_check_event(event_id)
            if found_event_id is None:
                raise HTTPException(404, "Not all events provided are proper.")
        except Exception:
            raise connection_error()
    
    try:
        await db_link_org_events(org_id, data.event_ids)
    except Exception:
        raise connection_error()


@router.patch("/{org_id}", dependencies=[Depends(id_lookup_pending)])
async def update_org(org_id: OrgIDPath, data: UpdateOrg, user_id: CurrentUser):
    # Verify org admin status
    try:
        admin_status = await db_is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()

    if not admin_status:
        raise HTTPException(403, "Forbidden from deleting this org - you are not an admin.")
    
    # If admin, then proceed with the update
    try:
        await db_update_org(org_id, data.name, data.uva_status)
    except Exception:
        raise connection_error()

@router.delete("/{org_id}", status_code=204, dependencies=[Depends(id_lookup_pending)])
async def delete_org(org_id: OrgIDPath, user_id: CurrentUser):
    try:
        admin_status = await db_is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()

    if not admin_status:
        raise HTTPException(403, "Forbidden from deleting this org - you are not an admin.")
    
    # Delete now that authorization is complete
    try:
        await db_delete_org(org_id)
    except:
        raise connection_error()