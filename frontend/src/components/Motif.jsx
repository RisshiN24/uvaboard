import { rng } from "@/lib/board";

// Simple SVG illustrations used on the flyers (viewBox 0 0 100 100).
const MOTIFS = {
  ball: (c) => (
    <>
      <circle cx="50" cy="50" r="46" fill={c} />
      <path d="M8 40q42 18 84 0M8 60q42-18 84 0M50 4q-16 46 0 92" stroke="#0003" strokeWidth="3" fill="none" />
    </>
  ),
  bolt: (c) => <path d="M58 4 20 56h26l-8 40 42-56H52z" fill={c} />,
  stack: () => (
    <>
      <g fill="#e7a95a" stroke="#7c4a12" strokeWidth="2">
        {[78, 66, 54, 42, 30].map((y) => (
          <ellipse key={y} cx="50" cy={y} rx="40" ry="11" />
        ))}
      </g>
      <path d="M22 30q0 20 6 26q4-8 2-26M70 30q2 26 8 30q3-12-1-30" fill="#8a4b0f" />
      <rect x="42" y="16" width="16" height="10" rx="2" fill="#fde68a" stroke="#c2932b" strokeWidth="2" />
    </>
  ),
  waves: (c) =>
    [30, 50, 70, 90].map((y) => (
      <path key={y} d={`M-5 ${y}q12-12 24 0t24 0 24 0 24 0 24 0`} stroke={c} strokeWidth="6" fill="none" />
    )),
  disc: (c) => (
    <>
      <circle cx="50" cy="50" r="46" fill="#111" />
      {[38, 30, 22].map((r) => (
        <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#fff2" strokeWidth="1.5" />
      ))}
      <circle cx="50" cy="50" r="13" fill={c} />
      <circle cx="50" cy="50" r="2.5" fill="#111" />
    </>
  ),
  film: (c) => (
    <>
      <rect x="14" y="20" width="72" height="60" rx="4" fill="none" stroke={c} strokeWidth="4" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} fill={c}>
          <rect x={20 + i * 13} y="24" width="7" height="6" />
          <rect x={20 + i * 13} y="70" width="7" height="6" />
        </g>
      ))}
      <path d="M42 38v24l20-12z" fill={c} />
    </>
  ),
  mic: (c) => (
    <>
      <rect x="38" y="8" width="24" height="44" rx="12" fill={c} />
      <path d="M28 40q0 26 22 26t22-26M50 66v22M34 90h32" stroke={c} strokeWidth="5" fill="none" strokeLinecap="round" />
    </>
  ),
  checker: (c) => {
    const cells = [];
    for (let y = 0; y < 6; y++)
      for (let x = 0; x < 8; x++)
        if ((x + y) % 2) cells.push(<rect key={`${x}-${y}`} x={x * 12.5} y={y * 16.7} width="12.5" height="16.7" fill={c} />);
    return cells;
  },
  pizza: (c) => (
    <>
      <path d="M50 96 10 14q40-16 80 0z" fill="#f6c453" stroke="#b7791f" strokeWidth="3" />
      <path d="M10 14q40-16 80 0l-4 8q-36-14-72 0z" fill="#c0841a" />
      {[[40, 34], [60, 40], [50, 58], [44, 48]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill={c} />
      ))}
    </>
  ),
  fish: (c) => (
    <>
      <path d="M10 50q30-30 62 0q-32 30-62 0zM72 50l20-16v32z" fill={c} />
      <circle cx="28" cy="46" r="3" fill="#fff" />
    </>
  ),
  hanger: (c) => (
    <path d="M50 30q0-10 8-12a8 8 0 1 0-16-2M50 30 8 66h84z" stroke={c} strokeWidth="5" fill="none" strokeLinejoin="round" />
  ),
  flake: (c) => (
    <g stroke={c} strokeWidth="5" strokeLinecap="round">
      {[0, 60, 120].map((a) => (
        <path key={a} transform={`rotate(${a} 50 50)`} d="M50 8v84M50 22l-10-10M50 22l10-10M50 78l-10 10M50 78l10 10" />
      ))}
    </g>
  ),
  tent: (c) => (
    <>
      <path d="M50 14 8 86h84z" fill={c} />
      <path d="M50 14 36 86h28z" fill="#fff8" />
      <path d="M50 14V4l14 5-14 5" fill={c} stroke={c} />
    </>
  ),
  paws: (c) => (
    <>
      <rect width="100" height="100" fill={c} />
      {[[28, 34, -20], [68, 22, 15], [58, 66, -10], [22, 78, 25]].map(([x, y, a]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${a})`} fill="#92400e">
          <ellipse cx="0" cy="6" rx="9" ry="7" />
          <circle cx="-9" cy="-5" r="3.6" />
          <circle cx="-3" cy="-10" r="3.6" />
          <circle cx="4" cy="-10" r="3.6" />
          <circle cx="10" cy="-5" r="3.6" />
        </g>
      ))}
    </>
  ),
  stars: (c) => {
    const r = rng(11);
    const dots = Array.from({ length: 40 }, (_, i) => (
      <circle key={i} cx={r() * 100} cy={r() * 70} r={r() * 1.1 + 0.3} fill="#fff" />
    ));
    return (
      <>
        <rect width="100" height="100" fill={c} />
        {dots}
        <circle cx="74" cy="22" r="11" fill="#fde68a" />
        <circle cx="79" cy="18" r="10" fill={c} />
        <path d="M0 84q30-10 50 0t50-4v20H0z" fill="#020617" />
        <path d="M30 84 44 62l4 2-10 22z" fill="#334155" />
      </>
    );
  },
  mountains: (c) => (
    <>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e3a5f" />
          <stop offset=".7" stopColor={c} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#sky)" />
      <circle cx="50" cy="64" r="14" fill="#fde68a" />
      <path d="M-4 100 30 52l18 22 16-30 40 56z" fill="#1e293b" />
      <path d="M-4 100 22 70l20 14 22-18 40 34z" fill="#0f172a" />
    </>
  ),
};

export default function Motif({ name, color, fill = false }) {
  const draw = name && MOTIFS[name];
  if (!draw) return null;
  return (
    <svg
      className="mo"
      viewBox="0 0 100 100"
      preserveAspectRatio={fill ? "xMidYMid slice" : "xMidYMid meet"}
      aria-hidden="true"
    >
      {draw(color)}
    </svg>
  );
}
