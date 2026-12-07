"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import EventModal from "@/components/EventModal";
import FlyerPaper from "@/components/FlyerPaper";
import SiteHeader from "@/components/SiteHeader";
import { md, pick, rng, seedOf, tm } from "@/lib/board";
import { useFlyers } from "@/lib/posters";

const PIN_COLORS = ["#e3342f", "#2563eb", "#16a34a", "#f59e0b", "#db2777", "#7c3aed"];

// Page shell for everything except the board: header plus a scrolling main area.
export function Page({ active = null, width = "wide", children }) {
  return (
    <>
      <SiteHeader active={active} />
      <main className="page">
        <div className={`page-in ${width}`}>{children}</div>
      </main>
    </>
  );
}

// Page title written on a strip of paper, with an optional line under it and actions on the right.
export function PageTitle({ children, sub, actions }) {
  return (
    <div className="ptitle">
      <div>
        <h1>{children}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {actions && <div className="ptitle-acts">{actions}</div>}
    </div>
  );
}

// A white paper card pinned to the wall. `tilt` in degrees; `pin` colour or false.
export function Card({ children, className = "", tilt = 0, pin = "#e3342f", as: Tag = "section", ...rest }) {
  return (
    <Tag className={`card ${className}`} style={{ "--tilt": `${tilt}deg` }} {...rest}>
      {pin && <i className="pin" style={{ "--px": "0px", "--pc": pin }} />}
      {children}
    </Tag>
  );
}

// Label + control + hint/error, stacked.
export function Field({ label, hint, error, children, htmlFor, count }) {
  return (
    <div className={`field ${error ? "bad" : ""}`}>
      <div className="field-top">
        <label htmlFor={htmlFor}>{label}</label>
        {count}
      </div>
      {children}
      {error ? <p className="field-err" role="alert">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

// "12 / 200" style counter for text fields.
export const Count = ({ value, max }) => (
  <small className={`count ${value.length > max ? "over" : ""}`}>{value.length} / {max}</small>
);

export function FormError({ children }) {
  if (!children) return null;
  return <p className="form-err" role="alert">{children}</p>;
}

export function Spinner({ label = "Loading…" }) {
  return (
    <div className="loading" role="status">
      <span className="dot" /><span className="dot" /><span className="dot" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

// Sticky-note empty state.
export function EmptyNote({ title, children, color = "#fde047", tilt = -2 }) {
  return (
    <div className="sticky-note" style={{ "--c1": color, "--tilt": `${tilt}deg` }}>
      <i className="pin" style={{ "--px": "0px", "--pc": "#e3342f" }} />
      <h3>{title}</h3>
      {children && <div>{children}</div>}
    </div>
  );
}

export function ErrorNote({ message, onRetry }) {
  return (
    <EmptyNote title="Something went wrong" color="#fecaca">
      <p>{message}</p>
      {onRetry && <button className="btn sm" onClick={onRetry}>Try again</button>}
    </EmptyNote>
  );
}

// Shown in place of a page that needs a signed-in user.
export function LoginPrompt({ what = "see this page", next = "/" }) {
  return (
    <div className="center-note">
      <EmptyNote title="Log in first">
        <p>You need an account to {what}.</p>
        <div className="row-btns">
          <Link className="btn pri sm" href={`/login?next=${encodeURIComponent(next)}`}>Log in</Link>
          <Link className="btn sm" href={`/signup?next=${encodeURIComponent(next)}`}>Sign up</Link>
        </div>
      </EmptyNote>
    </div>
  );
}

// Chips for picking tags. `value` is a list of tag ids.
export function TagPicker({ value, onChange, tags, max, label = "Tags", disabled = false }) {
  const { tags: allTags } = useApp();
  const list = tags ?? allTags;
  if (list == null) return <Spinner label="Loading tags…" />;
  if (list.length === 0) return <p className="field-hint">No tags are available yet.</p>;
  const chosen = new Set(value);
  const toggle = (id) => {
    const next = new Set(chosen);
    if (next.has(id)) next.delete(id);
    else if (!max || next.size < max) next.add(id);
    onChange([...next]);
  };
  return (
    <div className="chips" role="group" aria-label={label}>
      {list.map((t) => (
        <button
          type="button"
          key={t.id}
          className="chip"
          aria-pressed={chosen.has(t.id)}
          disabled={disabled || (!chosen.has(t.id) && max && chosen.size >= max)}
          onClick={() => toggle(t.id)}
        >
          {t.name}
        </button>
      ))}
    </div>
  );
}

// Run `loader` on mount and whenever `deps` change (skipped while `enabled` is false).
// Returns { data, error, loading, reload, setData }.
export function useLoad(loader, deps = [], enabled = true) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const run = useCallback(loader, deps);
  const reload = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await run();
      setState({ data, error: null, loading: false });
    } catch (err) {
      setState((s) => ({ ...s, error: err.message, loading: false }));
    }
  }, [run]);
  useEffect(() => {
    if (enabled) reload();
  }, [reload, enabled]);
  return { ...state, reload, setData: (fn) => setState((s) => ({ ...s, data: typeof fn === "function" ? fn(s.data) : fn })) };
}

// A grid of small pinned flyers. Clicking one opens the event popup.
// `actions(event)` renders buttons under each flyer.
export function FlyerWall({ events: rawEvents, actions, onDeleted, empty }) {
  const { events, ready } = useFlyers(rawEvents);
  const [openId, setOpenId] = useState(null);
  const close = useCallback(() => setOpenId(null), []);
  const open = events.find((e) => e.id === openId);

  if (!ready) return <Spinner />;
  if (events.length === 0) return empty ?? null;

  return (
    <>
      <ul className="wall">
        {events.map((e, i) => {
          const r = rng(seedOf(e.id) * 97);
          const wide = e.tpl === "ticket" || e.tpl === "news" || e.tpl === "index";
          return (
            <li key={e.id} className={`mini ${wide ? "wide" : ""}`} style={{ "--r": `${(r() * 5 - 2.5).toFixed(2)}deg`, "--d": `${Math.min(i * 40, 500)}ms` }}>
              <button className="mini-fly" onClick={() => setOpenId(e.id)} aria-label={`${e.name}, ${md(e.date)}`}>
                <FlyerPaper event={e} />
                <i className="pin" style={{ "--px": "0px", "--pc": pick(r, PIN_COLORS) }} />
              </button>
              <div className="mini-cap">
                <b>{e.name}</b>
                <small>
                  {md(e.date)} · {tm(e.date)}
                  {e.date < new Date() && <span className="past">Past</span>}
                </small>
              </div>
              {actions && <div className="mini-acts">{actions(e)}</div>}
            </li>
          );
        })}
      </ul>
      {open && <EventModal event={open} onClose={close} onDeleted={onDeleted} />}
    </>
  );
}

// A button that asks "Are you sure?" in place before running `onConfirm`.
export function ConfirmButton({ children, confirmLabel = "Yes, do it", onConfirm, className = "btn sm", danger = true }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!asking) {
    return <button className={className} onClick={() => setAsking(true)}>{children}</button>;
  }
  return (
    <span className="confirm-inline">
      <button
        className={`btn sm ${danger ? "danger-fill" : "pri"}`}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await onConfirm();
          } finally {
            setBusy(false);
            setAsking(false);
          }
        }}
      >
        {busy ? "Working…" : confirmLabel}
      </button>
      <button className="btn sm" onClick={() => setAsking(false)} disabled={busy}>Cancel</button>
    </span>
  );
}
