import { Fragment } from "react";
import Motif from "@/components/Motif";
import { shapeOf, dow, md, tm, toDate, rng, pick, seedOf } from "@/lib/board";

// A flyer title can hold "|" to force line breaks.
function Lines({ text }) {
  return text.split("|").map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {part}
    </Fragment>
  ));
}

const when = (e) => {
  const d = toDate(e.s);
  return { d, day: `${dow(d)} ${md(d)}`, time: tm(d) };
};
const firstSentence = (text) => (text || "").split(".")[0];
// Location after a separator, or nothing when the event has no location.
const at = (e, sep = " · ") => (e.loc ? `${sep}${e.loc}` : "");
const kicker = (e) => e.k || e.org || e.tags?.[0] || "";
// Short ticket number from any id (numbers or uuids).
const ticketNo = (id) => String(id).replace(/-/g, "").slice(0, 5).toUpperCase();

const RANSOM_FONTS = ["'Archivo Black'", "'Bebas Neue'", "'Abril Fatface'", "'Special Elite'", "Shrikhand", "'Permanent Marker'", "Georgia"];
const RANSOM_BG = ["#fff", "#fde047", "#111", "#ef4444", "#60a5fa", "#f9a8d4", "#fef3c7", "#86efac"];

// One component per flyer style. Each one only lays out the event's text and art.
const TEMPLATES = {
  swiss: (e) => {
    const w = when(e);
    return (
      <>
        <div className="mo-w"><Motif name={e.m} color={e.c[2]} /></div>
        <div className="k">{kicker(e)}</div>
        <h3><Lines text={e.t} /></h3>
        <div className="f">
          <b>{w.day} · {w.time}</b>
          <span>{e.loc}</span>
        </div>
      </>
    );
  },
  retro: (e) => {
    const w = when(e);
    return (
      <>
        <div className="k">{kicker(e)}</div>
        <h3><Lines text={e.t} /></h3>
        <div className="f"><b>{w.day}</b>{w.time}{at(e)}</div>
      </>
    );
  },
  marker: (e) => {
    const w = when(e);
    return (
      <>
        <h3><Lines text={e.t} /></h3>
        <span className="u" />
        <p>
          <b>{w.day}</b> @ {w.time}
          {e.loc && <><br />{e.loc}</>}
          {e.d && <><br />{firstSentence(e.d)}!</>}
        </p>
      </>
    );
  },
  tear: (e) => {
    const w = when(e);
    return (
      <>
        <div className="k">{kicker(e)}</div>
        <h3><Lines text={e.t} /></h3>
        {e.m && <div className="mo-w"><Motif name={e.m} color={e.c[0]} /></div>}
        <p>{w.day}, {w.time}{e.loc && <><br />{e.loc}</>}</p>
        <div className="tabs">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} className={i === 2 || i === 5 ? "gone" : ""}>{e.name} · {md(w.d)}</span>
          ))}
        </div>
      </>
    );
  },
  neon: (e) => {
    const w = when(e);
    return (
      <>
        <div className="k">{kicker(e)}</div>
        {e.m && <div className="mo-w"><Motif name={e.m} color={e.c[1]} /></div>}
        <h3><Lines text={e.t} /></h3>
        <div className="f">{w.day} · {w.time}<small>{e.loc}</small></div>
      </>
    );
  },
  ticket: (e) => {
    const w = when(e);
    return (
      <>
        <div className="main">
          <div className="k">{(e.k || "Admit one").toUpperCase()}</div>
          <h3><Lines text={e.t} /></h3>
          <div className="f">{[`${w.day} · ${w.time}`, e.loc, e.org].filter(Boolean).join(" · ")}</div>
        </div>
        <div className="stub">
          <span>Admit one</span>
          <span>No. {ticketNo(e.id)}</span>
          <i className="bar" />
        </div>
      </>
    );
  },
  sticky: (e) => {
    const w = when(e);
    return (
      <>
        <h3><Lines text={e.t} /></h3>
        <p>{w.day}<br />{w.time}{e.loc && <><br />{e.loc}</>}</p>
        <div className="mo-w"><Motif name={e.m} color="#0006" /></div>
      </>
    );
  },
  polaroid: (e) => {
    const w = when(e);
    return (
      <>
        <div className="ph"><Motif name={e.m} color={e.c[0]} fill /></div>
        <h3><Lines text={e.t} /></h3>
        <p>{w.day} · {w.time}</p>
      </>
    );
  },
  news: (e) => {
    const w = when(e);
    return (
      <>
        <div className="mast"><span>Vol. XII · {md(w.d)}</span><b>Campus Bulletin</b><span>Free</span></div>
        <h3><Lines text={e.t} /></h3>
        <div className="cols">
          <p>{e.d || `${e.name}. All are welcome.`}</p>
          <div>
            <div className="ht"><div className="mo-w"><Motif name={e.m} color={e.c[0]} /></div></div>
            <p style={{ marginTop: "2cqw" }}>
              <b>{w.day}, {w.time}.</b> {e.loc && `${e.loc}. `}{e.org && `Hosted by ${e.org}.`}
            </p>
          </div>
        </div>
      </>
    );
  },
  ransom: (e) => {
    const w = when(e);
    const r = rng(seedOf(e.id) * 31);
    return (
      <>
        <h3 aria-label={e.t}>
          {e.t.split(/\s+/).map((word, wi) => (
            <span className="w" key={wi}>
              {[...word].map((ch, ci) => {
                const bg = pick(r, RANSOM_BG);
                return (
                  <i
                    key={ci}
                    style={{
                      fontFamily: pick(r, RANSOM_FONTS),
                      background: bg,
                      color: bg === "#111" ? "#fff" : "#111",
                      fontSize: `${(10 + r() * 5) * (e.fs || 1)}cqw`,
                      transform: `rotate(${(r() * 16 - 8).toFixed(1)}deg)`,
                    }}
                  >
                    {ch}
                  </i>
                );
              })}
            </span>
          ))}
        </h3>
        <span className="lab">{w.day} {w.time}</span>
        {e.loc && <span className="lab">{e.loc}</span>}
      </>
    );
  },
  index: (e) => {
    const w = when(e);
    return (
      <>
        <h3>{e.t}</h3>
        <dl>
          <dt>WHAT</dt><dd>{e.d ? `${firstSentence(e.d)}.` : e.name}</dd>
          <dt>WHEN</dt><dd>{w.day}, {w.time}{e.e && ` to ${tm(toDate(e.e))}`}</dd>
          {e.loc && <><dt>WHERE</dt><dd>{e.loc}</dd></>}
          {(e.org || e.by) && <><dt>WHO</dt><dd>{e.org || e.by}</dd></>}
        </dl>
        <span className="stamp">All welcome</span>
      </>
    );
  },
  stripe: (e) => {
    const w = when(e);
    return (
      <div className="card">
        <div className="k">{kicker(e)}</div>
        <h3><Lines text={e.t} /></h3>
        <div className="f"><b>{w.day}</b>{w.time}{at(e)}</div>
      </div>
    );
  },
  // An uploaded poster image. Its aspect ratio is measured before layout (see lib/posters.js).
  poster: (e) => <img src={e.poster} alt={`Poster for ${e.name}`} draggable={false} />,
};

// The paper itself: background, colours and the template's content.
export default function FlyerPaper({ event }) {
  const style = { "--ar": shapeOf(event)[1] };
  (event.c ?? []).forEach((c, i) => (style[`--c${i + 1}`] = c));
  if (event.fs) style["--fs"] = event.fs;
  return (
    <div className={`paper t-${event.tpl}`} style={style}>
      {TEMPLATES[event.tpl](event)}
    </div>
  );
}
