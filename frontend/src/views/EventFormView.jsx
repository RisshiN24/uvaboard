"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import FlyerPaper from "@/components/FlyerPaper";
import { PosterMaker, PosterUpload } from "@/components/PosterMaker";
import { Card, Count, ErrorNote, Field, FormError, LoginPrompt, Page, PageTitle, Spinner, TagPicker, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { localIso } from "@/lib/api/normalize";
import { useFlyers } from "@/lib/posters";

// Default for the date field: tomorrow at 6 PM.
function soon() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(18, 0, 0, 0);
  return localIso(d);
}

// Object URL for a File, revoked when it changes.
function useObjectUrl(file) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!file) return setUrl(null);
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url;
}

function Preview({ url, current }) {
  const { events } = useFlyers(current ? [current] : null);
  const flyer = events[0];
  return (
    <div className="preview">
      <div className="preview-cork">
        <div className="preview-fly">
          <i className="pin" style={{ "--px": "0px", "--pc": "#e3342f" }} />
          {url ? (
            <img src={url} alt="Poster preview" />
          ) : flyer ? (
            <div className="preview-paper"><FlyerPaper event={flyer} /></div>
          ) : (
            <div className="preview-blank">Your poster shows up here</div>
          )}
        </div>
      </div>
      <p className="field-hint">This is how it will look pinned on the board.</p>
    </div>
  );
}

