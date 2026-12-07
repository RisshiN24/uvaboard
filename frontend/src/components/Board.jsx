"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import EventModal from "@/components/EventModal";
import Flyer from "@/components/Flyer";
import MonthJump from "@/components/MonthJump";
import SearchDock from "@/components/SearchDock";
import SiteHeader from "@/components/SiteHeader";
import { api } from "@/lib/api";
import { filterEvents, packBoard } from "@/lib/board";
import { useFlyers } from "@/lib/posters";

const START_FILTERS = { q: "", mode: "all", tags: new Set() };
const SEARCH_DELAY_MS = 300;

// `value`, once it has stopped changing for `ms`.
function useDebounced(value, ms) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}

// A sticky note pinned in the middle of the board (empty, loading and error states).
function BoardNote({ title, children, color = "#fde047" }) {
  return (
    <div className="empty in">
      <i className="pin" style={{ "--px": "0px", "--pc": "#e3342f" }} />
      <div className="paper t-sticky" style={{ "--c1": color, "--ar": 1 }}>
        <h3>{title}</h3>
        <div className="note-body">{children}</div>
      </div>
    </div>
  );
}

// The home board: a horizontally scrolling wall of upcoming flyers, soonest first.
// `view` is "saved" to show only the user's saved events.
export default function Board({ view }) {
  const { ready, signedIn, savedIds, interestIds, tags } = useApp();
  const savedOnly = view === "saved";
  const [result, setResult] = useState(null);
  const [filters, setFilters] = useState(START_FILTERS);
  const [openId, setOpenId] = useState(null);
  const [size, setSize] = useState(null); // board height + viewport width, measured on the client
  const [scrollX, setScrollX] = useState(0);
  const corkRef = useRef(null);
  const requestRef = useRef(0);

  // Search, tag chips, and Tailored interests all use the event feed's query filters.
  const name = useDebounced(filters.q.trim(), SEARCH_DELAY_MS);
  const tailored = filters.mode === "tailored";
  const tagKey = [...filters.tags].sort().join(",");
  const interestKey = tailored && signedIn ? [...interestIds].sort().join(",") : "";
  const searching = Boolean(name || tagKey);
  const canLoad = !tailored || (ready && Boolean(interestKey));
  const queryKey = JSON.stringify([name, tagKey, interestKey]);
  const currentResult = canLoad && result?.key === queryKey ? result : null;
  const rawEvents = currentResult?.events ?? null;
  const loadError = currentResult?.error;

  const load = useCallback(async () => {
    if (!canLoad) return;
    const request = ++requestRef.current;
    setResult(null);
    try {
      const primaryTags = interestKey || tagKey;
      const primary = api.events({ name, tagIds: primaryTags ? primaryTags.split(",") : undefined });
      let events;
      if (interestKey && tagKey && interestKey !== tagKey) {
        // Each tag group matches any of its IDs. Intersect the results to require both groups.
        const [tailoredEvents, tagMatches] = await Promise.all([
          primary,
          api.events({ name, tagIds: tagKey.split(",") }),
        ]);
        const matchingIds = new Set(tagMatches.map((event) => event.id));
        events = tailoredEvents.filter((event) => matchingIds.has(event.id));
      } else {
        events = await primary;
      }
      if (request === requestRef.current) setResult({ key: queryKey, events });
    } catch (err) {
      if (request !== requestRef.current) return;
      setResult({ key: queryKey, error: err.message });
    }
  }, [canLoad, name, tagKey, interestKey, queryKey]);

  useEffect(() => {
    load();
    return () => { requestRef.current += 1; };
  }, [load]);

  const { events, ready: postersReady } = useFlyers(rawEvents);

  const visible = useMemo(
    () => filterEvents(events, { savedOnly, saved: savedIds }),
    [events, savedOnly, savedIds]
  );

  const layout = useMemo(
    () =>
      size && postersReady
        ? packBoard(visible, { boardHeight: size.h, viewportWidth: size.w })
        : null,
    [visible, size, postersReady]
  );

  // Changes whenever the result set changes; used as a key so the flyers remount and pin in again.
  const contentKey = visible.map((e) => e.id).join(",");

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

  const months = layout?.months ?? [];
  let activeMonth = 0;
  months.forEach((m, i) => {
    if (m.x <= scrollX + 40) activeMonth = i;
  });

  const openEvent = events.find((e) => e.id === openId);
  const closeModal = useCallback(() => setOpenId(null), []);
  const onDeleted = useCallback((id) => {
    setResult((current) => current?.events
      ? { ...current, events: current.events.filter((event) => event.id !== id) }
      : current);
  }, []);

  // What to pin in the middle when there are no flyers to show.
  let note = null;
  if (!ready) {
    note = <BoardNote title="Pinning flyers…" color="#fef3c7"><p>One moment.</p></BoardNote>;
  } else if (savedOnly && !signedIn) {
    note = (
      <BoardNote title="Your saved flyers live here">
        <p><Link href="/login">Log in</Link> to save events and see them on one board.</p>
      </BoardNote>
    );
  } else if (tailored && !signedIn) {
    note = (
      <BoardNote title="A board just for you">
        <p><Link href="/login">Log in</Link> and pick some interests to see events picked for you.</p>
      </BoardNote>
    );
  } else if (tailored && interestIds.length === 0) {
    note = (
      <BoardNote title="No interests yet">
        <p><Link href="/me?tab=interests">Pick a few interests</Link> and this board fills with matching events.</p>
      </BoardNote>
    );
  } else if (loadError) {
    note = (
      <BoardNote title="Couldn't load the board" color="#fecaca">
        <p>{loadError}</p>
        <button className="btn pri sm" onClick={load}>Try again</button>
      </BoardNote>
    );
  } else if (!postersReady) {
    note = <BoardNote title="Pinning flyers…" color="#fef3c7"><p>One moment.</p></BoardNote>;
  } else if (visible.length === 0) {
    note = events.length === 0 && !searching && !tailored ? (
      <BoardNote title="The board is empty">
        <p>No upcoming events yet. <Link href="/post">Post the first flyer.</Link></p>
      </BoardNote>
    ) : savedOnly && savedIds.size === 0 ? (
      <BoardNote title="Nothing saved yet">
        <p>Open a flyer and press Save to keep it here.</p>
      </BoardNote>
    ) : (
      <BoardNote title="Nothing pinned here">
        <p>Try All, clear the search, or pick fewer tags.</p>
      </BoardNote>
    );
  }
  const showFlyers = !note;

  return (
    <>
      <SiteHeader active={savedOnly ? "saved" : "board"}>
        <MonthJump months={showFlyers ? months : []} activeMonth={activeMonth} onJump={jump} onStep={step} />
      </SiteHeader>

      <main className="cork" ref={corkRef} tabIndex={-1} onScroll={(ev) => setScrollX(ev.currentTarget.scrollLeft)}>
        <div className="board" style={{ width: showFlyers ? layout?.width || undefined : undefined }}>
          {showFlyers && layout?.months.map((m) => (
            <div key={m.key} className="mlab" style={{ left: m.x }}>{m.name}</div>
          ))}
          {showFlyers && layout?.days.map((d) => (
            <div key={d.key} className="dlab" style={{ left: d.x }}>
              {d.dow}<b>{d.day}</b>
            </div>
          ))}
          {showFlyers && (
            <Fragment key={contentKey}>
              {visible.map((e, i) => (
                <Flyer
                  key={e.id}
                  event={e}
                  index={i}
                  pos={layout?.positions[e.id]}
                  saved={savedIds.has(e.id)}
                  onOpen={setOpenId}
                />
              ))}
            </Fragment>
          )}
          {note}
        </div>
      </main>

      <SearchDock filters={filters} setFilters={setFilters} tags={tags ?? []} />

      {openEvent && <EventModal event={openEvent} onClose={closeModal} onDeleted={onDeleted} />}
    </>
  );
}
