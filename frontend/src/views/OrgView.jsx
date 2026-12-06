"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { orgColor, orgInitials, uvaLabel } from "@/components/OrgBadge";
import { Card, ConfirmButton, Count, EmptyNote, ErrorNote, Field, FlyerWall, FormError, Page, Spinner, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { eventOrgId } from "@/lib/api/normalize";
import { md, tm } from "@/lib/board";

// Yes / No for "official UVA organization", as two radio pills.
export function UvaChoice({ value, onChange, name = "uva" }) {
  return (
    <div className="choice" role="radiogroup" aria-label="UVA status">
      <label className={value === true ? "on" : ""}>
        <input type="radio" name={name} checked={value === true} onChange={() => onChange(true)} />
        <b>UVA org</b>
        <small>An official UVA organization, club (CIO) or department.</small>
      </label>
      <label className={value === false ? "on" : ""}>
        <input type="radio" name={name} checked={value === false} onChange={() => onChange(false)} />
        <b>Independent</b>
        <small>A group in the UVA community that isn&apos;t officially part of UVA.</small>
      </label>
    </div>
  );
}

function EditDetails({ org, onSaved }) {
  const { toast } = useApp();
  const [name, setName] = useState(org.name);
  const [uva, setUva] = useState(org.uva);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const changed = name.trim() !== org.name || uva !== org.uva;

  const save = async (ev) => {
    ev.preventDefault();
    setError("");
    if (!name.trim()) return setError("The org needs a name.");
    setBusy(true);
    try {
      await api.updateOrg(org.id, { name: name.trim(), uva });
      toast("Org updated");
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card tilt={-0.3} pin="#2563eb" className="pad">
      <h3 className="card-h">Details</h3>
      <form className="form" onSubmit={save}>
        <Field label="Name" htmlFor="orgName" count={<Count value={name} max={200} />}>
          <input id="orgName" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} />
        </Field>
        <Field label="Status">
          <UvaChoice value={uva} onChange={setUva} name="editUva" />
        </Field>
        <FormError>{error}</FormError>
        <div className="row-btns end">
          <button className="btn pri" disabled={!changed || busy}>{busy ? "Saving…" : "Save changes"}</button>
        </div>
      </form>
    </Card>
  );
}

function LinkedEvents({ org, onUnlinked }) {
  const { toast } = useApp();
  const linked = useLoad(() => api.orgEvents(org.id), [org.id]);
  const [picked, setPicked] = useState(() => new Set());

  const toggle = (id) =>
    setPicked((cur) => {
      const next = new Set(cur);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const unlink = async () => {
    const ids = [...picked];
    try {
      await api.unlinkOrgEvents(org.id, ids);
      linked.setData((list) => list.filter((e) => !picked.has(e.id)));
      setPicked(new Set());
      onUnlinked();
      toast(`Removed ${ids.length} event${ids.length === 1 ? "" : "s"} from ${org.name}`);
    } catch (err) {
      toast(err.message, "error");
    }
  };

  return (
    <Card tilt={0.3} pin="#16a34a" className="pad">
      <h3 className="card-h">Events linked to this org</h3>
      <p className="muted">Unlinking takes the org&apos;s name off an event. The flyer itself stays up; only the person who posted it can delete it.</p>
      {linked.error ? (
        <FormError>{linked.error}</FormError>
      ) : !linked.data ? (
        <Spinner />
      ) : linked.data.length === 0 ? (
        <p className="muted">No events are linked yet.</p>
      ) : (
        <>
          <ul className="checklist">
            {linked.data.map((e) => (
              <li key={e.id}>
                <label>
                  <input type="checkbox" checked={picked.has(e.id)} onChange={() => toggle(e.id)} />
                  <span className="cl-name">{e.name}</span>
                  <span className="cl-date">
                    {md(e.date)} · {tm(e.date)}
                    {e.date < new Date() && <span className="past">Past</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="row-btns end">
            <small className="muted">{picked.size} selected</small>
            {picked.size > 0 && (
              <ConfirmButton className="btn" confirmLabel={`Unlink ${picked.size}`} onConfirm={unlink}>
                Unlink selected
              </ConfirmButton>
            )}
          </div>
        </>
      )}
    </Card>
  );
}

function DeleteOrg({ org, onDeleted }) {
  const { toast } = useApp();
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const remove = async (ev) => {
    ev.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.deleteOrg(org.id);
      toast(`${org.name} was deleted`);
      onDeleted();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Card tilt={-0.2} pin="#111827" className="pad danger-card">
      <h3 className="card-h">Delete organization</h3>
      <p>This removes the org, its admins and its links to events. The events stay up without the org name.</p>
      <form className="form" onSubmit={remove}>
        <Field label={<>Type <b>{org.name}</b> to confirm</>} htmlFor="delOrg">
          <input id="delOrg" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
        </Field>
        <FormError>{error}</FormError>
        <div className="row-btns end">
          <button className="btn danger-fill" disabled={confirm.trim() !== org.name || busy}>{busy ? "Deleting…" : "Delete org"}</button>
        </div>
      </form>
    </Card>
  );
}

// One organization: its upcoming flyers, plus admin tools for its admins.
export default function OrgView({ orgId }) {
  const { myOrgs, refreshUser, ready } = useApp();
  const router = useRouter();
  const orgs = useLoad(() => api.orgs(), [orgId]);
  const events = useLoad(() => api.events(), [orgId]);
  const org = orgs.data?.find((o) => o.id === orgId);
  const admin = myOrgs.some((o) => o.id === orgId);
  const incomplete = events.data?.some((event) =>
    !eventOrgId(event, orgs.data ?? []) && (!event.orgKnown || event.org)
  );
  const adminEvents = useLoad(
    async () => ({ orgId, events: await api.orgEvents(orgId) }),
    [orgId],
    ready && admin && Boolean(incomplete)
  );
  const [manage, setManage] = useState(false);
  useEffect(() => setManage(false), [orgId]);

  if (orgs.error) return <Page active="orgs"><div className="center-note"><ErrorNote message={orgs.error} onRetry={orgs.reload} /></div></Page>;
  if (!orgs.data || !ready) return <Page active="orgs"><Spinner /></Page>;
  if (!org) {
    return (
      <Page active="orgs">
        <div className="center-note">
          <EmptyNote title="Org not found">
            <p>It may have been deleted. <Link href="/orgs">See all orgs.</Link></p>
          </EmptyNote>
        </div>
      </Page>
    );
  }

  const managedEvents = admin && incomplete && adminEvents.data?.orgId === orgId ? adminEvents.data.events : null;
  const now = Date.now();
  const upcoming = managedEvents
    ? managedEvents.filter((event) => event.date.getTime() > now)
    : events.data?.filter((event) => eventOrgId(event, orgs.data) === orgId);
  const complete = upcoming && (!incomplete || managedEvents);
  return (
    <Page active="orgs">
      <p className="crumbs"><Link href="/orgs">← All organizations</Link></p>
      <div className="org-head" style={{ "--band": orgColor(org.id) }}>
        <span className="org-mark big" aria-hidden="true">{orgInitials(org.name)}</span>
        <div>
          <h1>{org.name}</h1>
          <p className="org-head-meta">
            <span className={`stamp-sm ${org.uva ? "uva" : ""}`}>{uvaLabel(org.uva)}</span>
            {org.created && <span>On the board since {org.created.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</span>}
            {complete && <span>{upcoming.length} upcoming</span>}
          </p>
        </div>
        {admin && (
          <div className="org-head-acts">
            <Link className="btn pri" href={`/post?org=${org.id}`}>+ Post for this org</Link>
            <button className="btn" aria-expanded={manage} onClick={() => setManage((v) => !v)}>{manage ? "Done managing" : "Manage org"}</button>
          </div>
        )}
      </div>

      {admin && manage && (
        <section className="psec">
          <div className="psec-head"><div><h2>Manage</h2><p>Only admins of {org.name} see this.</p></div></div>
          <div className="settings">
            <EditDetails
              key={`${org.name}|${org.uva}`}
              org={org}
              onSaved={() => {
                orgs.reload();
                refreshUser();
              }}
            />
            <LinkedEvents
              org={org}
              onUnlinked={() => {
                events.reload();
                if (incomplete) adminEvents.reload();
              }}
            />
            <DeleteOrg
              org={org}
              onDeleted={async () => {
                await refreshUser();
                router.push("/orgs");
              }}
            />
          </div>
        </section>
      )}

      <section className="psec">
        <div className="psec-head"><div><h2>Upcoming events</h2></div></div>
        {events.error ? (
          <ErrorNote message={events.error} onRetry={events.reload} />
        ) : admin && incomplete && adminEvents.loading ? (
          <Spinner />
        ) : (
          <FlyerWall
            events={upcoming}
            onDeleted={(id) => {
              events.setData((list) => list?.filter((event) => event.id !== id));
              if (managedEvents) {
                adminEvents.setData((state) => ({ ...state, events: state.events.filter((event) => event.id !== id) }));
              }
            }}
            empty={
              complete ? (
                <EmptyNote title="Nothing coming up">
                  <p>{org.name} has no upcoming events on the board.</p>
                </EmptyNote>
              ) : (
                <ErrorNote
                  message={(admin && adminEvents.error) || "The event feed is missing organization information."}
                  onRetry={admin && incomplete ? adminEvents.reload : events.reload}
                />
              )
            }
          />
        )}
      </section>
    </Page>
  );
}
