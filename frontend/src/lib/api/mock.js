// In-browser fake of the UVABoard API, used when NEXT_PUBLIC_API_MODE=mock.
//
// It answers the same routes, with the same status codes and JSON shapes, as the FastAPI backend
// is planned to (see frontend/README.md, "API contract"). Data lives in localStorage; poster images
// live in IndexedDB. Nothing here talks to a database server: it exists so the UI can be built and
// tested while the backend is unavailable. Reset it from the browser console with
// `localStorage.removeItem("uvaboard.mock.v1")` and a reload.
//
// Demo login: demo@virginia.edu / password123

import { EVENTS, MY_INTERESTS } from "@/data/events";
import { FLYER_TEMPLATES } from "@/data/flyerTemplates";

const KEY = "uvaboard.mock.v1";
const LATENCY = 120;
const POSTER_MAX_BYTES = 1_000_000;
const TOKEN_HOURS = 12;

const DEMO = { name: "Demo Hoo", email: "demo@virginia.edu", password: "password123" };
const DEMO_ORGS = ["Dice & Dragons", "Reel Hoos Film Society"];
const EXTRA_TAGS = ["Science", "Career", "Volunteering", "Culture", "Academic"];

// ---------- helpers ----------

const uuid = () =>
  globalThis.crypto?.randomUUID?.() ??
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });

const nowIso = () => new Date().toISOString();
const b64url = (s) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function hash(password) {
  const data = new TextEncoder().encode("uvaboard-mock:" + password);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function issueToken(userId) {
  const header = b64url(JSON.stringify({ alg: "none", typ: "JWT" }));
  const claims = b64url(JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + TOKEN_HOURS * 3600 }));
  return { access_token: `${header}.${claims}.mock`, token_type: "bearer" };
}

class HttpError extends Error {
  constructor(status, detail) {
    super(typeof detail === "string" ? detail : "error");
    this.status = status;
    this.detail = detail;
  }
}
const fail = (status, detail) => {
  throw new HttpError(status, detail);
};
const invalid = (field, msg) => fail(422, [{ loc: ["body", field], msg, type: "value_error" }]);

// ---------- poster storage (IndexedDB) ----------

let idbPromise;
function idb() {
  idbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("uvaboard-mock", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("posters");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return idbPromise;
}
async function idbDo(mode, fn) {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("posters", mode);
    const req = fn(tx.objectStore("posters"));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}
const posterUrls = new Map();
async function putPoster(id, blob) {
  await idbDo("readwrite", (s) => s.put(blob, id));
  if (posterUrls.has(id)) URL.revokeObjectURL(posterUrls.get(id));
  posterUrls.delete(id);
}
async function deletePoster(id) {
  await idbDo("readwrite", (s) => s.delete(id));
  if (posterUrls.has(id)) URL.revokeObjectURL(posterUrls.get(id));
  posterUrls.delete(id);
}
async function posterUrl(id) {
  if (posterUrls.has(id)) return posterUrls.get(id);
  const blob = await idbDo("readonly", (s) => s.get(id)).catch(() => null);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  posterUrls.set(id, url);
  return url;
}

// ---------- data ----------

let db = null;

function load() {
  if (db) return db;
  try {
    db = JSON.parse(localStorage.getItem(KEY));
  } catch {
    db = null;
  }
  return db;
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(db));
}

