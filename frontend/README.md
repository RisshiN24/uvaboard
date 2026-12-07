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

- Set `API_URL` on the frontend Cloud Run service to the backend service URL. The frontend reads it at runtime.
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
| `/orgs`, `/orgs/[id]` | Org directory and org page |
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

| Call | Send | Get |
| --- | --- | --- |
| `POST /auth/login` | `{email, password}` | `{access_token}` |
| `POST /auth/signup` | `{name, email, password, tag_ids}` | `{access_token}` |
| `GET /users/me` | | `User` |
| `PATCH` / `DELETE /users/{id}` | `{name}` / nothing | |
| `GET /users/me/events` | | `[Event]` |
| `GET` / `POST` / `DELETE /users/me/saved-events` | `{event_ids}` | `[Event]` |
| `GET` / `POST` / `DELETE /users/me/interests` | `{tag_ids}` | `[Tag]` |
| `GET /users/me/orgs` | | `[Org]` |
| `GET /tags` | | `[Tag]` |
| `GET /orgs` | | `[Org]` |
| `PATCH` / `DELETE /orgs/{id}` | `{name}` / nothing | |
| `GET` / `POST` / `DELETE /orgs/{id}/events` | `{event_ids}` | `[Event]` |
| `GET /events` | `?name&tag_ids` (board search and tag filter), `?event_id` for one UUID | `[Event]` |
| `POST /events` | form: `name, event_date, poster, tag_ids, org_id` | |
| `PATCH /events/{id}` | form: `name, event_date, poster, add_tag_ids, remove_tag_ids` | |
| `DELETE /events` | `{event_ids}` | |
| `POST /feedback` | `{content, stars, event_id?, user_id?}` | |
| `POST /reports` | `{category, notes, event_id?, user_id?}` | |

Shapes (objects, or tuples in `db_setup.sql` column order):

- `User`: `{user_id, full_name, email, creation_date}`
- `Tag`: `{tag_id, tag_name}`
- `Org`: `{org_id, org_name, creation_date}` (`uva_status` is ignored)
- `Event`: `{event_id, event_name, event_date, creation_date, event_creator, creator_name?, tags?, tag_ids?, tag_names?, org?, org_id?, org_name?, poster?, poster_url?}`

Notes:

- Event timestamps are exchanged in UTC. An incoming event timestamp without an offset is interpreted as UTC. The form and board use the viewer's local timezone.
- Posters are JPEG/PNG, ≤ 1,000,000 bytes. Event responses can provide an image URL or inline base64. The frontend generates a flyer when neither is available.
- The public event feed supplies organization membership through `org_id` or the nested `org` object. A unique organization name can also be matched against the directory. An explicit null indicates an event has no organization.
- Error `detail` strings are shown to users as is.
