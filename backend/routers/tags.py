from fastapi import APIRouter

from ..schemas import TagSummary
from ..db.tags import db_list_tags
from ..errors import connection_error
from .logging import LoggingRoute

router = APIRouter(prefix="/tags", tags=["Tags"], route_class=LoggingRoute)


@router.get("", response_model=list[TagSummary])
async def list_tags():
    try:
        rows = await db_list_tags()
    except Exception:
        raise connection_error()
    return rows
