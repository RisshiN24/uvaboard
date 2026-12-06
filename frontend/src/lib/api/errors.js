// Errors thrown by the API client. `status` is the HTTP status (0 when the server can't be reached).

export class ApiError extends Error {
  constructor(status, message, body) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }

  // True when the server has no such route yet (FastAPI's default 404 / 405 bodies).
  get notBuilt() {
    const d = this.body?.detail;
    return (this.status === 404 && d === "Not Found") || this.status === 405;
  }
}

// Field names in FastAPI validation errors, shown to people.
const FIELD_LABELS = {
  email: "Email",
  password: "Password",
  name: "Name",
  tag_ids: "Tags",
  event_ids: "Events",
  event_date: "Date",
  poster: "Poster",
  org_id: "Organization",
  content: "Feedback",
  stars: "Stars",
  category: "Category",
  notes: "Notes",
  uva_status: "UVA status",
};

// Turn a FastAPI error body into one readable sentence.
export function messageFrom(status, body) {
  const detail = body && typeof body === "object" ? body.detail : undefined;

  if ((status === 404 && detail === "Not Found") || status === 405) {
    return "The server doesn't support this yet.";
  }
  if (typeof detail === "string" && detail) return detail;
  if (Array.isArray(detail) && detail.length) {
    return detail
      .map((d) => {
        const field = Array.isArray(d.loc) ? d.loc.filter((p) => typeof p === "string" && p !== "body" && p !== "query").at(-1) : null;
        const label = field ? FIELD_LABELS[field] || field : null;
        const msg = String(d.msg || "is invalid").replace(/^Value error, /, "");
        return label ? `${label}: ${msg}` : msg;
      })
      .join(" ");
  }
  if (status === 401) return "Please log in again.";
  if (status === 403) return "You don't have permission to do that.";
  if (status === 413) return "That file is too large.";
  if (status >= 500) return "The server ran into a problem. Try again in a moment.";
  return `Request failed (${status}).`;
}