const titleCase = (handle) =>
  handle
    .split(/[._-]/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");

// Build the starting data from the placeholder events in src/data/events.js, moved forward
// so the first one is tomorrow (and the very first is a few days in the past, for feedback).
async function seed() {
  const day = 86_400_000;
  const startOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const firstDay = startOf(new Date(EVENTS[0].s));
  const shiftDays = Math.round((startOf(new Date()) + day - firstDay) / day);
  const shift = (s, days) => {
    const d = new Date(s);
    d.setDate(d.getDate() + days);
    return d.toISOString();
  };

  const pw = await hash(DEMO.password);
  const users = [];
  const userByHandle = {};
  const demoId = uuid();
  users.push({ user_id: demoId, full_name: DEMO.name, email: DEMO.email, pw, creation_date: shift(EVENTS[0].s, shiftDays - 120) });

  const tagNames = [...new Set([...EVENTS.flatMap((e) => e.tags), ...EXTRA_TAGS])].sort();
  const tags = tagNames.map((n) => ({ tag_id: uuid(), tag_name: n }));
  const tagId = Object.fromEntries(tags.map((t) => [t.tag_name, t.tag_id]));

  const orgNames = [...new Set(EVENTS.map((e) => e.org))];
  const orgs = orgNames.map((n, i) => ({
    org_id: uuid(),
    org_name: n,
    uva_status: i % 5 !== 3,
    creation_date: shift(EVENTS[0].s, shiftDays - 400 - i * 37),
  }));
  const orgId = Object.fromEntries(orgs.map((o) => [o.org_name, o.org_id]));

  const events = [];
  const eventTags = [];
  const orgEvents = [];
  const orgAdmins = [];
  EVENTS.forEach((e, i) => {
    let creator;
    if (DEMO_ORGS.includes(e.org)) creator = demoId;
    else {
      if (!userByHandle[e.by]) {
        const id = uuid();
        userByHandle[e.by] = id;
        users.push({
          user_id: id,
          full_name: titleCase(e.by),
          email: `${e.by.replace(/[^a-z0-9]/gi, "")}@virginia.edu`,
          pw,
          creation_date: shift(e.s, shiftDays - 200),
        });
      }
      creator = userByHandle[e.by];
    }
    const days = i === 0 ? shiftDays - 5 : shiftDays; // the first event ends up four days ago
    const id = uuid();
    events.push({
      event_id: id,
      event_name: e.name,
      event_date: shift(e.s, days),
      end_date: e.e ? shift(e.e, days) : null,
      creation_date: shift(e.s, days - 14),
      event_creator: creator,
      location: e.loc,
      description: e.d,
      flyer: FLYER_TEMPLATES[e.id] ?? null,
    });
    for (const t of e.tags) eventTags.push([tagId[t], id]);
    orgEvents.push([orgId[e.org], id]);
    if (!orgAdmins.some(([u, o]) => u === creator && o === orgId[e.org])) orgAdmins.push([creator, orgId[e.org]]);
  });

  const userInterests = MY_INTERESTS.map((t) => [demoId, tagId[t]]);
  const saved = [events[0], events[5], events[10]].map((e) => [demoId, e.event_id]);

  return { users, tags, orgs, events, eventTags, orgEvents, orgAdmins, userInterests, saved, feedback: [], reports: [] };
}

// ---------- shaping rows like the API ----------

const tagOut = (t) => ({ tag_id: t.tag_id, tag_name: t.tag_name });
const orgOut = (o) => ({ org_id: o.org_id, org_name: o.org_name, uva_status: o.uva_status, creation_date: o.creation_date });

async function eventOut(e) {
  const tags = db.eventTags
    .filter(([, ev]) => ev === e.event_id)
    .map(([t]) => db.tags.find((x) => x.tag_id === t))
    .filter(Boolean)
    .map(tagOut);
  const link = db.orgEvents.find(([, ev]) => ev === e.event_id);
  const org = link && db.orgs.find((o) => o.org_id === link[0]);
  const creator = db.users.find((u) => u.user_id === e.event_creator);
  return {
    event_id: e.event_id,
    event_name: e.event_name,
    event_date: e.event_date,
    creation_date: e.creation_date,
    event_creator: e.event_creator,
    creator_name: creator?.full_name ?? null,
    tags,
    org: org ? { org_id: org.org_id, org_name: org.org_name } : null,
    poster_url: e.has_poster ? await posterUrl(e.event_id) : null,
    // Fields the mock seed data has but the schema does not:
    location: e.location ?? null,
    description: e.description ?? null,
    end_date: e.end_date ?? null,
    flyer: e.has_poster ? null : e.flyer ?? null,
  };
}

const byDate = (a, b) => a.event_date.localeCompare(b.event_date);
const eventsOut = (list) => Promise.all([...list].sort(byDate).map(eventOut));

// ---------- request helpers ----------

function currentUser(headers) {
  const auth = headers.Authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) fail(401, "A valid bearer token is required.");
  try {
    const claims = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (claims.exp * 1000 <= Date.now()) throw new Error("expired");
    if (!db.users.some((u) => u.user_id === claims.sub)) throw new Error("gone");
    return claims.sub;
  } catch {
    fail(401, "A valid bearer token is required.");
  }
}

