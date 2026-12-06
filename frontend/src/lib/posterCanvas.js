// Draws a poster on a <canvas> so people without a design can still post a flyer.
// The result is exported as a PNG (or JPEG if the PNG is too big) and uploaded like any poster.
//
// Each design takes the same inputs: { title, kicker, location, date, motifImg, colors }.

export const POSTER_W = 800;
export const POSTER_H = 1100;
export const POSTER_MAX_BYTES = 1_000_000;

export const DESIGNS = [
  {
    id: "bold",
    label: "Bold",
    motif: true,
    palettes: [
      ["#1d4ed8", "#f8fafc", "#38bdf8"],
      ["#dc2626", "#fff7ed", "#fbbf24"],
      ["#facc15", "#1c1917", "#ffffff"],
      ["#0f766e", "#f0fdfa", "#5eead4"],
      ["#111827", "#f9fafb", "#f43f5e"],
    ],
  },
  {
    id: "sunburst",
    label: "Sunburst",
    motif: false,
    palettes: [
      ["#e8772e", "#f19a4a", "#c2410c", "#5b2a0c"],
      ["#be123c", "#e11d48", "#fbbf24", "#4c0519"],
      ["#0369a1", "#0ea5e9", "#fde047", "#082f49"],
      ["#166534", "#15803d", "#facc15", "#052e16"],
    ],
  },
  {
    id: "neon",
    label: "Neon",
    motif: true,
    palettes: [
      ["#ff4fa3", "#7ef0ff"],
      ["#5ef2ff", "#ffe066"],
      ["#a3ff4f", "#ff6ad5"],
      ["#ffe14d", "#ff6ad5"],
    ],
  },
  {
    id: "marker",
    label: "Notebook",
    motif: true,
    palettes: [
      ["#7c3aed", "#fde047"],
      ["#0f766e", "#fda4af"],
      ["#1d4ed8", "#a7f3d0"],
      ["#be123c", "#fde68a"],
    ],
  },
  {
    id: "hazard",
    label: "Stripes",
    motif: false,
    palettes: [
      ["#facc15", "#171717"],
      ["#d97706", "#7c2d12"],
      ["#2563eb", "#0f172a"],
      ["#16a34a", "#052e16"],
    ],
  },
];

// Colour the motif is drawn in, per design.
export const motifColor = (designId, c) =>
  designId === "bold" ? c[2] : designId === "neon" ? c[1] : designId === "marker" ? c[0] : "#000";

const FONTS = [
  "400 80px 'Archivo Black'",
  "700 40px Archivo",
  "800 40px Archivo",
  "500 40px Archivo",
  "400 80px 'Bebas Neue'",
  "400 80px Shrikhand",
  "400 80px 'Permanent Marker'",
  "700 40px Caveat",
];

export async function loadPosterFonts() {
  if (typeof document === "undefined" || !document.fonts) return;
  await Promise.all(FONTS.map((f) => document.fonts.load(f).catch(() => {})));
}

// "FRI DEC 12" and "7 PM" / "7:30 PM" from a datetime-local string.
export function posterDate(localValue) {
  const d = localValue ? new Date(localValue) : null;
  if (!d || Number.isNaN(d.getTime())) return { day: "DAY MON 00", time: "TIME" };
  const day = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).replace(",", "").toUpperCase();
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(":00", "");
  return { day, time };
}

// Split on "|" for forced breaks, then wrap words to maxW.
function wrap(ctx, text, maxW) {
  const lines = [];
  for (const part of text.split("|")) {
    const words = part.trim().split(/\s+/).filter(Boolean);
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (line && ctx.measureText(test).width > maxW) {
        lines.push(line);
        line = w;
      } else line = test;
    }
    if (line) lines.push(line);
  }
  return lines.length ? lines : [""];
}

