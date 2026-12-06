# UVABoard

An event board for the UVA community to find and share events.

![UVABoard home page](.github/screenshots/home.png)

## Run

1. Backend: see [`backend/README.md`](backend/README.md).
2. Frontend (Node.js 20.9+):

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev    # http://localhost:3000
```

## Layout

- `frontend/`: Next.js app ([README](frontend/README.md))
- `backend/`: FastAPI app
- `sql/`: schema and queries
