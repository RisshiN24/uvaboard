// Turn API rows into the shapes the UI uses.
//
// The backend's response shapes are still settling, so each function accepts either
//   - an object with the column names from sql/db_setup.sql (event_id, event_name, ...), or
//   - a plain array (a row tuple) in the column order of that table.
// See frontend/README.md ("API contract") for the shape the frontend expects.

const pad = (n) => String(n).padStart(2, "0");

export function parseApiDate(value, assumeUtc = false) {
  if (value == null || value === "") return null;
  if (value instanceof Date) return value;
  let s = String(value).trim().replace(" ", "T");
  const naive = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s);
  if (naive && assumeUtc) s += "Z";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

// "YYYY-MM-DDTHH:mm" in the browser's time zone. The board sorts and groups on this string.
export function localIso(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Convert the browser's local input time to the same instant in UTC.
export function toApiDate(localValue) {
  return new Date(localValue).toISOString();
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

function posterUrl(raw) {
  const url = typeof raw.poster_url === "string" ? raw.poster_url.trim() : "";
  if (url && /^(https?:|data:|blob:|\/)/i.test(url)) return url;

  if (typeof raw.poster !== "string") return null;
  const poster = raw.poster.trim();
  const bytes = poster.replace(/\s/g, "");
  if (/^[A-Za-z0-9+/]+={0,2}$/.test(bytes)) {
    if (bytes.startsWith("iVBORw0KGgo")) return `data:image/png;base64,${bytes}`;
    if (bytes.startsWith("/9j/")) return `data:image/jpeg;base64,${bytes}`;
  }
  return /^(https?:|data:|blob:|\/)/i.test(poster) ? poster : null;
}

function eventTags(raw, catalog) {
  const tags = raw.tags?.length ? raw.tags : raw.tag_names ?? [];
  const ids = raw.tag_ids ?? [];
  const known = new Map();
  const unresolved = new Set();

  for (let i = 0; i < Math.max(tags.length, ids.length); i++) {
    const value = tags[i];
    const tag = value && typeof value === "object" ? toTag(value) : null;
    const id = tag?.id ?? ids[i];
    const label = tag?.name ?? value;
    let match = catalog.find((item) => item.id === (id ?? label));
    if (!id && !match && label) {
      const named = catalog.filter((item) => item.name === label);
      if (named.length === 1) match = named[0];
    }

    const tagId = id ?? match?.id;
    const name = label && label !== tagId ? label : match?.name ?? tagId;
    if (tagId) known.set(tagId, name);
    else if (label) unresolved.add(label);
  }

  // Keep labels aligned with their IDs for the board's filter controls.
  const names = [...known.values()];
  return { tags: [...names, ...[...unresolved].filter((name) => !names.includes(name))], tagIds: [...known.keys()] };
}

export function eventOrgId(event, orgs) {
  if (event.orgId || !event.org) return event.orgId;
  const named = orgs.filter((org) => org.name === event.org);
  return named.length === 1 ? named[0].id : null;
}

// One event, in the shape the board and flyers use:
//   id, name, s (local "YYYY-MM-DDTHH:mm"), date (Date), created (Date), creatorId, by (creator name),
//   tags (names), tagIds, org (name), orgId, poster (URL or null),
//   loc, d, e, links (shown only when the API sends them; not in the schema today).
export function toEvent(raw, catalog = []) {
  let o = raw;
  if (Array.isArray(raw)) {
    // Events table order: event_id, event_name, poster, creation_date, event_date, event_creator
    o = { event_id: raw[0], event_name: raw[1], poster: raw[2], creation_date: raw[3], event_date: raw[4], event_creator: raw[5] };
  }
  const id = String(first(o.event_id, o.id));
  const date = parseApiDate(first(o.event_date, o.date), true);
  if (!date) throw new Error("The server returned a flyer without a valid event date.");
  const end = parseApiDate(first(o.end_date, o.ends), true);

  const orgRaw = o.org && typeof o.org === "object" ? o.org : null;
  const orgId = first(orgRaw?.org_id, o.org_id, null);
  const orgName = first(orgRaw?.org_name, o.org_name, typeof o.org === "string" ? o.org : null, "");

  return {
    id,
    name: String(first(o.event_name, o.name, "Untitled event")),
    date,
    s: localIso(date),
    e: end ? localIso(end) : null,
    created: parseApiDate(o.creation_date, true),
    creatorId: first(o.event_creator, o.creator_id, null) && String(first(o.event_creator, o.creator_id)),
    by: first(o.creator_name, o.full_name, ""),
    ...eventTags(o, catalog),
    org: orgName || "",
    orgId: orgId == null ? null : String(orgId),
    orgKnown: ["org", "org_id", "org_name"].some((key) => Object.hasOwn(o, key)),
    poster: posterUrl(o),
    loc: first(o.location, ""),
    d: first(o.description, ""),
    links: [],
    ...(o.flyer && { flyer: o.flyer }),
  };
}

export const toList = (rows, fn, ...rest) => (Array.isArray(rows) ? rows.map((r) => fn(r, ...rest)) : []);
