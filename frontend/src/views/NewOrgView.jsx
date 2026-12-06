"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Card, Count, Field, FormError, LoginPrompt, Page, PageTitle, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { UvaChoice } from "@/views/OrgView";

// Register a new organization. The person who registers it becomes its first admin.
export default function NewOrgView() {
  const { ready, signedIn, refreshUser, toast } = useApp();
  const router = useRouter();
  const [name, setName] = useState("");
  const [uva, setUva] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!ready) return <Page active="orgs"><Spinner /></Page>;
  if (!signedIn) return <Page active="orgs"><LoginPrompt what="register an organization" next="/orgs/new" /></Page>;

  const submit = async (ev) => {
    ev.preventDefault();
    setError("");
    const e = {};
    if (!name.trim()) e.name = "What's the org called?";
    else if (name.length > 200) e.name = "Keep it under 200 characters.";
    if (uva === null) e.uva = "Pick one.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const org = await api.createOrg({ name: name.trim(), uva });
      await refreshUser();
      toast(`${name.trim()} is on the board. You're its admin.`);
      router.push(org?.id ? `/orgs/${org.id}` : "/me?tab=orgs");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Page active="orgs" width="narrow">
      <p className="crumbs"><Link href="/orgs">← All organizations</Link></p>
      <PageTitle sub="Get a page for your club or group and post flyers on its behalf.">Register an org</PageTitle>
      <Card tilt={-0.4} pin="#16a34a" className="pad">
        <form className="form" onSubmit={submit} noValidate>
          <Field label="Organization name" htmlFor="newOrgName" error={errors.name} count={<Count value={name} max={200} />} hint="Names are unique across the board.">
            <input id="newOrgName" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} placeholder="e.g. Hoos Climbing Club" />
          </Field>
          <Field label="Is it an official UVA organization?" error={errors.uva}>
            <UvaChoice value={uva} onChange={setUva} name="newUva" />
          </Field>
          <p className="muted">You&apos;ll be the org&apos;s admin: you can edit its details, post for it, and manage its events.</p>
          <FormError>{error}</FormError>
          <div className="row-btns end">
            <Link className="btn" href="/orgs">Cancel</Link>
            <button className="btn pri" disabled={busy}>{busy ? "Registering…" : "Register org"}</button>
          </div>
        </form>
      </Card>
    </Page>
  );
}