// Largest font size (from `start` down to `min`) at which the text fits the box.
function fit(ctx, text, font, { maxW, maxH, start, min = 28, lh = 1 }) {
  for (let size = start; size >= min; size -= 4) {
    ctx.font = font(size);
    const lines = wrap(ctx, text, maxW);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (widest <= maxW && lines.length * size * lh <= maxH) return { lines, size };
  }
  ctx.font = font(min);
  return { lines: wrap(ctx, text, maxW), size: min };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function spaced(ctx, text, x, y, spacing) {
  if ("letterSpacing" in ctx) {
    ctx.letterSpacing = `${spacing}px`;
    ctx.fillText(text, x, y);
    ctx.letterSpacing = "0px";
  } else ctx.fillText(text, x, y);
}

const DRAW = {
  bold(ctx, { title, kicker, location, date, motifImg, colors: [bg, ink, accent] }) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, POSTER_W, POSTER_H);
    if (motifImg) ctx.drawImage(motifImg, 420, 40, 340, 340);
    ctx.fillStyle = ink;
    ctx.textBaseline = "top";
    ctx.font = "800 30px Archivo";
    spaced(ctx, (kicker || "").toUpperCase(), 64, 64, 3);

    const t = fit(ctx, title, (s) => `400 ${s}px 'Archivo Black'`, { maxW: POSTER_W - 128, maxH: 420, start: 150, lh: 0.95 });
    const top = 840 - t.lines.length * t.size * 0.95;
    ctx.textBaseline = "alphabetic";
    t.lines.forEach((l, i) => ctx.fillText(l, 60, top + (i + 1) * t.size * 0.95 - t.size * 0.12));

    ctx.fillRect(64, 880, POSTER_W - 128, 6);
    ctx.font = "800 46px Archivo";
    ctx.fillText(`${date.day} · ${date.time}`, 64, 950);
    if (location) {
      ctx.font = "500 36px Archivo";
      ctx.fillText(location, 64, 1004, POSTER_W - 128);
    }
  },

  sunburst(ctx, { title, kicker, location, date, colors: [bg, ray, sun, ink] }) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, POSTER_W, POSTER_H);
    const cx = POSTER_W / 2;
    const cy = 690;
    ctx.fillStyle = ray;
    const n = 28;
    for (let i = 0; i < n; i += 2) {
      const a1 = (i / n) * Math.PI * 2;
      const a2 = ((i + 1) / n) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a1) * 1600, cy + Math.sin(a1) * 1600);
      ctx.lineTo(cx + Math.cos(a2) * 1600, cy + Math.sin(a2) * 1600);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(cx, cy, 190, 0, Math.PI * 2);
    ctx.fill();

    if (kicker) {
      ctx.font = "800 30px Archivo";
      const w = ctx.measureText(kicker.toUpperCase()).width + 60;
      ctx.fillStyle = "#fff";
      roundRect(ctx, cx - w / 2, 64, w, 58, 29);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      spaced(ctx, kicker.toUpperCase(), cx, 95, 2);
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const t = fit(ctx, title, (s) => `400 ${s}px Shrikhand`, { maxW: POSTER_W - 120, maxH: 400, start: 140, lh: 1.02 });
    t.lines.forEach((l, i) => {
      const y = 170 + (i + 1) * t.size * 1.02 - t.size * 0.2;
      ctx.fillStyle = ink;
      ctx.fillText(l, cx + 7, y + 7);
      ctx.fillStyle = "#fff";
      ctx.fillText(l, cx, y);
    });

    ctx.fillStyle = "#fffdf7";
    roundRect(ctx, 70, 900, POSTER_W - 140, location ? 150 : 110, 18);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.font = "400 62px 'Bebas Neue'";
    ctx.fillText(`${date.day} · ${date.time}`, cx, 972);
    if (location) {
      ctx.font = "600 32px Archivo";
      ctx.fillText(location, cx, 1020, POSTER_W - 180);
    }
    ctx.textAlign = "left";
  },

  neon(ctx, { title, kicker, location, date, motifImg, colors: [glow, glow2] }) {
    const g = ctx.createLinearGradient(0, 0, 0, POSTER_H);
    g.addColorStop(0, "#130f2e");
    g.addColorStop(1, "#06050f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, POSTER_W, POSTER_H);

    ctx.save();
    ctx.strokeStyle = glow;
    ctx.lineWidth = 8;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 30;
    roundRect(ctx, 34, 34, POSTER_W - 68, POSTER_H - 68, 22);
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = glow2;
    ctx.font = "400 44px 'Bebas Neue'";
    ctx.textBaseline = "top";
    spaced(ctx, (kicker || "").toUpperCase(), POSTER_W / 2, 100, 6);

    if (motifImg) {
      ctx.save();
      ctx.shadowColor = glow2;
      ctx.shadowBlur = 24;
      ctx.drawImage(motifImg, POSTER_W / 2 - 130, 190, 260, 260);
      ctx.restore();
    }

    ctx.textBaseline = "alphabetic";
    const t = fit(ctx, title, (s) => `400 ${s}px Shrikhand`, { maxW: POSTER_W - 150, maxH: 330, start: 120, lh: 1.05 });
    const top = motifImg ? 480 : 300;
    t.lines.forEach((l, i) => {
      const y = top + (i + 1) * t.size * 1.05 - t.size * 0.2;
      ctx.save();
      ctx.shadowColor = glow;
      ctx.shadowBlur = 34;
      ctx.fillStyle = glow;
      ctx.fillText(l, POSTER_W / 2, y);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffffffd0";
      ctx.fillText(l, POSTER_W / 2, y);
      ctx.restore();
    });

    ctx.fillStyle = "#fff";
    ctx.font = "400 72px 'Bebas Neue'";
    ctx.fillText(`${date.day} · ${date.time}`, POSTER_W / 2, 960);
    if (location) {
      ctx.fillStyle = "#ffffffb3";
      ctx.font = "500 34px Archivo";
      ctx.fillText(location, POSTER_W / 2, 1012, POSTER_W - 160);
    }
    ctx.textAlign = "left";
  },

  marker(ctx, { title, kicker, location, date, motifImg, colors: [ink, hi] }) {
    ctx.fillStyle = "#fffdf6";
    ctx.fillRect(0, 0, POSTER_W, POSTER_H);
    ctx.strokeStyle = "#9cc3ec";
    ctx.lineWidth = 2;
    for (let y = 150; y < POSTER_H; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(POSTER_W, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "#f87171";
    ctx.beginPath();
    ctx.moveTo(90, 0);
    ctx.lineTo(90, POSTER_H);
    ctx.stroke();

    if (motifImg) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.translate(640, 940);
      ctx.rotate(-0.15);
      ctx.drawImage(motifImg, -95, -95, 190, 190);
      ctx.restore();
    }

    ctx.textBaseline = "alphabetic";
    const t = fit(ctx, title, (s) => `400 ${s}px 'Permanent Marker'`, { maxW: POSTER_W - 170, maxH: 480, start: 130, lh: 1.08 });
    let y = 90;
    t.lines.forEach((l, i) => {
      y = 90 + (i + 1) * t.size * 1.08;
      if (i === t.lines.length - 1) {
        ctx.fillStyle = hi;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(120, y - t.size * 0.32, ctx.measureText(l).width + 20, t.size * 0.34);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = ink;
      ctx.fillText(l, 125, y);
    });

    ctx.fillStyle = "#1e3a8a";
    ctx.font = "700 54px Caveat";
    const lines = [`${date.day.toLowerCase().replace(/^\w/, (c) => c.toUpperCase())} @ ${date.time}`, location, kicker].filter(Boolean);
    lines.forEach((l, i) => ctx.fillText(l, 125, Math.max(y + 110, 700) + i * 64, POSTER_W - 200));
  },

  hazard(ctx, { title, kicker, location, date, colors: [a, b] }) {
    ctx.fillStyle = b;
    ctx.fillRect(0, 0, POSTER_W, POSTER_H);
    ctx.save();
    ctx.fillStyle = a;
    ctx.translate(POSTER_W / 2, POSTER_H / 2);
    ctx.rotate(-Math.PI / 4);
    for (let x = -1200; x < 1200; x += 90) ctx.fillRect(x, -1200, 45, 2400);
    ctx.restore();

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(56, 56, POSTER_W - 112, POSTER_H - 112);

    ctx.fillStyle = "#57534e";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = "800 30px Archivo";
    spaced(ctx, (kicker || "").toUpperCase(), POSTER_W / 2, 140, 3);

    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#111";
    const t = fit(ctx, title, (s) => `400 ${s}px 'Bebas Neue'`, { maxW: POSTER_W - 200, maxH: 560, start: 230, lh: 0.88 });
    const block = t.lines.length * t.size * 0.88;
    const top = 220 + (560 - block) / 2;
    t.lines.forEach((l, i) => ctx.fillText(l, POSTER_W / 2, top + (i + 1) * t.size * 0.88));

    ctx.fillStyle = a === "#facc15" ? "#a16207" : a;
    ctx.font = "400 74px 'Bebas Neue'";
    ctx.fillText(`${date.day} · ${date.time}`, POSTER_W / 2, 920);
    if (location) {
      ctx.fillStyle = "#292524";
      ctx.font = "700 34px Archivo";
      ctx.fillText(location, POSTER_W / 2, 975, POSTER_W - 200);
    }
    ctx.textAlign = "left";
  },
};

export function drawPoster(canvas, designId, opts) {
  canvas.width = POSTER_W;
  canvas.height = POSTER_H;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, POSTER_W, POSTER_H);
  ctx.save();
  (DRAW[designId] ?? DRAW.bold)(ctx, { ...opts, title: opts.title?.trim() || "Your event" });
  ctx.restore();
}

// Load an SVG string as an <img> that can be drawn on the canvas.
export function svgImage(svgText) {
  return new Promise((resolve) => {
    if (!svgText) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText);
  });
}

const toBlob = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));

// Export as PNG; fall back to JPEG when the PNG is over the 1 MB upload limit.
export async function exportPoster(canvas) {
  let blob = await toBlob(canvas, "image/png");
  let name = "poster.png";
  for (const q of [0.92, 0.85, 0.75]) {
    if (blob && blob.size <= POSTER_MAX_BYTES) break;
    blob = await toBlob(canvas, "image/jpeg", q);
    name = "poster.jpg";
  }
  if (!blob) return null;
  return new File([blob], name, { type: blob.type });
}
