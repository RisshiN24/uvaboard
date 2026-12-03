"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import BoardHeader from "@/components/BoardHeader";
import EventModal from "@/components/EventModal";
import Flyer from "@/components/Flyer";
import SearchDock from "@/components/SearchDock";
import { filterEvents, packBoard, rng, seedOf } from "@/lib/board";

const START_FILTERS = { q: "", mode: "all", tags: new Set(), org: "", from: "", to: "", sort: "date" };

// The home board: a horizontally scrolling wall of flyers, soonest first.
// `events` and `interests` are props so mock data can be swapped for API data later.
export default function Board({ events, interests }) {
  const [filters, setFilters] = useState(START_FILTERS);
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState(() => new Set());
  const [openId, setOpenId] = useState(null);
  const [toast, setToast] = useState("");
  const [size, setSize] = useState(null); // board height + viewport width, measured on the client
  const [scrollX, setScrollX] = useState(0);
  const corkRef = useRef(null);
  const toastTimer = useRef(null);

  const tags = useMemo(() => [...new Set(events.flatMap((e) => e.tags))].sort(), [events]);
  const orgs = useMemo(() => [...new Set(events.map((e) => e.org))].sort(), [events]);
  // Placeholder save counts until the Saves data comes from the API.
  const baseSaves = useMemo(() => {
    const out = {};
    for (const e of events) out[e.id] = 4 + Math.floor(rng(seedOf(e.id) * 7)() * 80);
    return out;
  }, [events]);

  const visible = useMemo(
    () => filterEvents(events, { ...filters, savedOnly, saved }, interests),
    [events, filters, savedOnly, saved, interests]
  );

  const layout = useMemo(
    () =>
      size
        ? packBoard(visible, { boardHeight: size.h, viewportWidth: size.w, byDate: filters.sort === "date" })
        : null,
    [visible, size, filters.sort]
  );

  // Changes whenever the result set or sort changes; used as a key so the flyers remount and pin in again.
  const contentKey = visible.map((e) => e.id).join(",") + "|" + filters.sort;

  // Measure the scroller so the layout fills the available height.
  useLayoutEffect(() => {
    const cork = corkRef.current;
    const measure = () => {
      const cs = getComputedStyle(cork);
      const h = cork.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      setSize((s) => (s && s.h === h && s.w === window.innerWidth ? s : { h, w: window.innerWidth }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(cork);
    return () => ro.disconnect();
  }, []);

  // Vertical mouse wheel scrolls the board sideways.
  useEffect(() => {
    const cork = corkRef.current;
    const onWheel = (ev) => {
      if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX) && !ev.ctrlKey) {
        cork.scrollLeft += ev.deltaY;
        ev.preventDefault();
      }
    };
    cork.addEventListener("wheel", onWheel, { passive: false });
    return () => cork.removeEventListener("wheel", onWheel);
  }, []);

  // Back to the start whenever the result set changes.
  useEffect(() => {
    if (corkRef.current) corkRef.current.scrollLeft = 0;
  }, [contentKey]);

  const step = useCallback((dir) => {
    const cork = corkRef.current;
    cork.scrollBy({ left: dir * cork.clientWidth * 0.75, behavior: "smooth" });
  }, []);
  const jump = (x) => corkRef.current.scrollTo({ left: Math.max(0, x - 10), behavior: "smooth" });

  // Left / right arrow keys scroll the board (not while typing or with the popup open).
  useEffect(() => {
    const onKey = (ev) => {
      if (openId != null || /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) return;
      if (ev.key === "ArrowRight") step(1);
      if (ev.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openId, step]);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  };

  const months = layout?.months ?? [];
  let activeMonth = 0;
  months.forEach((m, i) => {
    if (m.x <= scrollX + 40) activeMonth = i;
  });

  const openEvent = events.find((e) => e.id === openId);
  const toggleSave = () => {
    const next = new Set(saved);
    next.has(openId) ? next.delete(openId) : next.add(openId);
    setSaved(next);
    showToast(next.has(openId) ? "Saved to your board" : "Removed from saved");
  };
  const closeModal = useCallback(() => setOpenId(null), []);

  return (
    <>
      <BoardHeader
        months={months}
        activeMonth={activeMonth}
        onJump={jump}
        onStep={step}
        savedOnly={savedOnly}
        setSavedOnly={setSavedOnly}
        savedCount={saved.size}
        onPost={() => showToast("The post-a-flyer form is the next screen to build.")}
      />

      <main className="cork" ref={corkRef} tabIndex={-1} onScroll={(ev) => setScrollX(ev.currentTarget.scrollLeft)}>
        <div className="board" style={{ width: layout?.width || undefined }}>
          {layout?.months.map((m) => (
            <div key={m.key} className="mlab" style={{ left: m.x }}>{m.name}</div>
          ))}
          {layout?.days.map((d) => (
            <div key={d.key} className="dlab" style={{ left: d.x }}>
              {d.dow}<b>{d.day}</b>
            </div>
          ))}
          <Fragment key={contentKey}>
            {visible.map((e, i) => (
              <Flyer
                key={e.id}
                event={e}
                index={i}
                pos={layout?.positions[e.id]}
                saved={saved.has(e.id)}
                onOpen={setOpenId}
              />
            ))}
          </Fragment>
          {visible.length === 0 && (
            <div className="empty in">
              <i className="pin" style={{ "--px": "0px", "--pc": "#e3342f" }} />
              <div className="paper t-sticky" style={{ "--c1": "#fde047", "--ar": 1 }}>
                <h3>Nothing pinned here</h3>
                <p>Try All, clear the search, or loosen the filters.</p>
              </div>
            </div>
          )}
        </div>
      </main>

      <SearchDock filters={filters} setFilters={setFilters} tags={tags} orgs={orgs} />

      {openEvent && (
        <EventModal
          event={openEvent}
          saved={saved.has(openEvent.id)}
          saveCount={baseSaves[openEvent.id] + (saved.has(openEvent.id) ? 1 : 0)}
          onToggleSave={toggleSave}
          onClose={closeModal}
          onReport={() => showToast("Report sent to the moderators.")}
          onComingSoon={() => showToast("Org and profile pages come later.")}
        />
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