const isAdmin = (userId, orgId) => db.orgAdmins.some(([u, o]) => u === userId && o === orgId);
const findOrg = (id) => db.orgs.find((o) => o.org_id === id) ?? fail(404, "Org presented is not valid.");
const findEvent = (id) => db.events.find((e) => e.event_id === id);

function checkTags(ids) {
  for (const id of ids) if (!db.tags.some((t) => t.tag_id === id)) fail(404, "Not all tags provided are proper.");
}
function checkEvents(ids) {
  if (!Array.isArray(ids)) invalid("event_ids", "Field required");
  for (const id of ids) if (!findEvent(id)) fail(404, "Not all events provided are proper.");
}
function checkName(name, field = "name") {
  if (typeof name !== "string" || !name.trim()) invalid(field, "Field required");
  if (name.length > 200) invalid(field, "String should have at most 200 characters");
}

function checkPoster(file) {
  if (!(file instanceof Blob)) invalid("poster", "Field required");
  if (file.size > POSTER_MAX_BYTES) fail(413, "Poster must be 1 MB (1,000,000 bytes) or smaller.");
  if (!["image/jpeg", "image/png"].includes(file.type)) fail(415, "Poster must be a JPEG or PNG image.");
}

function parseFormDate(value) {
  const d = new Date(value);
  if (!value || Number.isNaN(d.getTime())) invalid("event_date", "Input should be a valid datetime");
  return d.toISOString();
}

function deleteEventRows(ids) {
  const gone = new Set(ids);
  db.events = db.events.filter((e) => !gone.has(e.event_id));
  db.eventTags = db.eventTags.filter(([, e]) => !gone.has(e));
  db.orgEvents = db.orgEvents.filter(([, e]) => !gone.has(e));
  db.saved = db.saved.filter(([, e]) => !gone.has(e));
  db.feedback = db.feedback.filter((f) => !gone.has(f.event_id)); // ON DELETE CASCADE
  for (const r of db.reports) if (gone.has(r.event_id)) r.event_id = null; // ON DELETE SET NULL
  for (const id of ids) deletePoster(id).catch(() => {});
}

// ---------- routes ----------

const routes = [];
const route = (method, pattern, handler) => {
  const keys = [];
  const re = new RegExp("^" + pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), "([^/]+)")) + "$");
  routes.push({ method, re, keys, handler });
};

route("POST", "/auth/login", async ({ json }) => {
  const user = db.users.find((u) => u.email.toLowerCase() === String(json?.email ?? "").toLowerCase());
  if (!user || user.pw !== (await hash(String(json?.password ?? "")))) fail(401, "Invalid email or password.");
  return issueToken(user.user_id);
});

route("POST", "/auth/signup", async ({ json }) => {
  const { name, email, password, tag_ids = [] } = json ?? {};
  checkName(name);
  if (!/^[^@\s]+@virginia\.edu$/i.test(email ?? "")) invalid("email", "Value error, Email must end in @virginia.edu.");
  if (!password) invalid("password", "Field required");
  if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) fail(409, "An account with that email already exists.");
  checkTags(tag_ids);
  const user_id = uuid();
  db.users.push({ user_id, full_name: name.trim(), email, pw: await hash(password), creation_date: nowIso() });
  for (const t of new Set(tag_ids)) db.userInterests.push([user_id, t]);
  return [201, issueToken(user_id)];
});

route("GET", "/users/me", ({ user }) => {
  const u = db.users.find((x) => x.user_id === user());
  return { user_id: u.user_id, full_name: u.full_name, email: u.email, creation_date: u.creation_date };
});

