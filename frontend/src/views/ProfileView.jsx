"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { initialsOf, useApp } from "@/components/AppProvider";
import { OrgBadge } from "@/components/OrgBadge";
import {
  Card,
  ConfirmButton,
  Count,
  EmptyNote,
  ErrorNote,
  Field,
  FlyerWall,
  FormError,
  LoginPrompt,
  Page,
  Spinner,
  TagPicker,
  useLoad,
} from "@/components/ui";
import { api } from "@/lib/api";

export const TABS = [
  ["flyers", "Your flyers"],
  ["saved", "Saved"],
  ["interests", "Interests"],
  ["orgs", "Orgs"],
  ["settings", "Settings"],
];

const monthYear = (iso) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : null);

function Section({ title, sub, actions, children }) {
  return (
    <section className="psec">
      <div className="psec-head">
        <div>
          <h2>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

function split(events) {
  const now = new Date();
  return { upcoming: events.filter((e) => e.date >= now), past: events.filter((e) => e.date < now).reverse() };
}

function FlyersTab() {
  const { toast } = useApp();
  const mine = useLoad(() => api.myEvents(), []);
  const remove = (id) => mine.setData((list) => list.filter((e) => e.id !== id));

  if (mine.error) return <ErrorNote message={mine.error} onRetry={mine.reload} />;
  if (!mine.data) return <Spinner />;
  const { upcoming, past } = split(mine.data);
  const actions = (e) => (
    <>
      <Link className="btn sm" href={`/events/${e.id}/edit`}>Edit</Link>
      <ConfirmButton
        confirmLabel="Delete"
        onConfirm={async () => {
          try {
            await api.deleteEvents([e.id]);
            remove(e.id);
            toast("Flyer taken down");
          } catch (err) {
            toast(err.message, "error");
          }
        }}
      >
        Delete
      </ConfirmButton>
    </>
  );

  return (
    <Section
      title="Your flyers"
      sub="Everything you've pinned up. Click a flyer to see it as others do."
      actions={<Link className="btn pri" href="/post">+ Post a flyer</Link>}
    >
      {mine.data.length === 0 ? (
        <EmptyNote title="No flyers yet">
          <p>Hosting something? <Link href="/post">Post your first flyer.</Link></p>
        </EmptyNote>
      ) : (
        <>
          <h3 className="sub-h">Upcoming <small>{upcoming.length}</small></h3>
          <FlyerWall events={upcoming} actions={actions} onDeleted={remove} empty={<p className="muted">Nothing upcoming.</p>} />
          {past.length > 0 && (
            <>
              <h3 className="sub-h">Past <small>{past.length}</small></h3>
              <FlyerWall events={past} actions={actions} onDeleted={remove} />
            </>
          )}
        </>
      )}
    </Section>
  );
}

function SavedTab() {
  const { savedIds, toggleSave } = useApp();
  const saved = useLoad(() => api.savedEvents(), []);
  // Follow saves and unsaves made elsewhere (e.g. in the event popup).
  const list = useMemo(() => saved.data?.filter((e) => savedIds.has(e.id)) ?? null, [saved.data, savedIds]);

  if (saved.error) return <ErrorNote message={saved.error} onRetry={saved.reload} />;
  if (!list) return <Spinner />;
  const { upcoming, past } = split(list);
  const actions = (e) => <button className="btn sm" onClick={() => toggleSave(e.id)}>Unsave</button>;

  return (
    <Section title="Saved events" sub="Events you've saved. Past ones can be rated from their popup." actions={<Link className="btn" href="/?view=saved">View on the board</Link>}>
      {list.length === 0 ? (
        <EmptyNote title="Nothing saved yet">
          <p>Open a flyer on the <Link href="/">board</Link> and press Save.</p>
        </EmptyNote>
      ) : (
        <>
          <h3 className="sub-h">Upcoming <small>{upcoming.length}</small></h3>
          <FlyerWall events={upcoming} actions={actions} empty={<p className="muted">Nothing upcoming.</p>} />
          {past.length > 0 && (
            <>
              <h3 className="sub-h">Past <small>{past.length}</small></h3>
              <FlyerWall events={past} actions={actions} />
            </>
          )}
        </>
      )}
    </Section>
  );
}

function InterestsTab() {
  const { interestIds, saveInterests, toast, tags, loadTags } = useApp();
  const [picked, setPicked] = useState(interestIds);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setPicked(interestIds), [interestIds]);

  const changed = picked.length !== interestIds.length || picked.some((id) => !interestIds.includes(id));

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await saveInterests(picked);
      toast("Interests saved");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title="Interests" sub="The Tailored board shows events tagged with any of these.">
      <Card tilt={-0.3} pin="#f59e0b" className="pad">
        {tags && tags.length === 0 ? (
          <div className="row-btns">
            <p className="muted">No tags are available right now.</p>
            <button className="btn sm" onClick={() => loadTags().catch(() => {})}>Reload</button>
          </div>
        ) : (
          <TagPicker value={picked} onChange={setPicked} label="Interests" />
        )}
        <FormError>{error}</FormError>
        <div className="row-btns end">
          <small className="muted">{picked.length} selected</small>
          <button className="btn" disabled={!changed || busy} onClick={() => setPicked(interestIds)}>Reset</button>
          <button className="btn pri" disabled={!changed || busy} onClick={save}>{busy ? "Saving…" : "Save interests"}</button>
        </div>
      </Card>
    </Section>
  );
}

