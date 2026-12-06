"use client";

import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { REPORT_CATEGORIES } from "@/components/EventModal";
import StarInput from "@/components/StarInput";
import { Card, Count, Field, FormError, Page, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";

const STAR_WORDS = ["", "Not great", "Could be better", "It's okay", "Pretty good", "Love it"];

// Feedback about the board itself, and reports of problems not tied to one flyer.
export default function FeedbackView({ tab }) {
  const { userId, signedIn, toast } = useApp();
  const [mode, setMode] = useState(tab === "report" ? "report" : "feedback");
  const [stars, setStars] = useState(0);
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("Other");
  const [notes, setNotes] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);

  const asUser = signedIn && !anonymous ? userId : null;

  const submit = async (ev) => {
    ev.preventDefault();
    setError("");
    if (mode === "feedback" && !stars) return setError("Pick a star rating.");
    if (mode === "report" && !notes.trim()) return setError("Tell us what's wrong.");
    setBusy(true);
    try {
      if (mode === "feedback") await api.sendFeedback({ content: content.trim(), stars, userId: asUser });
      else await api.sendReport({ category, notes: notes.trim(), userId: asUser });
      setSent(mode);
      toast(mode === "feedback" ? "Thanks for the feedback!" : "Report sent. Thank you.");
      setStars(0);
      setContent("");
      setNotes("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page width="narrow">
      <PageTitle sub="Tell the UVABoard team what's working and what isn't.">Feedback</PageTitle>
      <div className="seg tabs" role="tablist" aria-label="Kind of message">
        {[["feedback", "Rate the board"], ["report", "Report a problem"]].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={mode === id} aria-pressed={mode === id} onClick={() => { setMode(id); setSent(null); setError(""); }}>
            {label}
          </button>
        ))}
      </div>
      <Card tilt={mode === "feedback" ? -0.5 : 0.5} pin={mode === "feedback" ? "#f59e0b" : "#e3342f"} className="pad">
        {sent === mode ? (
          <div className="sent">
            <h3 className="card-h">{mode === "feedback" ? "Thanks! We read every note." : "Got it. We'll take a look."}</h3>
            <div className="row-btns">
              <button className="btn" onClick={() => setSent(null)}>Send another</button>
              <Link className="btn pri" href="/">Back to the board</Link>
            </div>
          </div>
        ) : (
          <form className="form" onSubmit={submit}>
            {mode === "feedback" ? (
              <>
                <Field label="How's the board working for you?">
                  <div className="star-row">
                    <StarInput value={stars} onChange={setStars} label="Rating" />
                    <span className="muted">{STAR_WORDS[stars]}</span>
                  </div>
                </Field>
                <Field label="Anything to add?" htmlFor="fbContent" count={<Count value={content} max={200} />}>
                  <textarea id="fbContent" rows={4} maxLength={200} value={content} onChange={(e) => setContent(e.target.value)} placeholder="What should we keep, fix or add?" />
                </Field>
              </>
            ) : (
              <>
                <Field label="Category" htmlFor="rpCat">
                  <select id="rpCat" value={category} onChange={(e) => setCategory(e.target.value)}>
                    {REPORT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label="What happened?" htmlFor="rpNotes" count={<Count value={notes} max={200} />} hint="To report one flyer, open it on the board and press Report.">
                  <textarea id="rpNotes" rows={4} maxLength={200} value={notes} onChange={(e) => setNotes(e.target.value)} />
                </Field>
              </>
            )}
            {signedIn && (
              <label className="check">
                <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
                Send without my name
              </label>
            )}
            <FormError>{error}</FormError>
            <div className="row-btns end">
              <button className="btn pri" disabled={busy}>{busy ? "Sending…" : mode === "feedback" ? "Send feedback" : "Send report"}</button>
            </div>
          </form>
        )}
      </Card>
    </Page>
  );
}