route("GET", "/users/me/events", ({ user }) => {
  const me = user();
  return eventsOut(db.events.filter((e) => e.event_creator === me));
});

route("GET", "/users/me/saved-events", ({ user }) => {
  const me = user();
  const ids = new Set(db.saved.filter(([u]) => u === me).map(([, e]) => e));
  return eventsOut(db.events.filter((e) => ids.has(e.event_id)));
});

route("POST", "/users/me/saved-events", ({ user, json }) => {
  const me = user();
  checkEvents(json?.event_ids);
  for (const id of json.event_ids) if (!db.saved.some(([u, e]) => u === me && e === id)) db.saved.push([me, id]);
  return [201, null];
});

route("DELETE", "/users/me/saved-events", ({ user, json }) => {
  const me = user();
  checkEvents(json?.event_ids);
  for (const id of json.event_ids) {
    if (!db.saved.some(([u, e]) => u === me && e === id)) fail(404, "Not all events provided are saved.");
  }
  db.saved = db.saved.filter(([u, e]) => !(u === me && json.event_ids.includes(e)));
  return [204, null];
});

route("GET", "/users/me/interests", ({ user }) => {
  const me = user();
  const ids = new Set(db.userInterests.filter(([u]) => u === me).map(([, t]) => t));
  return db.tags.filter((t) => ids.has(t.tag_id)).map(tagOut);
});

route("POST", "/users/me/interests", ({ user, json }) => {
  const me = user();
  const ids = json?.tag_ids ?? invalid("tag_ids", "Field required");
  checkTags(ids);
  for (const t of ids) if (!db.userInterests.some(([u, x]) => u === me && x === t)) db.userInterests.push([me, t]);
  return [201, null];
});

route("DELETE", "/users/me/interests", ({ user, json }) => {
  const me = user();
  const ids = json?.tag_ids ?? invalid("tag_ids", "Field required");
  checkTags(ids);
  for (const t of ids) if (!db.userInterests.some(([u, x]) => u === me && x === t)) fail(404, "Not all tags provided are interests.");
  db.userInterests = db.userInterests.filter(([u, t]) => !(u === me && ids.includes(t)));
  return [204, null];
});

route("GET", "/users/me/orgs", ({ user }) => {
  const me = user();
  return db.orgs.filter((o) => isAdmin(me, o.org_id)).map(orgOut);
});

route("PATCH", "/users/:id", ({ user, params, json }) => {
  if (params.id !== user()) fail(403, "You can only update your own account.");
  checkName(json?.name);
  db.users.find((u) => u.user_id === params.id).full_name = json.name.trim();
  return null;
});

route("DELETE", "/users/:id", ({ user, params }) => {
  const me = user();
  if (params.id !== me) fail(403, "You can only delete your own account.");
  deleteEventRows(db.events.filter((e) => e.event_creator === me).map((e) => e.event_id));
  db.users = db.users.filter((u) => u.user_id !== me);
  db.userInterests = db.userInterests.filter(([u]) => u !== me);
  db.saved = db.saved.filter(([u]) => u !== me);
  db.orgAdmins = db.orgAdmins.filter(([u]) => u !== me);
  db.reports = db.reports.filter((r) => r.user_id !== me); // ON DELETE CASCADE
  for (const f of db.feedback) if (f.user_id === me) f.user_id = null; // ON DELETE SET NULL
  return [204, null];
});

route("GET", "/tags", () => db.tags.map(tagOut));
route("GET", "/orgs", () => db.orgs.map(orgOut));

route("POST", "/orgs", ({ user, json }) => {
  const me = user();
  checkName(json?.name);
  if (typeof json.uva_status !== "boolean") invalid("uva_status", "Input should be a valid boolean");
  if (db.orgs.some((o) => o.org_name.toLowerCase() === json.name.trim().toLowerCase())) {
    fail(409, "An organization with that name already exists.");
  }
  const org = { org_id: uuid(), org_name: json.name.trim(), uva_status: json.uva_status, creation_date: nowIso() };
  db.orgs.push(org);
  db.orgAdmins.push([me, org.org_id]);
  return [201, orgOut(org)];
});

