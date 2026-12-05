from fastapi import FastAPI

from .routers import auth, events, orgs, submissions, tags, users

app = FastAPI(title="UVABoard API")
app.include_router(auth.router)
app.include_router(events.router)
app.include_router(orgs.router)
app.include_router(submissions.router)
app.include_router(tags.router)
app.include_router(users.router)


@app.get("/")
async def root():
    return {"message": "UVABoard API"}
