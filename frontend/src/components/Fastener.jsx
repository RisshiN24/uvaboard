import { rng, pick, seedOf } from "@/lib/board";

const PIN_COLORS = ["#e3342f", "#2563eb", "#16a34a", "#f59e0b", "#db2777", "#7c3aed", "#111827", "#f8fafc"];
const TAPE_COLORS = ["#f6f0dccc", "#f9a8d4bb", "#a7f3d0bb", "#fde68acc"];

// Pushpin, thumbtack, tape or binder clip holding a flyer up. Seeded by event id so it never changes.
export default function Fastener({ event }) {
  const r = rng(seedOf(event.id) * 13 + 5);
  const px = `${Math.round(r() * 30 - 15)}px`;
  const tpl = event.tpl;
  const kind =
    tpl === "sticky" ? "tape"
    : tpl === "news" || tpl === "index" ? pick(r, ["corners", "pin"])
    : tpl === "ticket" ? pick(r, ["clip", "pin"])
    : tpl === "polaroid" ? pick(r, ["tape", "pin"])
    : pick(r, ["pin", "pin", "pin", "tack", "tape", "clip"]);

  if (kind === "pin") return <i className="pin" style={{ "--px": px, "--pc": pick(r, PIN_COLORS) }} />;
  if (kind === "tack") return <i className="pin tack" style={{ "--px": px }} />;
  if (kind === "clip") return <i className="clip" style={{ "--px": px }} />;

  const tc = pick(r, TAPE_COLORS);
  if (kind === "corners")
    return (
      <>
        <i className="tape c1" style={{ "--tc": tc }} />
        <i className="tape c2" style={{ "--tc": tc }} />
      </>
    );
  return <i className="tape" style={{ "--px": px, "--tr": `${(r() * 10 - 5).toFixed(1)}deg`, "--tc": tc }} />;
}
