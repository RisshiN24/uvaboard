from base64 import b64encode
from datetime import datetime, timezone
from typing import Annotated
from uuid import UUID

from pydantic import AfterValidator, AliasChoices, BaseModel, ConfigDict, Field, JsonValue, field_validator

Name = Annotated[str, Field(max_length=200)]
OrgID = Annotated[str, Field(min_length=1, max_length=36)]
TagID = Annotated[str, Field(min_length=1, max_length=36)]
TagName = Annotated[str, Field(max_length=36)]
ShortText = Annotated[str, Field(max_length=200)]


def to_utc(value: datetime) -> datetime:
    if value.utcoffset() is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


EventTimestamp = Annotated[datetime, AfterValidator(to_utc)]


class RequestBody(BaseModel):
    model_config = ConfigDict(extra="forbid")


class EventIDs(RequestBody):
    event_ids: list[UUID]


class TagIDs(RequestBody):
    tag_ids: list[TagID]


class TagSummary(BaseModel):
    tag_id: TagID
    tag_name: TagName = Field(validation_alias=AliasChoices("tag_name", "name"))


class OrgSummary(BaseModel):
    org_id: OrgID
    org_name: Name = Field(validation_alias=AliasChoices("org_name", "name"))


class OrgDetails(OrgSummary):
    uva_status: bool
    creation_date: datetime


class UserProfile(BaseModel):
    user_id: UUID
    full_name: Name = Field(validation_alias=AliasChoices("full_name", "name"))
    email: str
    creation_date: datetime


class EventDetails(BaseModel):
    event_id: UUID
    event_name: Name = Field(validation_alias=AliasChoices("event_name", "name"))
    event_date: EventTimestamp
    creation_date: EventTimestamp
    event_creator: UUID | None
    creator_name: Name | None = Field(default=None, validation_alias=AliasChoices("creator_name", "full_name"))
    tags: list[TagSummary | str] | None = None
    tag_ids: list[TagID] | None = None
    tag_names: list[TagName] | None = None
    org: OrgSummary | str | None = None
    org_id: OrgID | None = None
    org_name: Name | None = None
    poster: str | None = None
    poster_url: str | None = None
    location: str | None = None
    description: str | None = None
    end_date: EventTimestamp | None = Field(default=None, validation_alias=AliasChoices("end_date", "ends"))
    flyer: dict[str, JsonValue] | None = None

    @field_validator("poster", mode="before")
    @classmethod
    def encode_poster(cls, value: object) -> object:
        if isinstance(value, (bytes, bytearray, memoryview)):
            return b64encode(value).decode("ascii")
        return value
