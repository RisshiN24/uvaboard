from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

Name = Annotated[str, Field(max_length=200)]
OrgID = Annotated[str, Field(min_length=1, max_length=36)]
TagID = Annotated[str, Field(min_length=1, max_length=36)]
TagName = Annotated[str, Field(max_length=36)]
ShortText = Annotated[str, Field(max_length=200)]


class RequestBody(BaseModel):
    model_config = ConfigDict(extra="forbid")


class EventIDs(RequestBody):
    event_ids: list[UUID]


class TagIDs(RequestBody):
    tag_ids: list[TagID]
