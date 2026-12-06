# UVABoard backend

Install [uv](https://docs.astral.sh/uv/getting-started/installation/) if needed.
From the repository root, create the virtual environment and install the backend
dependencies:

```bash
uv venv backend/.venv
source backend/.venv/bin/activate
uv pip install -r backend/requirements.txt
```

## Start the server

If you haven't configured `UVABOARD_JWT_SECRET` in your shell or in
`backend/.env`, generate one before starting the server.

```bash
export UVABOARD_JWT_SECRET="$(openssl rand -hex 32)"
```

From the repository root, with the virtual environment active, run

```bash
python -m uvicorn backend.main:app --reload --env-file backend/.env
```

From inside `backend/`, run

```bash
.venv/bin/python -m uvicorn backend.main:app --app-dir .. --reload --env-file .env
```

Use `backend.main:app` so Python can resolve the relative imports in
`main.py`. Running Uvicorn with `main:app` from inside `backend/` causes
`ImportError: attempted relative import with no known parent package`.
[Python relative imports](https://docs.python.org/3/tutorial/modules.html#intra-package-references) · [Uvicorn application settings](https://uvicorn.dev/settings/#application)

Put your local environment variables in `backend/.env`. Uvicorn loads this
file before importing the app. Restart the server after editing the file.

API: http://127.0.0.1:8000

Interactive API docs: http://127.0.0.1:8000/docs

[FastAPI first steps](https://fastapi.tiangolo.com/tutorial/first-steps/) · [Uvicorn environment file settings](https://uvicorn.dev/settings/#production)

Event poster fields on create and update accept multipart JPEG or PNG uploads
up to 1,000,000 bytes. Reuse the same JWT secret across server restarts when
existing tokens need to remain valid.
