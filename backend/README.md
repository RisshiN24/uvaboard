# UVABoard backend

Run from the repository root:

```bash
python3 -m venv backend/.venv
source backend/.venv/bin/activate
python -m pip install -r backend/requirements.txt
export UVABOARD_JWT_SECRET="$(openssl rand -hex 32)"
python -m uvicorn backend.main:app --reload --env-file backend/.env
```

Put your local environment variables in `backend/.env`. Uvicorn loads this
file before importing the app. Restart the server after editing the file.

API: http://127.0.0.1:8000

Interactive API docs: http://127.0.0.1:8000/docs

[FastAPI first steps](https://fastapi.tiangolo.com/tutorial/first-steps/) · [Uvicorn environment file settings](https://uvicorn.dev/settings/#production)

Routes with pending database work return HTTP 501 after request validation.
Event poster fields on create and update accept multipart JPEG or PNG uploads
up to 1,000,000 bytes. Reuse the same JWT secret across server restarts when
existing tokens need to remain valid.
