// Turn API rows into the shapes the UI uses.
//
// The backend's response shapes are still settling, so each function accepts either
//   - an object with the column names from sql/db_setup.sql (event_id, event_name, ...), or
//   - a plain array (a row tuple) in the column order of that table.
// See frontend/README.md ("API contract") for the shape the frontend expects.

// MySQL DATETIME values come back without a time zone. Set this to true if the backend
// stores UTC and returns naive strings; leave false if it stores local (Eastern) wall-clock time.
const NAIVE_DATES_ARE_UTC = false;

const pad = (n) => String(n).padStart(2, "0");

export function parseApiDate(value) {
  if (value == null || value === "") return null;
  if (value instanceof Date) return value;
  let s = String(value).trim().replace(" ", "T");
  const naive = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s);
  if (naive && NAIVE_DATES_ARE_UTC) s += "Z";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

// "YYYY-MM-DDTHH:mm" in the browser's time zone. The board sorts and groups on this string.
export function localIso(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// A datetime-local input value ("2026-12-05T19:30") as ISO 8601 with the browser's UTC offset,
// e.g. "2026-12-05T19:30:00-05:00". The wall-clock time is kept as typed.
export function toApiDate(localValue) {
  const d = new Date(localValue);
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? "+" : "-";
  return `${localIso(d)}:00${sign}${pad(Math.floor(Math.abs(off) / 60))}:${pad(Math.abs(off) % 60)}`;
}

const first = (...values) => values.find((v) => v !== undefined && v !== null);

export function toTag(raw) {
  if (Array.isArray(raw)) return { id: String(raw[0]), name: String(raw[1] ?? raw[0]) };
  if (typeof raw === "string") return { id: raw, name: raw };
  return {
    id: String(first(raw.tag_id, raw.id)),
    name: String(first(raw.tag_name, raw.name, raw.tag_id, raw.id)),
  };
}

export function toOrg(raw) {
  if (Array.isArray(raw)) {
    return { id: String(raw[0]), name: String(raw[1]), uva: Boolean(raw[2]), created: parseApiDate(raw[3]) };
  }
  return {
    id: String(first(raw.org_id, raw.id)),
    name: String(first(raw.org_name, raw.name, "")),
    uva: Boolean(first(raw.uva_status, raw.uva, false)),
    created: parseApiDate(first(raw.creation_date, raw.created)),
  };
}

export function toUser(raw) {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    return { id: String(raw[0]), name: raw[1] ?? "", email: raw[2] ?? "", created: parseApiDate(raw[4] ?? raw[3]) };
  }
  return {
    id: String(first(raw.user_id, raw.id, "")),
    name: first(raw.full_name, raw.name, ""),
    email: first(raw.email, ""),
    created: parseApiDate(first(raw.creation_date, raw.created)),
  };
}

// Poster: a URL, a data URL, or base64 bytes. Anything else falls back to GET /events/{id}/poster.
function posterUrl(raw, id, base) {
  const p = first(raw.poster_url, raw.poster);
  if (typeof p === "string" && p) {
    if (/^(https?:|data:|blob:|\/)/.test(p)) return p;
    if (/^[A-Za-z0-9+/=\s]+$/.test(p) && p.length > 100) {
      const type = p.startsWith("iVBOR") ? "image/png" : "image/jpeg";
      return `data:${type};base64,${p.replace(/\s/g, "")}`;
    }
  }
  if (raw.poster_url === null) return null; // the API said there is no poster
  return `${base}/events/${encodeURIComponent(id)}/poster`;
}

// One event, in the shape the board and flyers use:
//   id, name, s (local "YYYY-MM-DDTHH:mm"), date (Date), created (Date), creatorId, by (creator name),
//   tags (names), tagIds, org (name), orgId, poster (URL or null),
//   loc, d, e, links (shown only when the API sends them; not in the schema today).
export function toEvent(raw, base = "/api") {
  let o = raw;
  if (Array.isArray(raw)) {
    // Events table order: event_id, event_name, poster, creation_date, event_date, event_creator
    o = { event_id: raw[0], event_name: raw[1], poster: raw[2], creation_date: raw[3], event_date: raw[4], event_creator: raw[5] };
  }
  const id = String(first(o.event_id, o.id));
  const date = parseApiDate(first(o.event_date, o.date)) ?? new Date();
  const end = parseApiDate(first(o.end_date, o.ends));

  let tags = first(o.tags, []);
  if (!Array.isArray(tags)) tags = [];
  let tagObjs = tags.map(toTag);
  if (!tagObjs.length && Array.isArray(o.tag_names)) {
    tagObjs = o.tag_names.map((n, i) => ({ id: String(o.tag_ids?.[i] ?? n), name: String(n) }));
  }

  const orgRaw = o.org && typeof o.org === "object" ? o.org : null;
  const orgId = first(orgRaw?.org_id, o.org_id, null);
  const orgName = first(orgRaw?.org_name, o.org_name, typeof o.org === "string" ? o.org : null, "");

  return {
    id,
    name: String(first(o.event_name, o.name, "Untitled event")),
    date,
    s: localIso(date),
    e: end ? localIso(end) : null,
    created: parseApiDate(o.creation_date),
    creatorId: first(o.event_creator, o.creator_id, null) && String(first(o.event_creator, o.creator_id)),
    by: first(o.creator_name, o.full_name, ""),
    tags: tagObjs.map((t) => t.name),
    tagIds: tagObjs.map((t) => t.id),
    org: orgName || "",
    orgId: orgId == null ? null : String(orgId),
    poster: posterUrl(o, id, base),
    loc: first(o.location, ""),
    d: first(o.description, ""),
    links: [],
    ...(o.flyer && { flyer: o.flyer }),
  };
}

export const toList = (rows, fn, ...rest) => (Array.isArray(rows) ? rows.map((r) => fn(r, ...rest)) : []);
