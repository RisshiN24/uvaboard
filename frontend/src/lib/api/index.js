// The one place the frontend talks to the FastAPI backend.
//
// Live mode (default): requests go to /api/*, which next.config.mjs rewrites to the FastAPI server
// (API_URL, default http://127.0.0.1:8000). Same origin for the browser, so no CORS setup is needed.
//
// Mock mode (NEXT_PUBLIC_API_MODE=mock, `next dev` only): requests go to an in-browser fake of the
// same routes (src/lib/api/mock.js) that keeps its data in localStorage. Use it to work on the UI
// while the backend or database is down. Every component uses the functions below either way.
// Production builds (`next build`) are always live, even if .env.local says mock.

import { getToken } from "@/lib/session";
import { ApiError, messageFrom } from "./errors";
import { toApiDate, toEvent, toList, toOrg, toTag, toUser } from "./normalize";

export { ApiError } from "./errors";
export { toApiDate } from "./normalize";

export const API_MODE =
  process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_API_MODE === "mock" ? "mock" : "live";

// The "Demo mode" notes (login hint, avatar menu). Only ever shown in mock mode;
// NEXT_PUBLIC_DEMO_LABELS=off hides them there too. Components also check NODE_ENV inline so a
// production build drops the labels (and the demo login) from the bundle entirely.
export const SHOW_DEMO_LABELS = API_MODE === "mock" && process.env.NEXT_PUBLIC_DEMO_LABELS !== "off";
const BASE = (process.env.NEXT_PUBLIC_API_BASE || "/api").replace(/\/$/, "");

function queryString(query) {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value == null || value === "") continue;
    for (const v of Array.isArray(value) ? value : [value]) params.append(key, v);
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

async function send(method, path, { query, json, form } = {}) {
  const url = path + queryString(query);
  const token = getToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let status;
  let body;
  if (API_MODE === "mock") {
    const { mockTransport } = await import("./mock");
    ({ status, body } = await mockTransport(method, url, { headers, json, form }));
  } else {
    let payload;
    if (json !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(json);
    } else if (form) {
      payload = form; // the browser sets the multipart boundary
    }
    let res;
    try {
      res = await fetch(BASE + url, { method, headers, body: payload });
    } catch {
      throw new ApiError(0, "Can't reach the UVABoard server. Check your connection and try again.");
    }
    status = res.status;
    const text = await res.text();
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    // The Next.js proxy answers 500 with an HTML/text page when FastAPI isn't running.
    if (status >= 500 && typeof body === "string") {
      throw new ApiError(status, "Can't reach the UVABoard server. Is the backend running?", body);
    }
  }

  if (status >= 400) {
    if (status === 401 && token && typeof window !== "undefined") {
      window.dispatchEvent(new Event("uvaboard:unauthorized"));
    }
    throw new ApiError(status, messageFrom(status, body), body);
  }
  return body;
}

let tagCatalog;

function loadTagCatalog() {
  tagCatalog ??= send("GET", "/tags")
    .then((rows) => toList(rows, toTag).sort((a, b) => a.name.localeCompare(b.name)))
    .catch((error) => {
      tagCatalog = undefined;
      throw error;
    });
  return tagCatalog;
}

async function events(response) {
  const rows = response && typeof response === "object" && !Array.isArray(response) ? [response] : response;
  const needsCatalog = Array.isArray(rows) && rows.some((row) =>
    row.tag_ids?.length || row.tag_names?.length || row.tags?.some((tag) => typeof tag === "string")
  );
  const catalog = needsCatalog ? await loadTagCatalog().catch(() => []) : [];
  return toList(rows, toEvent, catalog);
}

function eventForm({ name, poster, date, tagIds, orgId }) {
  const form = new FormData();
  if (name != null) form.append("name", name);
  if (poster) form.append("poster", poster, poster.name || (poster.type === "image/png" ? "poster.png" : "poster.jpg"));
  if (date) form.append("event_date", toApiDate(date));
  for (const id of tagIds ?? []) form.append("tag_ids", id);
  if (orgId) form.append("org_id", orgId);
  return form;
}

export const api = {
  // ---------- auth ----------
  async login({ email, password }) {
    const res = await send("POST", "/auth/login", { json: { email, password } });
    return res.access_token;
  },
  async signup({ name, email, password, tagIds }) {
    const res = await send("POST", "/auth/signup", { json: { name, email, password, tag_ids: tagIds } });
    return res.access_token;
  },

  // ---------- current user ----------
  async me() {
    return toUser(await send("GET", "/users/me"));
  },
  updateName: (userId, name) => send("PATCH", `/users/${userId}`, { json: { name } }),
  deleteAccount: (userId) => send("DELETE", `/users/${userId}`),

  myEvents: async () => events(await send("GET", "/users/me/events")),
  savedEvents: async () => events(await send("GET", "/users/me/saved-events")),
  saveEvents: (ids) => send("POST", "/users/me/saved-events", { json: { event_ids: ids } }),
  unsaveEvents: (ids) => send("DELETE", "/users/me/saved-events", { json: { event_ids: ids } }),

  interests: async () => toList(await send("GET", "/users/me/interests"), toTag),
  addInterests: (ids) => send("POST", "/users/me/interests", { json: { tag_ids: ids } }),
  removeInterests: (ids) => send("DELETE", "/users/me/interests", { json: { tag_ids: ids } }),

  myOrgs: async () => toList(await send("GET", "/users/me/orgs"), toOrg),

  // ---------- tags and orgs ----------
  tags: loadTagCatalog,
  orgs: async () => toList(await send("GET", "/orgs"), toOrg).sort((a, b) => a.name.localeCompare(b.name)),
  renameOrg: (orgId, name) => send("PATCH", `/orgs/${orgId}`, { json: { name } }),
  deleteOrg: (orgId) => send("DELETE", `/orgs/${orgId}`),
  orgEvents: async (orgId) => events(await send("GET", `/orgs/${orgId}/events`)),
  linkOrgEvents: (orgId, ids) => send("POST", `/orgs/${orgId}/events`, { json: { event_ids: ids } }),
  unlinkOrgEvents: (orgId, ids) => send("DELETE", `/orgs/${orgId}/events`, { json: { event_ids: ids } }),

  // ---------- events ----------
  events: async ({ name, tagIds } = {}) =>
    events(await send("GET", "/events", { query: { name, tag_ids: tagIds } })),
  async event(eventId) {
    const id = eventId.toLowerCase();
    const rows = await events(await send("GET", "/events", { query: { event_id: id } }));
    return rows.find((event) => event.id === id) ?? null;
  },
  createEvent: (data) => send("POST", "/events", { form: eventForm(data) }),
  updateEvent(eventId, { name, poster, date, addTagIds, removeTagIds }) {
    const form = eventForm({ name, poster, date });
    for (const id of addTagIds ?? []) form.append("add_tag_ids", id);
    for (const id of removeTagIds ?? []) form.append("remove_tag_ids", id);
    return send("PATCH", `/events/${eventId}`, { form });
  },
  deleteEvents: (ids) => send("DELETE", "/events", { json: { event_ids: ids } }),

  // ---------- feedback and reports ----------
  sendFeedback: ({ content, stars, eventId, userId }) =>
    send("POST", "/feedback", { json: { content, stars, event_id: eventId ?? null, user_id: userId ?? null } }),
  sendReport: ({ category, notes, eventId, userId }) =>
    send("POST", "/reports", { json: { category, notes, event_id: eventId ?? null, user_id: userId ?? null } }),
};
