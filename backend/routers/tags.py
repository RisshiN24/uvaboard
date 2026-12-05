from typing import Annotated

from fastapi import APIRouter
from pydantic import Field

from ..schemas import RequestBody, TagName

router = APIRouter(prefix="/tags", tags=["Tags"])


class TagSummary(RequestBody):
    tag_id: Annotated[str, Field(max_length=36)]
    tag_name: TagName


@router.get("")
async def list_tags() -> list[TagSummary]:
    # TODO: Return all tag IDs and names from the handwritten database layer.
    return []
