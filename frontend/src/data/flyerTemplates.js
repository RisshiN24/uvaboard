// Flyer template data: how each event's flyer looks on the board.
// Keyed by event id. Events without an entry get a generated flyer (see lib/flyers.js).
//
//   tpl  template: swiss, retro, marker, tear, neon, ticket, sticky,
//        polaroid, news, ransom, index, stripe (see components/FlyerPaper.jsx)
//   t    flyer title; "|" forces a line break
//   k    small kicker line (optional; defaults to the org name)
//   c    colours, used as --c1, --c2, ... by the template
//   m    SVG motif (optional): ball, bolt, stack, waves, disc, film, mic, checker,
//        pizza, fish, hanger, flake, tent, paws, stars, mountains (see components/Motif.jsx)
//   fs   title size multiplier (optional)

export const FLYER_TEMPLATES = {
  // Friendsgiving Potluck
  1: { tpl: 'retro', t: 'Friends|giving', k: 'Potluck', c: ['#e8772e', '#f19a4a', '#c2410c', '#5b2a0c'] },
  // Turkey Trot 5K
  2: { tpl: 'stripe', t: 'Turkey|Trot 5K', k: 'Thanksgiving morning', c: ['#d97706', '#7c2d12', '#b45309'] },
  // Leftovers Movie Marathon
  3: { tpl: 'neon', t: 'Leftovers|Movie|Marathon', k: 'Six films · one couch', c: ['#ff4fa3', '#7ef0ff'], m: 'film' },
  // Board Game Night
  4: { tpl: 'index', t: 'Board game night', c: ['#2563eb'] },
  // Trivia Night: 2000s Edition
  5: { tpl: 'tear', t: 'Trivia Night|2000s', k: 'Brain Freeze presents', c: ['#b91c1c'], m: 'bolt' },
  // Open Mic Night
  6: { tpl: 'marker', t: 'Open Mic Night!', c: ['#7c3aed', '#fde047'] },
  // Puppy Study Break
  7: { tpl: 'polaroid', t: 'Puppy study break', c: ['#fde68a', '#92400e'], m: 'paws' },
  // Silent Disco on the Lawn
  8: { tpl: 'neon', t: 'Silent|Disco', k: 'Three channels · one Lawn', c: ['#5ef2ff', '#ffe066'], m: 'disc' },
  // Intramural Dodgeball Tournament
  9: { tpl: 'swiss', t: 'Dodge|ball', k: 'IM tournament · teams of 6', c: ['#dc2626', '#fff7ed', '#fbbf24'], m: 'ball' },
  // Ugly Sweater Party
  10: { tpl: 'ransom', t: 'Ugly Sweater Party', c: ['#14532d'] },
  // Stargazing Night
  11: { tpl: 'polaroid', t: 'Stargazing night', c: ['#0f172a', '#fde68a'], m: 'stars' },
  // Build Night: 24-Hour Hackathon
  12: { tpl: 'swiss', t: 'Build|Night|24h', k: 'Hackathon', c: ['#1d4ed8', '#f8fafc', '#38bdf8'], m: 'bolt', fs: 0.95 },
  // Gingerbread House Showdown
  13: { tpl: 'retro', t: 'Ginger|bread|Showdown', k: 'Bake-off', c: ['#166534', '#15803d', '#dc2626', '#3f1d0b'], fs: 0.9 },
  // A Cappella Winter Concert
  14: { tpl: 'ticket', t: 'Winter A Cappella Concert', k: 'Admit one', c: ['#1e3a8a', '#f8fafc', '#e11d48'] },
  // Sushi Rolling Workshop
  15: { tpl: 'sticky', t: 'Sushi rolling workshop!', c: ['#fda4af'], m: 'fish' },
  // Midnight Pancake Breakfast
  16: { tpl: 'swiss', t: 'Midnight|Pancakes', k: 'Finals tradition', c: ['#facc15', '#3b1f0b', '#fff7d6'], m: 'stack' },
  // Chess Blitz Tourney
  17: { tpl: 'tear', t: 'Chess Blitz Tourney', k: '3+2 blitz · all levels', c: ['#111827'], m: 'checker' },
  // Mug Painting & Cocoa
  18: { tpl: 'marker', t: 'Paint a mug, sip cocoa', c: ['#0f766e', '#fda4af'] },
  // Karaoke Battle Royale
  19: { tpl: 'neon', t: 'Karaoke|Battle', k: 'Hoos Sing presents', c: ['#ffe14d', '#ff6ad5'], m: 'mic' },
  // Snowball Fight on Mad Bowl
  20: { tpl: 'news', t: 'Snowball Fight Declared on Mad Bowl', c: ['#1e3a8a'], m: 'flake' },
  // Late Night Bowling
  21: { tpl: 'ticket', t: 'Late Night Bowling', k: 'Shuttle from the Corner', c: ['#7c2d12', '#fff7ed', '#f59e0b'] },
  // Winter Thrift Swap
  22: { tpl: 'sticky', t: 'Thrift swap', c: ['#fde047'], m: 'hanger' },
  // Polar Plunge
  23: { tpl: 'swiss', t: 'Polar|Plunge', k: 'Raising money for local shelters', c: ['#0891b2', '#ecfeff', '#a5f3fc'], m: 'waves' },
  // Salsa Night
  24: { tpl: 'retro', t: 'Salsa|Night', k: 'No partner needed', c: ['#be123c', '#e11d48', '#fbbf24', '#4c0519'] },
  // Spring Club Fair
  25: { tpl: 'news', t: 'Spring Club Fair Comes to the Lawn', c: ['#9a3412'], m: 'tent' },
  // Sunrise Hike
  26: { tpl: 'polaroid', t: 'Sunrise hike', c: ['#fb923c', '#1e3a5f'], m: 'mountains' },
  // Poetry Slam
  27: { tpl: 'index', t: 'Poetry slam', c: ['#be123c'] },
  // Resume Roast & Pizza
  28: { tpl: 'tear', t: 'Resume Roast + Pizza', k: 'Career Crew', c: ['#15803d'], m: 'pizza' },
  // Sumo Robot Battle
  29: { tpl: 'stripe', t: 'Sumo|Robot|Battle', k: 'Build night + tournament', c: ['#facc15', '#171717', '#ca8a04'] },
  // Intro to Bouldering
  30: { tpl: 'ransom', t: 'Intro to Bouldering', c: ['#e7d3b0'] },
  // Cardboard Boat Regatta
  31: { tpl: 'retro', t: 'Cardboard|Boat|Regatta', k: 'Engineering Council', c: ['#0369a1', '#0ea5e9', '#fde047', '#082f49'], fs: 0.85 },
};
