from fastapi import FastAPI

app = FastAPI(title="UVABoard API")


@app.get("/")
async def root():
    return {"message": "UVABoard API"}
