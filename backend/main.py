from fastapi import APIRouter, FastAPI
from pydantic import BaseModel

from .routers import auth, events, orgs, submissions, tags, users
from .routers.logging import LoggingRoute

app = FastAPI(title="UVABoard API")
app.include_router(auth.router)
app.include_router(events.router)
app.include_router(orgs.router)
app.include_router(submissions.router)
app.include_router(tags.router)
app.include_router(users.router)
root_router = APIRouter(route_class=LoggingRoute)


class APIInfo(BaseModel):
    message: str


@root_router.get("/", response_model=APIInfo)
async def root():
    return {"message": "UVABoard API"}


app.include_router(root_router)
