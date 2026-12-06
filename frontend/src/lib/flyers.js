import { FLYER_TEMPLATES } from "@/data/flyerTemplates";
import { rng, pick, seedOf } from "@/lib/board";

// Templates that look fine with only a title and one or two colours.
const AUTO_TEMPLATES = ["swiss", "retro", "tear", "neon", "stripe", "sticky", "marker"];

// Colours and art picked from an event's first tag when it has no template data.
const TAG_STYLE = {
  Music: { c: ["#7c3aed", "#f5f3ff", "#c4b5fd", "#2e1065"], m: "disc" },
  Food: { c: ["#ea580c", "#fff7ed", "#fdba74", "#431407"], m: "pizza" },
  Sports: { c: ["#dc2626", "#fef2f2", "#fbbf24", "#450a0a"], m: "ball" },
  Outdoors: { c: ["#15803d", "#f0fdf4", "#86efac", "#052e16"], m: "tent" },
  Arts: { c: ["#db2777", "#fdf2f8", "#f9a8d4", "#500724"], m: "hanger" },
  Tech: { c: ["#1d4ed8", "#eff6ff", "#38bdf8", "#172554"], m: "bolt" },
  Games: { c: ["#0f766e", "#f0fdfa", "#5eead4", "#042f2e"], m: "checker" },
  Film: { c: ["#be185d", "#fdf2f8", "#7ef0ff", "#500724"], m: "film" },
  Dance: { c: ["#e11d48", "#fff1f2", "#fbbf24", "#4c0519"], m: "disc" },
  Wellness: { c: ["#0891b2", "#ecfeff", "#a5f3fc", "#083344"], m: "waves" },
};
const DEFAULT_STYLE = { c: ["#334155", "#f8fafc", "#facc15", "#0f172a"], m: "bolt" };

// A generated flyer for an event with no template data: template seeded by id, colours by tag.
function generatedFlyer(event) {
  const r = rng(seedOf(event.id) * 71 + 3);
  const style = TAG_STYLE[event.tags[0]] ?? DEFAULT_STYLE;
  const tpl = pick(r, AUTO_TEMPLATES);
  const c =
    tpl === "sticky" ? ["#fde047"]
    : tpl === "tear" || tpl === "marker" ? [style.c[0], style.c[2]]
    : style.c;
  // Shrink the title when the longest word would not fit the flyer width.
  const longest = Math.max(4, ...event.name.split(/\s+/).map((w) => w.length));
  const fs = Math.min(1, 8 / longest);
  return { tpl, t: event.name, c, m: style.m, ...(fs < 1 && { fs: +fs.toFixed(2) }) };
}

// Attach flyer data to an event:
//   - an uploaded poster image (event.poster) is shown as is, at its measured aspect ratio (event.ar);
//   - otherwise template data (event.flyer from the API, or FLYER_TEMPLATES by id) is used;
//   - otherwise a flyer is generated from the name and first tag.
export function withFlyer(event) {
  if (event.poster) return { ...event, tpl: "poster", c: [] };
  return { ...generatedFlyer(event), ...(event.flyer ?? FLYER_TEMPLATES[event.id]), ...event };
}
