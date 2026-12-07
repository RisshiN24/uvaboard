from typing import Annotated

from fastapi import APIRouter, Path
from pydantic import StrictBool

from ..errors import connection_error, event_not_found, org_admin_required
from ..schemas import EventDetails, EventIDs, Name, OrgDetails, OrgID, RequestBody
from ..security import CurrentUser

from ..db.orgs import db_list_orgs, db_is_org_admin, db_delete_org, db_update_org, db_get_org_events, db_unlink_org_events, db_link_org_events
from ..db.events import db_check_event
from .logging import LoggingRoute

router = APIRouter(prefix="/orgs", tags=["Organizations"], route_class=LoggingRoute)
OrgIDPath = Annotated[OrgID, Path()]


class UpdateOrg(RequestBody):
    name: Name | None = None
    uva_status: StrictBool | None = None


@router.get("", response_model=list[OrgDetails])
async def list_orgs():
    try:
        res = await db_list_orgs()
    except Exception:
        raise connection_error()
    return res


@router.get("/{org_id}/events", response_model=list[EventDetails], response_model_exclude_unset=True)
async def list_org_events(org_id: OrgIDPath, user_id: CurrentUser):
    # Verify org admin status
    try:
        admin_status = await db_is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()

    if not admin_status:
        raise org_admin_required()

    # Get the org events from OrgEvents
    try:
        res = await db_get_org_events(org_id)
    except Exception:
        raise connection_error()
    return res


@router.delete("/{org_id}/events", status_code=204, response_model=None)
async def unlink_org_events(org_id: OrgIDPath, data: EventIDs, user_id: CurrentUser):
    try:
        admin_status = await db_is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()

    if not admin_status:
        raise org_admin_required()

    for event_id in data.event_ids:
        try:
            found_event_id = await db_check_event(event_id)
        except Exception:
            raise connection_error()
        if found_event_id is None:
            raise event_not_found()

    try:
        await db_unlink_org_events(org_id, data.event_ids)
    except Exception:
        raise connection_error()


@router.post("/{org_id}/events", status_code=204, response_model=None)
async def link_org_events(org_id: OrgIDPath, data: EventIDs, user_id: CurrentUser):
    try:
        admin_status = await db_is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()

    if not admin_status:
        raise org_admin_required()

    for event_id in data.event_ids:
        try:
            found_event_id = await db_check_event(event_id)
        except Exception:
            raise connection_error()
        if found_event_id is None:
            raise event_not_found()

    try:
        await db_link_org_events(org_id, data.event_ids)
    except Exception:
        raise connection_error()


@router.patch("/{org_id}", response_model=None)
async def update_org(org_id: OrgIDPath, data: UpdateOrg, user_id: CurrentUser):
    # Verify org admin status
    try:
        admin_status = await db_is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()

    if not admin_status:
        raise org_admin_required()

    if data.name is None and data.uva_status is None:
        return

    try:
        await db_update_org(org_id, data.name, data.uva_status)
    except Exception:
        raise connection_error()


@router.delete("/{org_id}", status_code=204, response_model=None)
async def delete_org(org_id: OrgIDPath, user_id: CurrentUser):
    try:
        admin_status = await db_is_org_admin(user_id, org_id)
    except Exception:
        raise connection_error()

    if not admin_status:
        raise org_admin_required()

    # Delete now that authorization is complete
    try:
        await db_delete_org(org_id)
    except Exception:
        raise connection_error()