route("GET", "/orgs/:id/events", ({ user, params }) => {
  const me = user();
  findOrg(params.id);
  if (!isAdmin(me, params.id)) fail(403, "Forbidden - you are not an admin of this org.");
  const ids = new Set(db.orgEvents.filter(([o]) => o === params.id).map(([, e]) => e));
  return eventsOut(db.events.filter((e) => ids.has(e.event_id)));
});

route("DELETE", "/orgs/:id/events", ({ user, params, json }) => {
  const me = user();
  findOrg(params.id);
  if (!isAdmin(me, params.id)) fail(403, "Forbidden - you are not an admin of this org.");
  checkEvents(json?.event_ids);
  for (const id of json.event_ids) {
    if (!db.orgEvents.some(([o, e]) => o === params.id && e === id)) fail(404, "Not all events provided belong to this org.");
  }
  db.orgEvents = db.orgEvents.filter(([o, e]) => !(o === params.id && json.event_ids.includes(e)));
  return [204, null];
});

route("PATCH", "/orgs/:id", ({ user, params, json }) => {
  const me = user();
  const org = findOrg(params.id);
  if (!isAdmin(me, params.id)) fail(403, "Forbidden - you are not an admin of this org.");
  checkName(json?.name);
  if (typeof json.uva_status !== "boolean") invalid("uva_status", "Input should be a valid boolean");
  if (db.orgs.some((o) => o.org_id !== org.org_id && o.org_name.toLowerCase() === json.name.trim().toLowerCase())) {
    fail(409, "An organization with that name already exists.");
  }
  org.org_name = json.name.trim();
  org.uva_status = json.uva_status;
  return null;
});

route("DELETE", "/orgs/:id", ({ user, params }) => {
  const me = user();
  findOrg(params.id);
  if (!isAdmin(me, params.id)) fail(403, "Forbidden - you are not an admin of this org.");
  db.orgs = db.orgs.filter((o) => o.org_id !== params.id);
  db.orgEvents = db.orgEvents.filter(([o]) => o !== params.id);
  db.orgAdmins = db.orgAdmins.filter(([, o]) => o !== params.id);
  return [204, null];
});

route("GET", "/events", ({ query }) => {
  const now = nowIso();
  const name = (query.get("name") || "").trim().toLowerCase();
  const tagIds = query.getAll("tag_ids");
  const orgId = query.get("org_id");
  const list = db.events.filter((e) => {
    if (e.event_date <= now) return false;
    if (name && !e.event_name.toLowerCase().includes(name)) return false;
    if (tagIds.length && !db.eventTags.some(([t, ev]) => ev === e.event_id && tagIds.includes(t))) return false;
    if (orgId && !db.orgEvents.some(([o, ev]) => ev === e.event_id && o === orgId)) return false;
    return true;
  });
  return eventsOut(list);
});

route("POST", "/events", async ({ user, form }) => {
  const me = user();
  if (!form) invalid("name", "Field required");
  const name = form.get("name");
  checkName(name);
  const poster = form.get("poster");
  checkPoster(poster);
  const date = parseFormDate(form.get("event_date"));
  const tagIds = form.getAll("tag_ids");
  const orgId = form.get("org_id");
  if (orgId) {
    findOrg(orgId);
    if (!isAdmin(me, orgId)) fail(403, "Not authorized to link this event to specified org.");
  }
  checkTags(tagIds);
  const id = uuid();
  await putPoster(id, poster);
  db.events.push({ event_id: id, event_name: name.trim(), event_date: date, creation_date: nowIso(), event_creator: me, has_poster: true });
  for (const t of new Set(tagIds)) db.eventTags.push([t, id]);
  if (orgId) db.orgEvents.push([orgId, id]);
  return [201, { event_id: id }];
});

