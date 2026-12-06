"use client";

import { useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { OrgBadge } from "@/components/OrgBadge";
import { EmptyNote, ErrorNote, Page, PageTitle, Spinner, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { eventOrgId } from "@/lib/api/normalize";

const KINDS = [
  ["all", "All"],
  ["uva", "UVA orgs"],
  ["ind", "Independent"],
];

// Directory of every organization.
export default function OrgsView() {
  const { myOrgs } = useApp();
  const orgs = useLoad(() => api.orgs(), []);
  const events = useLoad(() => api.events(), []);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");

  const counts = useMemo(() => {
    if (!events.data || !orgs.data) return null;
    const result = new Map();
    for (const event of events.data) {
      const id = eventOrgId(event, orgs.data);
      if (id) result.set(id, (result.get(id) ?? 0) + 1);
      else if (!event.orgKnown || event.org) return null;
    }
    return result;
  }, [events.data, orgs.data]);

  const mine = new Set(myOrgs.map((o) => o.id));
  const list = (orgs.data ?? []).filter((o) => {
    if (q.trim() && !o.name.toLowerCase().includes(q.trim().toLowerCase())) return false;
    if (kind === "uva" && !o.uva) return false;
    if (kind === "ind" && o.uva) return false;
    return true;
  });

  return (
    <Page active="orgs">
      <PageTitle sub="Clubs, departments and groups posting on the board.">
        Organizations
      </PageTitle>

      <div className="toolbar">
        <label className="search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input type="search" placeholder="Search organizations…" aria-label="Search organizations" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="seg" role="group" aria-label="Kind of org">
          {KINDS.map(([id, label]) => (
            <button key={id} aria-pressed={kind === id} onClick={() => setKind(id)}>{label}</button>
          ))}
        </div>
      </div>

      {orgs.error ? (
        <ErrorNote message={orgs.error} onRetry={orgs.reload} />
      ) : !orgs.data ? (
        <Spinner />
      ) : list.length === 0 ? (
        <EmptyNote title={orgs.data.length ? "No orgs match" : "No organizations yet"}>
          {orgs.data.length > 0 && <p>Try a different search.</p>}
        </EmptyNote>
      ) : (
        <ul className="org-grid">
          {list.map((o, i) => (
            <li key={o.id}>
            <OrgBadge org={o} index={i} count={counts ? counts.get(o.id) ?? 0 : undefined} admin={mine.has(o.id)} />
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
