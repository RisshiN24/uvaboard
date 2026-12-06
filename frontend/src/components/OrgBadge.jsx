import Link from "next/link";
import { pick, rng, seedOf } from "@/lib/board";

const BANDS = ["#1d4ed8", "#dc2626", "#0f766e", "#7c3aed", "#ea580c", "#be185d", "#15803d", "#0369a1"];
const PIN_COLORS = ["#e3342f", "#2563eb", "#16a34a", "#f59e0b", "#db2777", "#111827"];

export const uvaLabel = (uva) => (uva ? "UVA org" : "Independent");

// Initials for an org's name: "Dice & Dragons" -> "DD".
export const orgInitials = (name) =>
  name
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9]/.test(w[0] || ""))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "?";

export const orgColor = (id) => pick(rng(seedOf(id) * 17 + 1), BANDS);

// An org as a pinned index card linking to its page.
export function OrgBadge({ org, index = 0, count, admin = false }) {
  const r = rng(seedOf(org.id) * 29 + 3);
  const tilt = (r() * 3 - 1.5).toFixed(2);
  return (
    <Link href={`/orgs/${org.id}`} className="org-badge" style={{ "--tilt": `${tilt}deg`, "--band": orgColor(org.id), "--d": `${Math.min(index * 30, 400)}ms` }}>
      <i className="pin" style={{ "--px": "0px", "--pc": pick(r, PIN_COLORS) }} />
      <span className="org-mark" aria-hidden="true">{orgInitials(org.name)}</span>
      <span className="org-name">{org.name}</span>
      <span className="org-meta">
        <span className={`stamp-sm ${org.uva ? "uva" : ""}`}>{uvaLabel(org.uva)}</span>
        {org.created && <span>since {org.created.getFullYear()}</span>}
      </span>
      {(count != null || admin) && (
        <span className="org-foot">
          {count != null && <span>{count === 0 ? "No upcoming events" : `${count} upcoming event${count === 1 ? "" : "s"}`}</span>}
          {admin && <span className="admin-tag">You manage this</span>}
        </span>
      )}
    </Link>
  );
}