route("PATCH", "/events/:id", async ({ user, params, form }) => {
  const me = user();
  const ev = findEvent(params.id) ?? fail(404, "Event presented is not valid.");
  const link = db.orgEvents.find(([, e]) => e === ev.event_id);
  if (ev.event_creator !== me && !(link && isAdmin(me, link[0]))) fail(403, "You can only edit your own events.");
  const name = form?.get("name");
  if (name != null) checkName(name);
  const poster = form?.get("poster");
  if (poster) checkPoster(poster);
  const dateValue = form?.get("event_date");
  const date = dateValue ? parseFormDate(dateValue) : null;
  const add = form?.getAll("add_tag_ids") ?? [];
  const remove = form?.getAll("remove_tag_ids") ?? [];
  checkTags([...add, ...remove]);
  if (name != null) ev.event_name = name.trim();
  if (date) ev.event_date = date;
  if (poster) {
    await putPoster(ev.event_id, poster);
    ev.has_poster = true;
  }
  db.eventTags = db.eventTags.filter(([t, e]) => !(e === ev.event_id && remove.includes(t)));
  for (const t of add) if (!db.eventTags.some(([x, e]) => x === t && e === ev.event_id)) db.eventTags.push([t, ev.event_id]);
  return null;
});

route("DELETE", "/events", ({ user, json }) => {
  const me = user();
  checkEvents(json?.event_ids);
  for (const id of json.event_ids) if (findEvent(id).event_creator !== me) fail(403, "You can only delete events you created.");
  deleteEventRows(json.event_ids);
  return [204, null];
});

function submitter(headers, userId) {
  if (userId == null) return null;
  if (userId !== currentUser(headers)) fail(403, "You can only submit under your own user ID.");
  return userId;
}

route("POST", "/feedback", ({ headers, json }) => {
  const { content, stars, event_id = null, user_id = null } = json ?? {};
  if (typeof content !== "string") invalid("content", "Field required");
  if (content.length > 200) invalid("content", "String should have at most 200 characters");
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) invalid("stars", "Input should be between 1 and 5");
  if (event_id && !findEvent(event_id)) fail(404, "Event presented is not valid.");
  db.feedback.push({ feedback_id: uuid(), content, stars, submit_date: nowIso(), event_id, user_id: submitter(headers, user_id) });
  return [201, null];
});

route("POST", "/reports", ({ headers, json }) => {
  const { category, notes, event_id = null, user_id = null } = json ?? {};
  if (typeof category !== "string" || !category) invalid("category", "Field required");
  if (category.length > 36) invalid("category", "String should have at most 36 characters");
  if (typeof notes !== "string") invalid("notes", "Field required");
  if (notes.length > 200) invalid("notes", "String should have at most 200 characters");
  if (event_id && !findEvent(event_id)) fail(404, "Event presented is not valid.");
  db.reports.push({ report_id: uuid(), category, notes, submit_date: nowIso(), event_id, user_id: submitter(headers, user_id) });
  return [201, null];
});

// ---------- transport ----------

let ready;
async function ensureLoaded() {
  ready ??= (async () => {
    if (!load()) {
      db = await seed();
      save();
    }
  })();
  return ready;
}

export async function mockTransport(method, url, { headers = {}, json, form } = {}) {
  await ensureLoaded();
  await new Promise((r) => setTimeout(r, LATENCY));
  const [path, qs = ""] = url.split("?");
  const query = new URLSearchParams(qs);

  for (const r of routes) {
    if (r.method !== method) continue;
    const m = path.match(r.re);
    if (!m) continue;
    const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
    try {
      const out = await r.handler({ params, query, json, form, headers, user: () => currentUser(headers) });
      save();
      const [status, body] = Array.isArray(out) && typeof out[0] === "number" && out.length === 2 ? out : [200, out];
      return { status, body };
    } catch (err) {
      if (err instanceof HttpError) {
        db = JSON.parse(localStorage.getItem(KEY)); // throw away half-applied changes
        return { status: err.status, body: { detail: err.detail } };
      }
      if (err?.name === "QuotaExceededError") return { status: 507, body: { detail: "The demo storage is full. Clear site data to reset it." } };
      throw err;
    }
  }
  const known = routes.some((r) => r.re.test(path));
  return known
    ? { status: 405, body: { detail: "Method Not Allowed" } }
    : { status: 404, body: { detail: "Not Found" } };
}
