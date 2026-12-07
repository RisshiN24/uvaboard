"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
      let found = await api.event(eventId);
      if (!found) found = (await api.myEvents()).find((e) => e.id === eventId.toLowerCase());
      if (!found) throw new Error("We couldn't find that flyer, or it isn't yours to edit.");
      return found;
    },
    [eventId, editing],
    ready && signedIn && editing
  );
  const ev = existing.data;
  const managedOrgKey = myOrgs.map((org) => org.id).sort().join(",");
  const existingOrgs = useLoad(
    async () => {
      const memberships = await Promise.all(managedOrgKey.split(",").map(async (id) => {
        const events = await api.orgEvents(id);
        return events.some((event) => event.id === ev.id) ? id : null;
      }));
      return memberships.filter(Boolean);
    },
    [ev?.id, managedOrgKey],
    ready && signedIn && Boolean(ev && managedOrgKey)
  );

  const [name, setName] = useState("");
  const [date, setDate] = useState(() => soon());
  const [tagIds, setTagIds] = useState([]);
  const [orgSelection, setOrgSelection] = useState(null);
  const [posted, setPosted] = useState(null);
  const [posterMode, setPosterMode] = useState(editing ? "keep" : "design");
  const [designFile, setDesignFile] = useState(null);
  const [uploadFile, setUploadFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const exportPoster = useRef(null);
  const savedDetails = useRef(null);
  const savedOrgIds = useRef(null);

  // Fill the form once the event loads.
  useEffect(() => {
    if (!ev) return;
    setName(ev.name);
    setDate(localIso(ev.date));
    setTagIds(ev.tagIds);
  }, [ev]);

  const posterFile = posterMode === "design" ? designFile : posterMode === "upload" ? uploadFile : null;
  const previewUrl = useObjectUrl(posterFile);
  const managedOrgIds = new Set(myOrgs.map((org) => org.id));
  const orgIds = (orgSelection ?? (editing ? existingOrgs.data ?? [] : [initialOrgId]))
    .filter((id) => managedOrgIds.has(id));
  const orgNames = myOrgs.filter((org) => orgIds.includes(org.id)).map((org) => org.name).join(" · ");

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
  if (editing && managedOrgKey && existingOrgs.error) {
    return (
      <Page>
        <div className="center-note"><ErrorNote message={existingOrgs.error} onRetry={existingOrgs.reload} /></div>
      </Page>
    );
  }
  if (editing && managedOrgKey && existingOrgs.loading) return <Page><Spinner label="Loading organization links…" /></Page>;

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

  const saveOrgLinks = async (eventId, initialIds) => {
    const linked = savedOrgIds.current ?? new Set(initialIds);
    savedOrgIds.current = linked;
    const selected = new Set(orgIds);
    for (const id of selected) {
      if (linked.has(id)) continue;
      await api.linkOrgEvents(id, [eventId]);
      linked.add(id);
    }
    for (const id of linked) {
      if (selected.has(id) || !managedOrgIds.has(id)) continue;
      await api.unlinkOrgEvents(id, [eventId]);
      linked.delete(id);
    }
  };

  const finishPosting = async (publication) => {
    let { id } = publication;
    if (!id) {
      const matches = (await api.myEvents()).filter((event) =>
        !publication.previousIds.has(event.id) &&
        event.name === publication.name && event.date.getTime() === publication.timestamp
      );
      if (matches.length !== 1) {
        throw new Error("We couldn't identify the new flyer. Open it from Your flyers to finish linking organizations.");
      }
      id = matches[0].id;
      setPosted({ ...publication, id });
    }
    await saveOrgLinks(id, [publication.orgId]);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setFormError("");
    setBusy(true);
    try {
      if (posted) {
        await finishPosting(posted);
        toast("Your flyer is up on the board!");
        router.push("/");
        return;
      }

      // A designed poster is redrawn now so it matches what's in the form.
      const poster = posterMode === "design" && exportPoster.current ? await exportPoster.current() : posterFile;
      if (!validate(poster)) return setBusy(false);
      if (editing) {
        const before = savedDetails.current ?? { name: ev.name, date: localIso(ev.date), tagIds: ev.tagIds };
        const details = { name: name.trim(), date, tagIds, posterMode, posterFile };
        const changes = {
          name: details.name !== before.name ? details.name : undefined,
          date: details.date !== before.date ? details.date : undefined,
          poster: poster && (posterFile !== before.posterFile || posterMode !== before.posterMode) ? poster : undefined,
          addTagIds: tagIds.filter((id) => !before.tagIds.includes(id)),
          removeTagIds: before.tagIds.filter((id) => !tagIds.includes(id)),
        };
        if (changes.name || changes.date || changes.poster || changes.addTagIds.length || changes.removeTagIds.length) {
          await api.updateEvent(ev.id, changes);
          savedDetails.current = details;
        }
        await saveOrgLinks(ev.id, existingOrgs.data ?? []);
        toast("Flyer updated");
        router.push("/me?tab=flyers");
      } else {
        const [orgId] = orgIds;
        const eventName = name.trim();
        // The create response may omit the ID. Capture existing IDs before posting a multi-org flyer.
        const previousIds = orgIds.length > 1 ? new Set((await api.myEvents()).map((event) => event.id)) : null;
        const created = await api.createEvent({ name: eventName, date, tagIds, orgId, poster });
        if (previousIds) {
          const publication = {
            id: created?.event_id ?? created?.id,
            orgId,
            previousIds,
            name: eventName,
            timestamp: new Date(date).getTime(),
          };
          setPosted(publication);
          await finishPosting(publication);
        }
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
  const orgPicker = myOrgs.length > 0 && (
    <Field label="Hosting organizations" hint="Choose the organizations you manage that should host this event.">
      <TagPicker tags={myOrgs} value={orgIds} onChange={setOrgSelection} label="Hosting organizations" disabled={busy} />
    </Field>
  );

  if (posted) {
    return (
      <Page active="post" width="narrow">
        <PageTitle>Finish linking organizations</PageTitle>
        <Card>
          <form className="form" onSubmit={submit}>
            {orgPicker}
            <FormError>{formError}</FormError>
            <div className="row-btns">
              <button className="btn pri" disabled={busy}>{busy ? "Saving links…" : "Save organization links"}</button>
              <Link href="/me?tab=flyers" className="btn">Your flyers</Link>
            </div>
          </form>
        </Card>
      </Page>
    );
  }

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
              {orgPicker}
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
              <PosterMaker name={name} date={date} kicker={orgNames} onChange={setDesignFile} exportRef={exportPoster} />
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
