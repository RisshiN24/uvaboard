from fastapi import FastAPI
from pydantic import BaseModel

from .routers import auth, events, orgs, submissions, tags, users

app = FastAPI(title="UVABoard API")
app.include_router(auth.router)
app.include_router(events.router)
app.include_router(orgs.router)
app.include_router(submissions.router)
app.include_router(tags.router)
app.include_router(users.router)


class APIInfo(BaseModel):
    message: str


@app.get("/", response_model=APIInfo)
async def root():
    return {"message": "UVABoard API"}
