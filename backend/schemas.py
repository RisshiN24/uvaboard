from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

Name = Annotated[str, Field(max_length=200)]
TagName = Annotated[str, Field(max_length=36)]
ShortText = Annotated[str, Field(max_length=200)]


class RequestBody(BaseModel):
    model_config = ConfigDict(extra="forbid")


class EventIDs(RequestBody):
    event_ids: list[UUID]


class TagNames(RequestBody):
    tags: list[TagName]
