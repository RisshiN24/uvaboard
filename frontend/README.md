# UVABoard frontend

Next.js + React, plain JS, one stylesheet (`src/app/globals.css`).

## Run

```bash
npm install
cp .env.example .env.local
npm run dev                  # http://localhost:3000
npm run build && npm start   # production
```

## Settings (`.env.local`)

| Variable | Default | Meaning |
| --- | --- | --- |
| `API_URL` | `http://127.0.0.1:8000` | FastAPI address. `/api/*` is forwarded there. |
| `NEXT_PUBLIC_API_MODE` | `live` | `mock` = fake API in the browser (dev only). |
| `NEXT_PUBLIC_DEMO_LABELS` | on | `off` hides "Demo mode" notes in mock mode. |

- Mock login: `demo@virginia.edu` / `password123`. Reset by clearing site data.
- `npm run build` is always live, with no mock code or demo labels.
- Restart the dev server after changing these.

## Deploy (GCP)

- Set `API_URL` before `npm run build` (it's read at build time).
- Serve over HTTPS.
- No CORS needed: the browser only talks to the Next.js server.

## Pages

| Route | Page |
| --- | --- |
| `/` | Board. `?view=saved` for saved only |
| `/login`, `/signup` | Auth. `?next=` returns there after |
| `/post` | Post a flyer. `?org=` preselects an org |
| `/events/[id]/edit` | Edit your flyer |
| `/me` | Profile. `?tab=flyers\|saved\|interests\|orgs\|settings` |
| `/orgs`, `/orgs/[id]`, `/orgs/new` | Org directory, org page, register org |
| `/feedback` | Rate the site or report a problem |

## Code

| Path | What |
| --- | --- |
| `src/app/` | Routes; each `page.js` renders a view |
| `src/views/` | One component per page |
| `src/components/` | Shared UI; `AppProvider` holds the session |
| `src/lib/api/index.js` | Every API call |
| `src/lib/api/normalize.js` | API rows to UI shapes |
| `src/lib/api/mock.js` | Fake API (mock mode) |
| `src/data/` | Seed data for mock mode |

## API contract

JSON in, JSON out. `Authorization: Bearer <token>` once logged in. A 401 logs the user out.
`*` = not in the backend yet.

| Call | Send | Get |
| --- | --- | --- |
| `POST /auth/login` | `{email, password}` | `{access_token}` |
| `POST /auth/signup` | `{name, email, password, tag_ids}` | `{access_token}` |
| `GET /users/me` * | | `User` |
| `PATCH` / `DELETE /users/{id}` | `{name}` / nothing | |
| `GET /users/me/events` | | `[Event]` |
| `GET` / `POST` / `DELETE /users/me/saved-events` | `{event_ids}` | `[Event]` |
| `GET` / `POST` / `DELETE /users/me/interests` | `{tag_ids}` | `[Tag]` |
| `GET /users/me/orgs` | | `[Org]` |
| `GET /tags` | | `[Tag]` |
| `GET /orgs` | | `[Org]` |
| `POST /orgs` * | `{name, uva_status}` | `Org` |
| `PATCH` / `DELETE /orgs/{id}` | `{name, uva_status}` / nothing | |
| `GET` / `DELETE /orgs/{id}/events` | `{event_ids}` | `[Event]` |
| `GET /events` | `?name&tag_ids&org_id*` | `[Event]` (upcoming) |
| `POST /events` | form: `name, event_date, poster, tag_ids, org_id` | |
| `PATCH /events/{id}` | form: `name, event_date, poster, add_tag_ids, remove_tag_ids` | |
| `DELETE /events` | `{event_ids}` | |
| `GET /events/{id}/poster` * | | image bytes |
| `POST /feedback` | `{content, stars, event_id?, user_id?}` | |
| `POST /reports` | `{category, notes, event_id?, user_id?}` | |

Shapes (objects, or tuples in `db_setup.sql` column order):

- `User`: `{user_id, full_name, email, creation_date}`
- `Tag`: `{tag_id, tag_name}`
- `Org`: `{org_id, org_name, uva_status, creation_date}`
- `Event`: `{event_id, event_name, event_date, creation_date, event_creator, creator_name?, tags: [Tag], org?: {org_id, org_name}}`

Notes:

- Dates go out as ISO with offset. Dates without an offset are read as local time; set `NAIVE_DATES_ARE_UTC` in `normalize.js` if stored as UTC.
- Posters are JPEG/PNG, ≤ 1,000,000 bytes.
- Error `detail` strings are shown to users as is.
