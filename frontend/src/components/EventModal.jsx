"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import FlyerPaper from "@/components/FlyerPaper";
import StarInput from "@/components/StarInput";
import { api } from "@/lib/api";
import { fullDate, shapeOf, toDate } from "@/lib/board";

// Report categories. The Reports table allows 36 characters.
export const REPORT_CATEGORIES = ["Inappropriate content", "Wrong date or place", "Spam", "Event cancelled", "Other"];

// Event detail popup opened from a flyer. Save, report, leave feedback (after the event),
// and edit or delete your own flyer.
export default function EventModal({ event, onClose, onDeleted }) {
  const { userId, signedIn, savedIds, toggleSave, toast } = useApp();
  const closeRef = useRef(null);
  const [panel, setPanel] = useState(null); // "report" | "feedback" | "delete"
  const [busy, setBusy] = useState(false);
  const [category, setCategory] = useState(REPORT_CATEGORIES[0]);
  const [notes, setNotes] = useState("");
  const [stars, setStars] = useState(0);
  const [content, setContent] = useState("");

  useEffect(() => {
    const last = document.activeElement;
    closeRef.current?.focus();
    const onKey = (ev) => ev.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      last?.focus?.();
    };
  }, [onClose]);

  const saved = savedIds.has(event.id);
  const mine = !!userId && event.creatorId === userId;
  const past = event.date < new Date();
  const wide = shapeOf(event)[0] === 2;
  const toggle = (name) => setPanel((p) => (p === name ? null : name));

  const sendReport = async (ev) => {
    ev.preventDefault();
    setBusy(true);
    try {
      await api.sendReport({ category, notes: notes.trim(), eventId: event.id, userId: userId ?? null });
      toast("Report sent to the moderators. Thank you.");
      setPanel(null);
      setNotes("");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const sendFeedback = async (ev) => {
    ev.preventDefault();
    if (!stars) return toast("Pick a star rating first.", "error");
    setBusy(true);
    try {
      await api.sendFeedback({ content: content.trim(), stars, eventId: event.id, userId: userId ?? null });
      toast("Thanks for the feedback!");
      setPanel(null);
      setStars(0);
      setContent("");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.deleteEvents([event.id]);
      toast("Flyer taken down");
      onDeleted?.(event.id);
      onClose();
    } catch (err) {
      toast(err.message, "error");
      setBusy(false);
    }
  };

  return (
    <div className="scrim" onClick={(ev) => ev.target === ev.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="mTitle">
        <button className="close" aria-label="Close" ref={closeRef} onClick={onClose}>×</button>
        <div className="m-fly" style={{ "--mw": wide ? "min(400px,42vw)" : "min(280px,34vw)" }}>
          <FlyerPaper event={event} />
        </div>
        <div className="m-info">
          {event.tags.length > 0 && (
            <div className="tags">
              {event.tags.map((t) => <span className="tag" key={t}>{t}</span>)}
            </div>
          )}
          <h2 id="mTitle">{event.name}</h2>
          {(event.org || event.by) && (
            <p className="m-by">
              {event.org && (
                <>Hosted by {event.orgId ? <Link href={`/orgs/${event.orgId}`}>{event.org}</Link> : <b>{event.org}</b>}</>
              )}
              {event.org && event.by && " · "}
              {event.by && <>posted by <b>{mine ? "you" : event.by}</b></>}
            </p>
          )}
          <dl>
            <dt>{event.e ? "Starts" : "When"}</dt><dd>{fullDate(event.date)}</dd>
            {event.e && <><dt>Ends</dt><dd>{fullDate(toDate(event.e))}</dd></>}
            {event.loc && <><dt>Where</dt><dd>{event.loc}</dd></>}
          </dl>
          {event.d && <p className="d">{event.d}</p>}
          {past && <p className="pill-note">This event has already happened.</p>}

          <div className="acts">
            {signedIn ? (
              <button className={`btn ${saved ? "on" : "pri"}`} onClick={() => toggleSave(event.id)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                  <path d="M6 3h12v18l-6-5-6 5z" />
                </svg>
                {saved ? "Saved" : "Save"}
              </button>
            ) : (
              <Link className="btn pri" href="/login">Log in to save</Link>
            )}
            {mine && <Link className="btn" href={`/events/${event.id}/edit`}>Edit</Link>}
            {past && <button className="btn" aria-expanded={panel === "feedback"} onClick={() => toggle("feedback")}>Rate it</button>}
            {!mine && <button className="btn" aria-expanded={panel === "report"} onClick={() => toggle("report")}>Report</button>}
            {mine && <button className="btn danger" aria-expanded={panel === "delete"} onClick={() => toggle("delete")}>Delete</button>}
          </div>

          {panel === "report" && (
            <form className="rep" onSubmit={sendReport}>
              <label className="sr-only" htmlFor="repCat">Report category</label>
              <select id="repCat" value={category} onChange={(ev) => setCategory(ev.target.value)}>
                {REPORT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <textarea
                rows={3}
                maxLength={200}
                placeholder="What's wrong? (optional)"
                aria-label="Report notes"
                value={notes}
                onChange={(ev) => setNotes(ev.target.value)}
              />
              <div className="rep-row">
                <small>{200 - notes.length} characters left</small>
                <button className="btn pri" type="submit" disabled={busy}>{busy ? "Sending…" : "Send report"}</button>
              </div>
            </form>
          )}

          {panel === "feedback" && (
            <form className="rep" onSubmit={sendFeedback}>
              <StarInput value={stars} onChange={setStars} label="How was it?" />
              <textarea
                rows={3}
                maxLength={200}
                placeholder="How was it? (optional)"
                aria-label="Feedback"
                value={content}
                onChange={(ev) => setContent(ev.target.value)}
              />
              <div className="rep-row">
                <small>{200 - content.length} characters left</small>
                <button className="btn pri" type="submit" disabled={busy}>{busy ? "Sending…" : "Send feedback"}</button>
              </div>
            </form>
          )}

          {panel === "delete" && (
            <div className="rep confirm">
              <p>Take this flyer down for good? Saves, tags and feedback on it are deleted too.</p>
              <div className="rep-row">
                <button className="btn" onClick={() => setPanel(null)}>Keep it</button>
                <button className="btn danger-fill" onClick={remove} disabled={busy}>{busy ? "Deleting…" : "Delete flyer"}</button>
              </div>
            </div>
          )}

          {!past && <p className="note">Rating opens after the event.</p>}
        </div>
      </div>
    </div>
  );
}
