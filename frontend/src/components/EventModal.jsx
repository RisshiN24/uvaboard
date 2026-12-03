"use client";

import { useEffect, useRef, useState } from "react";
import FlyerPaper from "@/components/FlyerPaper";
import { SHAPE, fullDate, toDate } from "@/lib/board";

const REPORT_CATEGORIES = ["Inappropriate content", "Wrong date or place", "Spam", "Event cancelled"];

// Event detail popup opened from a flyer.
export default function EventModal({ event, saved, saveCount, onToggleSave, onClose, onReport, onComingSoon }) {
  const closeRef = useRef(null);
  const [reporting, setReporting] = useState(false);
  const [category, setCategory] = useState(REPORT_CATEGORIES[0]);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    const last = document.activeElement;
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (ev) => ev.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      last?.focus?.();
    };
  }, [onClose]);

  const later = (ev) => {
    ev.preventDefault();
    onComingSoon();
  };
  const wide = SHAPE[event.tpl][0] === 2;

  return (
    <div className="scrim" onClick={(ev) => ev.target === ev.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="mTitle">
        <button className="close" aria-label="Close" ref={closeRef} onClick={onClose}>×</button>
        <div className="m-fly" style={{ "--mw": wide ? "min(400px,42vw)" : "min(280px,34vw)" }}>
          <FlyerPaper event={event} />
        </div>
        <div className="m-info">
          <div className="tags">
            {event.tags.map((t) => <span className="tag" key={t}>{t}</span>)}
          </div>
          <h2 id="mTitle">{event.name}</h2>
          <p className="m-by">
            Hosted by <a href="#" onClick={later}>{event.org}</a> · posted by <a href="#" onClick={later}>@{event.by}</a>
          </p>
          <dl>
            <dt>Starts</dt><dd>{fullDate(toDate(event.s))}</dd>
            <dt>Ends</dt><dd>{fullDate(toDate(event.e))}</dd>
            <dt>Where</dt><dd>{event.loc}</dd>
          </dl>
          <p className="d">{event.d}</p>
          {event.links.length > 0 && (
            <div className="m-links">
              {event.links.map((l) => <a href="#" key={l} onClick={later}>{l} ↗</a>)}
            </div>
          )}
          <div className="acts">
            <button className={`btn ${saved ? "on" : "pri"}`} onClick={onToggleSave}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.4">
                <path d="M6 3h12v18l-6-5-6 5z" />
              </svg>
              {saved ? "Saved" : "Save"} · {saveCount}
            </button>
            <button className="btn" onClick={() => setReporting((v) => !v)}>Report</button>
          </div>
          {reporting && (
            <form
              className="rep"
              onSubmit={(ev) => {
                ev.preventDefault();
                setReporting(false);
                setNotes("");
                onReport({ eventId: event.id, category, notes });
              }}
            >
              <select aria-label="Report category" value={category} onChange={(ev) => setCategory(ev.target.value)}>
                {REPORT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <textarea
                rows={3}
                maxLength={1000}
                placeholder="Notes (optional)"
                aria-label="Report notes"
                value={notes}
                onChange={(ev) => setNotes(ev.target.value)}
              />
              <button className="btn pri" type="submit">Send report</button>
            </form>
          )}
          <p className="note">Feedback with stars opens after the event ends.</p>
        </div>
      </div>
    </div>
  );
}
