"use client";

import { useEffect, useRef, useState } from "react";

const MODES = [
  { id: "all", label: "All" },
  { id: "tailored", label: "Tailored" },
];

// Bottom dock: search, All / Tailored, and the tag filter drop-up.
// `tags` is the tag catalog as { id, name }; filters.tags holds tag ids.
export default function SearchDock({ filters, setFilters, tags }) {
  const [open, setOpen] = useState(false);
  const [caret, setCaret] = useState(150);
  const dockRef = useRef(null);
  const btnRef = useRef(null);
  const popRef = useRef(null);

  const update = (patch) => setFilters((f) => ({ ...f, ...patch }));
  const activeCount = filters.tags.size;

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
        <div className="filters" role="dialog" aria-label="Filter by tag" ref={popRef} style={{ "--caret": `${caret}px` }}>
          <div className="fhead">
            Tags <small>Show events with any of these tags.</small>
          </div>
          <div className="row" aria-label="Tags">
            {tags.length === 0 && <small className="muted">No tags yet.</small>}
            {tags.map((t) => (
              <button key={t.id} className="chip" aria-pressed={filters.tags.has(t.id)} onClick={() => toggleTag(t.id)}>
                {t.name}
              </button>
            ))}
          </div>
          {filters.tags.size > 0 && (
            <div className="row">
              <button className="linkbtn" onClick={() => update({ tags: new Set() })}>
                Clear tags
              </button>
            </div>
          )}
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
            placeholder="Search events by name…"
            aria-label="Search events"
            value={filters.q}
            onChange={(ev) => update({ q: ev.target.value })}
          />
        </label>
        <div className="seg" role="group" aria-label="Board">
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
          aria-label="Filter by tag"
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
