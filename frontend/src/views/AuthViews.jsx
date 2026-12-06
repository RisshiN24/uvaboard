"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Card, Count, Field, FormError, Page, TagPicker } from "@/components/ui";
import { SHOW_DEMO_LABELS } from "@/lib/api";

// Only follow ?next= to a path on this site.
export const safeNext = (next) => (typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/");

const UVA_EMAIL = /^[^@\s]+@virginia\.edu$/i;

function PasswordInput({ id, value, onChange, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(ev) => onChange(ev.target.value)}
        autoComplete={autoComplete}
        required
      />
      <button type="button" className="pw-eye" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"}>
        {show ? "Hide" : "Show"}
      </button>
    </div>
  );
}

// Send signed-in users on their way.
// `skip` while this form is the one signing in (it redirects itself).
function useAlreadySignedIn(next, skip) {
  const { ready, signedIn } = useApp();
  const router = useRouter();
  useEffect(() => {
    if (ready && signedIn && !skip) router.replace(safeNext(next));
  }, [ready, signedIn, next, router, skip]);
}

export function LoginView({ next }) {
  const { login, toast } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useAlreadySignedIn(next, busy);

  const submit = async (ev) => {
    ev.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email.trim(), password);
      toast("Welcome back!");
      router.replace(safeNext(next));
    } catch (err) {
      setError(err.status === 401 ? "That email and password don't match." : err.message);
      setBusy(false);
    }
  };

  return (
    <Page width="narrow">
      <Card className="auth index-card" tilt={-1}>
        <h1>Log in</h1>
        <p className="lede">Save flyers, get a board tailored to you, and post your own events.</p>
        <form onSubmit={submit} className="form">
          <Field label="UVA email" htmlFor="email">
            <input id="email" type="email" value={email} onChange={(ev) => setEmail(ev.target.value)} autoComplete="email" placeholder="abc1de@virginia.edu" maxLength={200} required />
          </Field>
          <Field label="Password" htmlFor="password">
            <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" />
          </Field>
          <FormError>{error}</FormError>
          <button className="btn pri wide" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
        </form>
        <p className="alt">
          New here? <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Make an account</Link>
        </p>
        {process.env.NODE_ENV !== "production" && SHOW_DEMO_LABELS && (
          <p className="demo-hint">
            Demo mode. Try <b>demo@virginia.edu</b> / <b>password123</b>
          </p>
        )}
      </Card>
    </Page>
  );
}

export function SignupView({ next }) {
  const { signup, toast, tags } = useApp();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tagIds, setTagIds] = useState([]);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useAlreadySignedIn(next, busy);

  const validate = () => {
    const e = {};
    if (!name.trim()) e.name = "Tell us your name.";
    else if (name.length > 200) e.name = "Keep it under 200 characters.";
    if (!UVA_EMAIL.test(email.trim())) e.email = "Use your @virginia.edu email.";
    if (password.length < 8) e.password = "Use at least 8 characters.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setError("");
    if (!validate()) return;
    setBusy(true);
    try {
      await signup({ name: name.trim(), email: email.trim(), password, tagIds });
      toast("Welcome to the board!");
      router.replace(safeNext(next));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Page width="narrow">
      <Card className="auth index-card" tilt={1}>
        <h1>Make an account</h1>
        <p className="lede">For students, staff and faculty with a UVA email.</p>
        <form onSubmit={submit} className="form" noValidate>
          <Field label="Name" htmlFor="name" error={errors.name} count={<Count value={name} max={200} />}>
            <input id="name" value={name} onChange={(ev) => setName(ev.target.value)} autoComplete="name" maxLength={200} required />
          </Field>
          <Field label="UVA email" htmlFor="email" error={errors.email} hint="Must end in @virginia.edu">
            <input id="email" type="email" value={email} onChange={(ev) => setEmail(ev.target.value)} autoComplete="email" placeholder="abc1de@virginia.edu" maxLength={200} required />
          </Field>
          <Field label="Password" htmlFor="password" error={errors.password} hint="At least 8 characters">
            <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="new-password" />
          </Field>
          <Field label="Interests" hint={tags?.length ? "Pick what you'd like to see. The Tailored board uses these. You can change them later." : undefined}>
            <TagPicker value={tagIds} onChange={setTagIds} label="Interests" />
          </Field>
          <FormError>{error}</FormError>
          <button className="btn pri wide" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
        </form>
        <p className="alt">
          Already have one? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Log in</Link>
        </p>
      </Card>
    </Page>
  );
}