// Post a new flyer (eventId undefined) or edit one of yours.
export default function EventFormView({ eventId, initialOrgId = "" }) {
  const editing = !!eventId;
  const { ready, signedIn, myOrgs, tags, toast } = useApp();
  const router = useRouter();

  const existing = useLoad(
    async () => {
      if (!editing) return null;
      const mine = await api.myEvents();
      let found = mine.find((e) => e.id === eventId);
      if (!found) found = (await api.events()).find((e) => e.id === eventId);
      if (!found) throw new Error("We couldn't find that flyer, or it isn't yours to edit.");
      return found;
    },
    [eventId, editing],
    ready && signedIn && editing
  );
  const ev = existing.data;

  const [name, setName] = useState("");
  const [date, setDate] = useState(() => soon());
  const [tagIds, setTagIds] = useState([]);
  const [orgId, setOrgId] = useState(initialOrgId);
  const [posterMode, setPosterMode] = useState(editing ? "keep" : "design");
  const [designFile, setDesignFile] = useState(null);
  const [uploadFile, setUploadFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const exportPoster = useRef(null);

  // Fill the form once the event loads.
  useEffect(() => {
    if (!ev) return;
    setName(ev.name);
    setDate(localIso(ev.date));
    setTagIds(ev.tagIds);
  }, [ev]);

  const posterFile = posterMode === "design" ? designFile : posterMode === "upload" ? uploadFile : null;
  const previewUrl = useObjectUrl(posterFile);
  const orgName = useMemo(() => myOrgs.find((o) => o.id === orgId)?.name ?? "", [myOrgs, orgId]);

  // Drop a preselected org the user doesn't manage.
  useEffect(() => {
    if (ready && orgId && !myOrgs.some((o) => o.id === orgId)) setOrgId("");
  }, [ready, orgId, myOrgs]);

  if (!ready) return <Page active={editing ? null : "post"}><Spinner /></Page>;
  if (!signedIn) {
    return (
      <Page active={editing ? null : "post"}>
        <LoginPrompt what={editing ? "edit flyers" : "post a flyer"} next={editing ? `/events/${eventId}/edit` : "/post"} />
      </Page>
    );
  }
  if (editing && existing.loading && !ev) return <Page><Spinner /></Page>;
  if (editing && existing.error) {
    return (
      <Page>
        <div className="center-note"><ErrorNote message={existing.error} onRetry={existing.reload} /></div>
      </Page>
    );
  }

  const validate = (poster) => {
    const e = {};
    if (!name.trim()) e.name = "Give your event a name.";
    else if (name.length > 200) e.name = "Keep it under 200 characters.";
    const d = new Date(date);
    if (!date || Number.isNaN(d.getTime())) e.date = "Pick a date and time.";
    else if (d < new Date() && (!editing || date !== localIso(ev.date))) e.date = "Pick a time in the future.";
    if (posterMode !== "keep" && !poster) {
      e.poster = posterMode === "upload" ? "Choose a JPEG or PNG poster." : "The poster couldn't be drawn. Try uploading an image instead.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");
    setBusy(true);
    // A designed poster is redrawn now so it matches what's in the form.
    let poster = posterFile;
    if (posterMode === "design" && exportPoster.current) poster = await exportPoster.current();
    if (!validate(poster)) return setBusy(false);
    try {
      if (editing) {
        const before = new Set(ev.tagIds);
        const after = new Set(tagIds);
        await api.updateEvent(eventId, {
          name: name.trim() !== ev.name ? name.trim() : undefined,
          date: date !== localIso(ev.date) ? date : undefined,
          poster: poster ?? undefined,
          addTagIds: tagIds.filter((id) => !before.has(id)),
          removeTagIds: ev.tagIds.filter((id) => !after.has(id)),
        });
        toast("Flyer updated");
        router.push("/me?tab=flyers");
      } else {
        await api.createEvent({ name: name.trim(), date, tagIds, orgId: orgId || null, poster });
        toast("Your flyer is up on the board!");
        router.push("/");
      }
    } catch (err) {
      setFormError(err.message);
      setBusy(false);
    }
  };

  const posterTabs = editing
    ? [["keep", "Keep current"], ["design", "Design new"], ["upload", "Upload new"]]
    : [["design", "Design one"], ["upload", "Upload an image"]];

  return (
    <Page active={editing ? null : "post"}>
      <PageTitle sub={editing ? "Change the details or swap the poster." : "Fill in the details, make a poster, and pin it up."}>
        {editing ? "Edit flyer" : "Post a flyer"}
      </PageTitle>
      <form className="post-grid" onSubmit={submit} noValidate>
        <div className="post-main">
          <Card tilt={-0.4} pin="#2563eb">
            <h2 className="card-h">The event</h2>
            <div className="form">
              <Field label="Event name" htmlFor="evName" error={errors.name} count={<Count value={name} max={200} />}>
                <input id="evName" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} placeholder="e.g. Midnight Pancake Breakfast" required />
              </Field>
              <Field label="Date and time" htmlFor="evDate" error={errors.date}>
                <input id="evDate" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} required />
              </Field>
              {editing ? (
                ev.org && (
                  <Field label="Hosted by" hint="The hosting org can't be changed after posting.">
                    <p className="static">{ev.org}</p>
                  </Field>
                )
              ) : (
                <Field
                  label="Post as"
                  htmlFor="evOrg"
                  hint={myOrgs.length ? "Org admins can post on behalf of their org." : <>Run an org? <Link href="/orgs/new">Register it</Link> to post on its behalf.</>}
                >
                  <select id="evOrg" value={orgId} onChange={(e) => setOrgId(e.target.value)}>
                    <option value="">Just me</option>
                    {myOrgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                </Field>
              )}
              <Field label="Tags" hint={tags?.length ? "Tags help people find your event and power the Tailored board." : undefined}>
                <TagPicker value={tagIds} onChange={setTagIds} />
              </Field>
            </div>
          </Card>

          <Card tilt={0.3} pin="#16a34a">
            <h2 className="card-h">The poster</h2>
            <div className="seg tabs" role="tablist" aria-label="Poster">
              {posterTabs.map(([id, label]) => (
                <button type="button" key={id} role="tab" aria-selected={posterMode === id} aria-pressed={posterMode === id} onClick={() => setPosterMode(id)}>
                  {label}
                </button>
              ))}
            </div>
            {posterMode === "keep" && <p className="field-hint">The current poster stays as it is.</p>}
            {/* Kept mounted so switching tabs doesn't lose the design. */}
            <div hidden={posterMode !== "design"}>
              <PosterMaker name={name} date={date} kicker={orgName || ev?.org || ""} onChange={setDesignFile} exportRef={exportPoster} />
            </div>
            {posterMode === "upload" && <PosterUpload file={uploadFile} onChange={setUploadFile} />}
            {errors.poster && <p className="field-err" role="alert">{errors.poster}</p>}
          </Card>
        </div>

        <aside className="post-side">
          <Preview url={previewUrl} current={posterMode === "keep" ? ev : null} />
          <FormError>{formError}</FormError>
          <button className="btn pri wide big" disabled={busy}>
            {busy ? (editing ? "Saving…" : "Pinning…") : editing ? "Save changes" : "Pin it to the board"}
          </button>
          <Link href={editing ? "/me?tab=flyers" : "/"} className="btn wide">Cancel</Link>
        </aside>
      </form>
    </Page>
  );
}
