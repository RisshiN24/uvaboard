"use client";

import { useEffect, useRef, useState } from "react";

const MODES = [
  { id: "all", label: "All" },
  { id: "tailored", label: "Tailored" },
];

// Bottom dock: search, All / Tailored, and the filter drop-up (tags, org, dates, sort).
// `tags` and `orgs` are lists of { id, name }; filters hold ids.
export default function SearchDock({ filters, setFilters, tags, orgs }) {
  const [open, setOpen] = useState(false);
  const [caret, setCaret] = useState(150);
  const dockRef = useRef(null);
  const btnRef = useRef(null);
  const popRef = useRef(null);

  const update = (patch) => setFilters((f) => ({ ...f, ...patch }));
  const activeCount = filters.tags.size + (filters.org ? 1 : 0) + (filters.from ? 1 : 0) + (filters.to ? 1 : 0);

  const showPopup = (v) => {
    if (v && dockRef.current && btnRef.current) {
      const d = dockRef.current.getBoundingClientRect();
      const b = btnRef.current.getBoundingClientRect();
      setCaret(Math.max(14, d.right - (b.left + b.width / 2) - 6));
    }
    setOpen(v);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (ev) => {
      if (popRef.current?.contains(ev.target) || btnRef.current?.contains(ev.target)) return;
      setOpen(false);
    };
    const onKey = (ev) => ev.key === "Escape" && setOpen(false);
    document.addEventListener("click", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggleTag = (t) => {
    const next = new Set(filters.tags);
    next.has(t) ? next.delete(t) : next.add(t);
    update({ tags: next });
  };

  return (
    <div className="dock" ref={dockRef}>
      {open && (
        <div className="filters" role="dialog" aria-label="Filters" ref={popRef} style={{ "--caret": `${caret}px` }}>
          <div className="fhead">
            Filters <small>Tags, org, dates and sort order.</small>
          </div>
          <div className="row" aria-label="Tags">
            {tags.length === 0 && <small className="muted">No tags on the board yet.</small>}
            {tags.map((t) => (
              <button key={t.id} className="chip" aria-pressed={filters.tags.has(t.id)} onClick={() => toggleTag(t.id)}>
                {t.name}
              </button>
            ))}
          </div>
          <div className="row">
            <label>
              Org{" "}
              <select value={filters.org} onChange={(ev) => update({ org: ev.target.value })}>
                <option value="">Any org</option>
                {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </label>
            <label>From <input type="date" value={filters.from} onChange={(ev) => update({ from: ev.target.value })} /></label>
            <label>To <input type="date" value={filters.to} onChange={(ev) => update({ to: ev.target.value })} /></label>
            <label>
              Sort{" "}
              <select value={filters.sort} onChange={(ev) => update({ sort: ev.target.value })}>
                <option value="date">By date</option>
                <option value="az">A to Z</option>
              </select>
            </label>
            <button className="linkbtn" onClick={() => update({ tags: new Set(), org: "", from: "", to: "" })}>
              Clear filters
            </button>
          </div>
        </div>
      )}
      <div className="dock-bar">
        <label className="search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            placeholder="Search events, orgs, places…"
            aria-label="Search events"
            value={filters.q}
            onChange={(ev) => update({ q: ev.target.value })}
          />
        </label>
        <div className="seg" role="group" aria-label="Filter">
          {MODES.map((m) => (
            <button
              key={m.id}
              aria-pressed={filters.mode === m.id}
              onClick={() => update({ mode: m.id })}
            >
              {m.label}
            </button>
          ))}
        </div>
        <button
          ref={btnRef}
          className="fbtn"
          aria-label="Filters"
          aria-expanded={open}
          onClick={() => showPopup(!open)}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
            <path d="M3 5h18l-7 8.5V19l-4 2v-7.5z" />
          </svg>
          {activeCount > 0 && <span className="fcount">{activeCount}</span>}
        </button>
      </div>
    </div>
  );
}