function OrgsTab() {
  const { myOrgs } = useApp();
  return (
    <Section title="Your orgs" sub="Organizations you manage. Admins can post for the org and edit its page." actions={<Link className="btn pri" href="/orgs/new">Register an org</Link>}>
      {myOrgs.length === 0 ? (
        <EmptyNote title="You don't manage any orgs">
          <p>Browse the <Link href="/orgs">org directory</Link>, or register yours.</p>
        </EmptyNote>
      ) : (
        <ul className="org-grid">
          {myOrgs.map((o, i) => (
            <li key={o.id}>
              <OrgBadge org={o} index={i} admin />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function SettingsTab() {
  const { userId, profile, setProfile, logout, toast } = useApp();
  const router = useRouter();
  const [name, setName] = useState(profile?.name ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState("");
  const [delError, setDelError] = useState("");
  const [deleting, setDeleting] = useState(false);
  useEffect(() => setName(profile?.name ?? ""), [profile?.name]);

  const saveName = async (ev) => {
    ev.preventDefault();
    setError("");
    if (!name.trim()) return setError("Your name can't be empty.");
    setBusy(true);
    try {
      await api.updateName(userId, name.trim());
      setProfile({ name: name.trim() });
      toast("Name updated");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmWord = profile?.email || "delete my account";
  const deleteAccount = async (ev) => {
    ev.preventDefault();
    setDelError("");
    setDeleting(true);
    try {
      await api.deleteAccount(userId);
      logout();
      toast("Your account was deleted");
      router.push("/");
    } catch (err) {
      setDelError(err.message);
      setDeleting(false);
    }
  };

  return (
    <Section title="Settings">
      <div className="settings">
        <Card tilt={-0.3} pin="#2563eb" className="pad">
          <h3 className="card-h">Profile</h3>
          <form className="form" onSubmit={saveName}>
            <Field label="Name" htmlFor="setName" count={<Count value={name} max={200} />}>
              <input id="setName" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} autoComplete="name" />
            </Field>
            <Field label="Email" hint="Your UVA email can't be changed.">
              <p className="static">{profile?.email || "—"}</p>
            </Field>
            <FormError>{error}</FormError>
            <div className="row-btns end">
              <button className="btn pri" disabled={busy || name.trim() === (profile?.name ?? "")}>{busy ? "Saving…" : "Save name"}</button>
            </div>
          </form>
        </Card>

        <Card tilt={0.3} pin="#7c3aed" className="pad">
          <h3 className="card-h">Session</h3>
          <p className="muted">You stay logged in on this browser for 30 minutes at a time.</p>
          <button
            className="btn"
            onClick={() => {
              logout();
              toast("Logged out");
              router.push("/");
            }}
          >
            Log out
          </button>
        </Card>

        <Card tilt={-0.2} pin="#111827" className="pad danger-card">
          <h3 className="card-h">Delete account</h3>
          <p>
            This permanently deletes your account, <b>every flyer you posted</b>, your saved events, your interests,
            your org admin roles, and the reports you sent. Feedback you left stays, without your name.
          </p>
          <form className="form" onSubmit={deleteAccount}>
            <Field label={<>Type <b>{confirmWord}</b> to confirm</>} htmlFor="delConfirm">
              <input id="delConfirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
            </Field>
            <FormError>{delError}</FormError>
            <div className="row-btns end">
              <button className="btn danger-fill" disabled={confirm.trim() !== confirmWord || deleting}>
                {deleting ? "Deleting…" : "Delete my account"}
              </button>
            </div>
          </form>
        </Card>
      </div>
    </Section>
  );
}

export default function ProfileView({ tab }) {
  const { ready, signedIn, profile, savedIds, interestIds, myOrgs } = useApp();
  const current = TABS.some(([id]) => id === tab) ? tab : "flyers";

  if (!ready) return <Page><Spinner /></Page>;
  if (!signedIn) return <Page><LoginPrompt what="see your profile" next={`/me?tab=${current}`} /></Page>;

  const since = monthYear(profile?.created);
  return (
    <Page>
      <div className="profile-head">
        <div className="avatar big" aria-hidden="true"><span>{initialsOf(profile)}</span></div>
        <div className="profile-who">
          <h1>{profile?.name || "Your account"}</h1>
          <p>
            {profile?.email}
            {since && <> · on the board since {since}</>}
          </p>
          <ul className="stats">
            <li><b>{savedIds.size}</b> saved</li>
            <li><b>{interestIds.length}</b> interests</li>
            <li><b>{myOrgs.length}</b> orgs</li>
          </ul>
        </div>
      </div>

      <nav className="tabs-nav" aria-label="Profile sections">
        {TABS.map(([id, label], i) => (
          <Link
            key={id}
            href={`/me?tab=${id}`}
            scroll={false}
            aria-current={current === id ? "page" : undefined}
            style={{ "--t": `${[-1.5, 1, -0.5, 1.5, -1][i]}deg` }}
          >
            {label}
          </Link>
        ))}
      </nav>

      {current === "flyers" && <FlyersTab />}
      {current === "saved" && <SavedTab />}
      {current === "interests" && <InterestsTab />}
      {current === "orgs" && <OrgsTab />}
      {current === "settings" && <SettingsTab />}
    </Page>
  );
}
