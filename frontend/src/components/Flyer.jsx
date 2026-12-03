import FlyerPaper from "@/components/FlyerPaper";
import Fastener from "@/components/Fastener";
import { rng, seedOf, md, toDate } from "@/lib/board";

// One pinned flyer on the board. Position comes from the board layout; tilt and jitter are seeded.
export default function Flyer({ event, index, pos, saved, onOpen }) {
  const r = rng(seedOf(event.id) * 97);
  const style = {
    "--r": `${(r() * 7 - 3.5).toFixed(2)}deg`,
    "--x": `${Math.round(r() * 12 - 6)}px`,
    "--y": `${Math.round(r() * 14 - 4)}px`,
    "--d": `${Math.min(index * 30, 600)}ms`,
  };
  if (pos) {
    style.left = pos.x;
    style.top = pos.y;
    style.width = pos.w;
  } else {
    style.visibility = "hidden"; // not measured yet
  }

  const open = () => onOpen(event.id);
  return (
    <div
      className="flyer in"
      role="button"
      tabIndex={0}
      aria-label={`${event.name}, ${md(toDate(event.s))}`}
      style={style}
      onClick={open}
      onKeyDown={(ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          open();
        }
      }}
    >
      <FlyerPaper event={event} />
      <Fastener event={event} />
      {saved && <span className="saved-flag">Saved</span>}
    </div>
  );
}
