// Helpers for the home board: seeded randomness, date formatting,
// filtering, and the horizontal masonry layout.

// [column span, height / width] for each flyer template.
export const SHAPE = {
  swiss: [1, 1.38],
  retro: [1, 1.42],
  marker: [1, 1.3],
  tear: [1, 1.55],
  neon: [1, 1.36],
  ticket: [2, 0.4],
  sticky: [1, 1],
  polaroid: [1, 1.22],
  news: [2, 0.74],
  ransom: [1, 1.0],
  index: [2, 0.6],
  stripe: [1, 1.35],
};

// [column span, height / width] for one event: uploaded posters use their measured ratio.
export function shapeOf(event) {
  if (event.tpl === "poster") return [1, event.ar || 1.3];
  return SHAPE[event.tpl] ?? [1, 1.3];
}

// Small seeded PRNG (mulberry32) so every flyer keeps the same tilt, pin and size on every render.
export function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = (r, list) => list[Math.floor(r() * list.length)];

// Turn an event id (number or uuid string) into a numeric seed.
export function seedOf(id) {
  if (typeof id === "number") return id;
  let h = 0;
  for (const ch of String(id)) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
  return h;
}

// ---------- dates ----------
export const toDate = (s) => new Date(s);
export const dow = (d) => d.toLocaleDateString("en-US", { weekday: "short" });
export const md = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const tm = (d) =>
  d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(":00", "");
export const fullDate = (d) =>
  d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }) +
  ", " +
  tm(d);

// ---------- filtering ----------
// f.tags is a Set of tag ids, f.org an org id, interests a list of tag ids.
export function filterEvents(events, f, interests) {
  const q = f.q.trim().toLowerCase();
  const list = events.filter((e) => {
    if (f.savedOnly && !f.saved.has(e.id)) return false;
    if (q && ![e.name, e.org, e.loc, e.d, e.by, ...e.tags].join(" ").toLowerCase().includes(q)) return false;
    if (f.mode === "tailored" && !e.tagIds.some((t) => interests.includes(t))) return false;
    if (f.tags.size && !e.tagIds.some((t) => f.tags.has(t))) return false;
    if (f.org && e.orgId !== f.org) return false;
    if (f.from && e.s.slice(0, 10) < f.from) return false;
    if (f.to && e.s.slice(0, 10) > f.to) return false;
    return true;
  });
  return list.sort(
    f.sort === "az" ? (a, b) => a.name.localeCompare(b.name) : (a, b) => a.s.localeCompare(b.s)
  );
}

// ---------- layout ----------
// Packs flyers left to right on a board of fixed height (a "skyline" packer turned sideways).
//
// The board is cut into thin horizontal rows. For each row, `front` holds the x where the next
// flyer could start. Each flyer goes to the leftmost run of rows it fits in, so the board reads
// soonest-first from left to right. A small random gap (sometimes negative) gives the slight overlap.
export function packBoard(events, { boardHeight, viewportWidth, byDate }) {
  const narrow = viewportWidth < 600;
  const DAY_STRIP = 26; // room for the day labels along the bottom
  const ROW_HEIGHT = 6;
  const EDGE_PAD = narrow ? 14 : Math.max(14, viewportWidth * 0.03);
  const MONTH_GUTTER = narrow ? 28 : 34; // room for the month name before a month's first flyer
  const MONTH_GAP = narrow ? 26 : 48; // space between the end of one month and the next

  const usableHeight = Math.max(220, boardHeight) - DAY_STRIP;
  const rowCount = Math.floor(usableHeight / ROW_HEIGHT);
  const front = new Array(rowCount).fill(EDGE_PAD);
  const baseWidth = Math.max(108, Math.min(210, usableHeight / 3.3)); // width of a scale-1 flyer

  const positions = {};
  const months = [];
  const days = [];
  let currentMonth = "";
  let lastDayLabelX = -Infinity;

  for (const event of events) {
    const random = rng(seedOf(event.id) * 53 + 7);
    const [span, ratio] = shapeOf(event);

    // Start a new month: leave a gap, then line every row up behind the month label.
    const monthKey = event.s.slice(0, 7);
    if (byDate && monthKey !== currentMonth) {
      const start = currentMonth ? Math.max(...front) + MONTH_GAP : EDGE_PAD;
      const date = toDate(event.s);
      currentMonth = monthKey;
      months.push({
        key: monthKey,
        x: start,
        name: date.toLocaleDateString("en-US", { month: "long" }),
        short: date.toLocaleDateString("en-US", { month: "short" }),
      });
      front.fill(start + MONTH_GUTTER);
      lastDayLabelX = -Infinity;
    }

    // Size: a seeded random scale, smaller for two-column templates, never taller than the board.
    let scale = pick(random, [0.7, 0.8, 0.92, 1, 1.1, 1.25, 1.45, 1.6]);
    if (span === 2) scale = Math.min(scale, 1.15) * 0.8;
    let width = baseWidth * span * scale;
    let height = width * ratio;
    if (height > usableHeight - 8) {
      height = usableHeight - 8;
      width = height / ratio;
    }

    // How many rows the flyer blocks. It may overlap the flyer below by up to 34px.
    const overlapY = Math.round(random() * 34);
    const gapX = 12 - Math.round(random() * 42);
    const rowsNeeded = Math.max(1, Math.min(rowCount, Math.ceil((height - overlapY + 8) / ROW_HEIGHT)));

    // Find the run of rows whose rightmost edge is furthest left.
    let bestX = Infinity;
    let bestRow = 0;
    for (let top = 0; top + rowsNeeded <= rowCount; top++) {
      let edge = 0;
      for (let row = top; row < top + rowsNeeded; row++) edge = Math.max(edge, front[row]);
      if (edge < bestX - 0.5) {
        bestX = edge;
        bestRow = top;
      }
    }

    const x = bestX;
    const y = Math.min(bestRow * ROW_HEIGHT, usableHeight - height);
    for (let row = bestRow; row < bestRow + rowsNeeded; row++) front[row] = x + width + gapX;
    positions[event.id] = { x, y, w: width };

    // Day label under the flyer, unless the previous label is too close.
    if (byDate && x > lastDayLabelX + 78) {
      const date = toDate(event.s);
      lastDayLabelX = x;
      days.push({ key: event.id, x: x + 4, dow: dow(date).toUpperCase(), day: date.getDate() });
    }
  }

  const boardWidth = events.length ? Math.max(...front) + EDGE_PAD + 40 : 0;
  return { positions, months, days, width: boardWidth };
}
