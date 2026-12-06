"use client";

import { useEffect, useRef, useState } from "react";
import Motif from "@/components/Motif";
import { Count, Field } from "@/components/ui";
import { DESIGNS, drawPoster, exportPoster, loadPosterFonts, motifColor, posterDate, svgImage } from "@/lib/posterCanvas";

const MOTIFS = ["none", "ball", "bolt", "stack", "waves", "disc", "film", "mic", "checker", "pizza", "fish", "hanger", "flake", "tent", "paws", "stars", "mountains"];
const POSTER_MAX_BYTES = 1_000_000;

// Design a poster from a few choices. Calls onChange(File) with the exported image after each change.
// `exportRef.current()` redraws right away and resolves to the File (used on submit).
// `name` and `date` come from the event form; `kicker` is the default small line (e.g. the org name).
export function PosterMaker({ name, date, kicker: defaultKicker = "", onChange, exportRef }) {
  const [design, setDesign] = useState("bold");
  const [palette, setPalette] = useState(0);
  const [title, setTitle] = useState("");
  const [titleTouched, setTitleTouched] = useState(false);
  const [kicker, setKicker] = useState(defaultKicker);
  const [kickerTouched, setKickerTouched] = useState(false);
  const [location, setLocation] = useState("");
  const [motif, setMotif] = useState("bolt");
  const [fontsReady, setFontsReady] = useState(false);
  const motifHost = useRef(null);
  const canvasRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const spec = DESIGNS.find((d) => d.id === design);
  const colors = spec.palettes[Math.min(palette, spec.palettes.length - 1)];
  const shownTitle = titleTouched ? title : name;
  const shownKicker = kickerTouched ? kicker : defaultKicker;

  useEffect(() => {
    loadPosterFonts().then(() => setFontsReady(true));
  }, []);

  // Draw the poster with the current inputs and export it as a File.
  const render = async () => {
    await loadPosterFonts();
    const svgEl = spec.motif && motif !== "none" ? motifHost.current?.querySelector("svg") : null;
    let img = null;
    if (svgEl) {
      const clone = svgEl.cloneNode(true);
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      clone.setAttribute("width", "400");
      clone.setAttribute("height", "400");
      img = await svgImage(new XMLSerializer().serializeToString(clone));
    }
    if (!canvasRef.current) return null;
    drawPoster(canvasRef.current, design, {
      title: shownTitle || "",
      kicker: shownKicker,
      location: location.trim(),
      date: posterDate(date),
      motifImg: img,
      colors,
    });
    const file = await exportPoster(canvasRef.current);
    return file && file.size <= POSTER_MAX_BYTES ? file : null;
  };
  const renderRef = useRef(render);
  renderRef.current = render;

  // The form calls this on submit so the uploaded poster always matches the latest inputs,
  // even if the debounced preview below hasn't caught up yet.
  useEffect(() => {
    if (!exportRef) return;
    exportRef.current = async () => {
      const file = await renderRef.current();
      onChangeRef.current(file);
      return file;
    };
    return () => {
      exportRef.current = null;
    };
  }, [exportRef]);

  // Redraw the preview (debounced) whenever an input changes.
  useEffect(() => {
    if (!fontsReady) return;
    let live = true;
    const t = setTimeout(async () => {
      const file = await renderRef.current();
      if (live) onChangeRef.current(file);
    }, 160);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [fontsReady, design, palette, shownTitle, shownKicker, location, motif, date, spec, colors]);

  return (
    <div className="maker">
      <div className="maker-ctl">
        <Field label="Style">
          <div className="designs" role="radiogroup" aria-label="Poster style">
            {DESIGNS.map((d) => (
              <button
                type="button"
                key={d.id}
                role="radio"
                aria-checked={design === d.id}
                className={`design d-${d.id}`}
                style={{ "--a": d.palettes[0][0], "--b": d.palettes[0][1] }}
                onClick={() => {
                  setDesign(d.id);
                  setPalette(0);
                }}
              >
                <span className="design-sw" aria-hidden="true" />
                {d.label}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Colours">
          <div className="palettes" role="radiogroup" aria-label="Colours">
            {spec.palettes.map((p, i) => (
              <button
                type="button"
                key={i}
                role="radio"
                aria-checked={palette === i}
                aria-label={`Colour set ${i + 1}`}
                className="palette"
                onClick={() => setPalette(i)}
              >
                {p.slice(0, 3).map((c) => <span key={c} style={{ background: c }} />)}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Headline" htmlFor="pmTitle" hint='Defaults to the event name. Type "|" to force a line break.' count={<Count value={shownTitle || ""} max={60} />}>
          <input
            id="pmTitle"
            value={shownTitle || ""}
            maxLength={60}
            onChange={(ev) => {
              setTitleTouched(true);
              setTitle(ev.target.value);
            }}
          />
        </Field>
        <div className="two">
          <Field label="Small line on top" htmlFor="pmKicker">
            <input
              id="pmKicker"
              value={shownKicker}
              maxLength={40}
              placeholder="e.g. Free food"
              onChange={(ev) => {
                setKickerTouched(true);
                setKicker(ev.target.value);
              }}
            />
          </Field>
          <Field label="Where (printed on poster)" htmlFor="pmLoc">
            <input id="pmLoc" value={location} maxLength={50} placeholder="e.g. Newcomb Ballroom" onChange={(ev) => setLocation(ev.target.value)} />
          </Field>
        </div>
        {spec.motif && (
          <Field label="Picture">
            <div className="motifs" role="radiogroup" aria-label="Picture">
              {MOTIFS.map((m) => (
                <button type="button" key={m} role="radio" aria-checked={motif === m} aria-label={m} title={m} className="motif-btn" onClick={() => setMotif(m)}>
                  {m === "none" ? <span className="none">None</span> : <Motif name={m} color="#1d1b18" />}
                </button>
              ))}
            </div>
          </Field>
        )}
      </div>
      {/* Hidden copy of the motif in the poster's colour, serialised onto the canvas. */}
      <div ref={motifHost} className="sr-only" aria-hidden="true">
        {spec.motif && motif !== "none" && <Motif name={motif} color={motifColor(design, colors)} />}
      </div>
      {/* Drawn off screen; the form previews the exported file. */}
      <canvas ref={canvasRef} hidden />
    </div>
  );
}

// Pick a JPEG or PNG from disk (or drop one). Calls onChange(File | null).
export function PosterUpload({ file, onChange }) {
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  const take = (f) => {
    setError("");
    if (!f) return;
    if (!["image/jpeg", "image/png"].includes(f.type)) {
      setError("Use a JPEG or PNG image.");
      return onChange(null);
    }
    if (f.size > POSTER_MAX_BYTES) {
      setError(`That image is ${(f.size / 1_000_000).toFixed(1)} MB. The limit is 1 MB.`);
      return onChange(null);
    }
    onChange(f);
  };

  return (
    <div
      className={`drop ${drag ? "over" : ""}`}
      onDragOver={(ev) => {
        ev.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(ev) => {
        ev.preventDefault();
        setDrag(false);
        take(ev.dataTransfer.files?.[0]);
      }}
    >
      <input ref={inputRef} type="file" accept="image/png,image/jpeg" className="sr-only" id="posterFile" onChange={(ev) => take(ev.target.files?.[0])} />
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="9" cy="9" r="2" />
        <path d="m21 15-5-5L5 21" />
      </svg>
      {file ? (
        <p><b>{file.name}</b> · {(file.size / 1000).toFixed(0)} KB</p>
      ) : (
        <p>Drop your poster here, or</p>
      )}
      <label htmlFor="posterFile" className="btn sm">{file ? "Choose another" : "Choose a file"}</label>
      <small>JPEG or PNG, up to 1 MB. Portrait works best.</small>
      {error && <p className="field-err" role="alert">{error}</p>}
    </div>
  );
}
