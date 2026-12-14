// PRISMWARD TACTICS — eight campaign missions and the seeded battlefield
// generator behind Skirmish, Daily Seed, Endless Waves and the Gauntlet.
//
// Map legend:  . flagstones   , wet grass    T pine    ^ high ground
//              ~ black water  o oil slick    S shrine  B brazier
//              P prism        C crystal      # wall    r rubble
// Objectives:  rout (kill every foe) · crystals (shatter every C) ·
//              survive (hold N turns) · boss (kill the Eclipse Abbot)

export const MISSIONS = [
  {
    id: 'm1', name: '1 · The Drowned Steps', weather: 'clear', par: 6,
    objective: 'rout', intro: 'First light, first lesson: foes in your light die faster.',
    hint: 'Click a warden. Blue tiles are their move; red-ringed foes are in range. Hover a foe for the full forecast, then end the turn with E.',
    party: ['warden', 'archer', 'pyre', 'mender', 'shade', 'lancer'],
    map: [
      '....T....T..',
      '..B....##...',
      '....~~....T.',
      '.T..~~..o...',
      '....~~...B..',
      '..r....T....',
      '....^....##.',
      '.B......T...',
      '....T.......',
    ],
    heroesAt: [[1, 7], [2, 8], [0, 8], [1, 8], [3, 8], [2, 7]],
    foes: [['husk', 8, 2], ['husk', 9, 4], ['hound', 10, 6], ['spitter', 10, 1],
           ['husk', 7, 6], ['mite', 9, 7], ['archer', 11, 3]],
  },
  {
    id: 'm2', name: '2 · Market of Moths', weather: 'fog', par: 7,
    objective: 'rout', intro: 'Fog eats a tile of every light. Stay close, shine together.',
    hint: 'Fog shrinks light. Overlap two colours on one foe and both rules apply at once.',
    party: ['warden', 'archer', 'frost', 'mender', 'shade', 'prism'],
    map: [
      '..##....##..',
      '..#..BB..#..',
      '....T..T....',
      '.r...~~...r.',
      '....P~~.P...',
      '.T...~~...T.',
      '....T..T....',
      '..#..SS..#..',
      '..##....##..',
    ],
    heroesAt: [[4, 7], [5, 8], [6, 8], [7, 7], [3, 8], [8, 8]],
    foes: [['husk', 2, 1], ['hound', 9, 1], ['spitter', 1, 4], ['acolyte', 10, 4],
           ['brute', 5, 2], ['mite', 4, 3], ['mite', 7, 3], ['archer', 10, 7]],
  },
  {
    id: 'm3', name: '3 · The Oil Causeway', weather: 'ash', par: 7,
    objective: 'crystals', intro: 'Two gloom crystals drink the dawn. Shatter both.',
    hint: 'Crystals have 18 HP and do not move. Oil slicks ignite under red light — use them, or avoid them.',
    party: ['pyre', 'archer', 'lancer', 'mender', 'frost', 'prism'],
    map: [
      'T...o..o...T',
      '....oCCo....',
      '..T.o..o.T..',
      '....~~~~....',
      '.B..~~~~..B.',
      '....~~~~....',
      '..T.o..o.T..',
      '....o..o....',
      'T...oSSo...T',
    ],
    heroesAt: [[4, 8], [3, 7], [7, 8], [5, 8], [6, 7], [8, 7]],
    foes: [['sentinel', 4, 1], ['sentinel', 7, 1], ['hound', 1, 3], ['hound', 10, 3],
           ['spitter', 2, 5], ['spitter', 9, 5], ['mite', 5, 4], ['mite', 6, 4]],
  },
  {
    id: 'm4', name: '4 · Choir of the Hollow', weather: 'rain', par: 8,
    objective: 'survive', survive: 6, intro: 'Hold the shrine court for six turns. The choir is coming.',
    hint: 'Survive 6 turns. Reinforcements arrive at the edges — watch the intent lines, not just the foes.',
    party: ['warden', 'pyre', 'mender', 'frost', 'lancer', 'prism'],
    map: [
      'T....##....T',
      '....#..#....',
      '..T......T..',
      '....rSSr....',
      '.B...SS...B.',
      '....r..r....',
      '..T......T..',
      '....#..#....',
      'T....##....T',
    ],
    heroesAt: [[4, 4], [5, 3], [6, 5], [6, 3], [4, 5], [7, 4]],
    foes: [['husk', 0, 4], ['husk', 11, 4], ['hound', 5, 0], ['hound', 6, 8],
           ['acolyte', 0, 0], ['wraith', 11, 0], ['spitter', 11, 8]],
    waves: { 2: [['husk', 0, 2], ['husk', 11, 6]], 4: [['brute', 5, 0], ['hound', 0, 6]] },
  },
  {
    id: 'm5', name: '5 · The Prism Gardens', weather: 'aurora', par: 8,
    objective: 'crystals', intro: 'Standing prisms bend every beam. Gardeners of light, get to work.',
    hint: 'Odile can plant more prisms. A beam crossing a prism splits into a cross — line foes up on both arms.',
    party: ['prism', 'archer', 'shade', 'mender', 'frost', 'lancer'],
    map: [
      ',,T..P..T,,',
      ',....C....,',
      'T..P...P..T',
      ',...T.T...,',
      '.P..SSS..P.',
      ',...T.T...,',
      'T..P...P..T',
      ',....C....,',
      ',,T..P..T,,',
    ],
    heroesAt: [[4, 4], [5, 5], [3, 5], [6, 4], [5, 3], [7, 5]],
    foes: [['wraith', 1, 1], ['wraith', 10, 7], ['archer', 10, 1], ['archer', 1, 7],
           ['acolyte', 5, 1], ['brute', 6, 7], ['hound', 0, 4], ['hound', 11, 4]],
  },
  {
    id: 'm6', name: '6 · Ashen Aqueduct', weather: 'ash', par: 9,
    objective: 'rout', intro: 'High arches, black water below, and something armoured on the span.',
    hint: 'High ground is +15 hit. Violet light strips armour — Vesper exists for brutes and sentinels.',
    party: ['warden', 'shade', 'archer', 'pyre', 'mender', 'lancer'],
    map: [
      '^^..~~~~..^^',
      '^...~~~~...^',
      '..r.~~~~.r..',
      '....#..#....',
      'BB..#SS#..BB',
      '....#..#....',
      '..r.~~~~.r..',
      '^...~~~~...^',
      '^^..~~~~..^^',
    ],
    heroesAt: [[1, 7], [2, 8], [0, 8], [1, 8], [3, 8], [2, 7]],
    foes: [['brute', 9, 4], ['sentinel', 10, 2], ['archer', 11, 0], ['archer', 11, 8],
           ['spitter', 8, 1], ['acolyte', 10, 6], ['hound', 8, 7], ['wraith', 6, 4]],
  },
  {
    id: 'm7', name: '7 · The Last Lighthouse', weather: 'fog', par: 9,
    objective: 'survive', survive: 7, intro: 'Keep the lamp lit for seven turns, whatever climbs the rocks.',
    hint: 'The shrine is your lamp. Gold and green light mend — park Tomas and Aurel in the middle and rotate the wounded through.',
    party: ['warden', 'mender', 'frost', 'prism', 'archer', 'shade'],
    map: [
      '~~T......T~~',
      '~...r..r...~',
      '...T.SS.T...',
      '..r..SS..r..',
      '.B...PP...B.',
      '..r......r..',
      '...T....T...',
      '~...r..r...~',
      '~~T......T~~',
    ],
    heroesAt: [[5, 3], [6, 4], [4, 4], [7, 4], [5, 5], [6, 5]],
    foes: [['hound', 0, 4], ['hound', 11, 4], ['wraith', 5, 0], ['spitter', 11, 0],
           ['spitter', 0, 8], ['mite', 6, 0], ['mite', 5, 8]],
    waves: { 2: [['husk', 0, 2], ['husk', 11, 6]], 4: [['brute', 11, 4], ['acolyte', 0, 4]],
             6: [['wraith', 0, 0], ['hound', 11, 8]] },
  },
  {
    id: 'm8', name: '8 · Eclipse of the Abbot', weather: 'aurora', par: 12,
    objective: 'boss', intro: 'The Eclipse Abbot has eaten the sun. Take it back, phase by phase.',
    hint: 'Three phases: slam ring, summoned choir, eclipse beam. The intent line always tells the truth — believe it and move.',
    party: ['warden', 'archer', 'pyre', 'mender', 'shade', 'prism'],
    map: [
      'T...#..#...T',
      '....#BB#....',
      '..T......T..',
      '....r..r....',
      '.P...SS...P.',
      '....r..r....',
      '..T......T..',
      '....#BB#....',
      'T...#..#...T',
    ],
    heroesAt: [[4, 7], [5, 8], [6, 8], [7, 7], [3, 8], [8, 8]],
    foes: [['abbot', 5, 1], ['acolyte', 3, 2], ['acolyte', 8, 2],
           ['hound', 1, 4], ['hound', 10, 4], ['sentinel', 5, 3]],
  },
];

// Deterministic RNG so Daily Seed is the same battlefield for everyone
// who opens the game that day, and screenshots are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SCATTER = ['T', 'T', 'r', '^', '~', 'o', '#', ',', 'B', 'P'];
const FOE_POOL = ['husk', 'husk', 'hound', 'spitter', 'mite', 'archer',
                  'acolyte', 'wraith', 'brute', 'sentinel'];

// Build a generated mission for the four non-campaign modes. `level`
// scales foe count and health for Endless waves and Gauntlet floors.
export function generateMission(mode, seed, level = 1) {
  const rnd = mulberry32(seed);
  const W = 12, H = 9;
  const grid = Array.from({ length: H }, () => Array(W).fill('.'));
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rnd() * W), y = Math.floor(rnd() * H);
    if (y > 6 && x < 5) continue; // keep the deployment corner clear
    grid[y][x] = SCATTER[Math.floor(rnd() * SCATTER.length)];
  }
  grid[4][5] = 'S'; grid[4][6] = 'S';
  if (mode === 'skirmish' || mode === 'daily') { grid[1][9] = 'C'; }
  const party = ['warden', 'archer', 'pyre', 'mender', 'shade', 'prism'];
  const heroesAt = [[1, 7], [2, 8], [0, 8], [1, 8], [3, 8], [2, 7]];
  for (const [x, y] of heroesAt) grid[y][x] = '.';
  const foeCount = Math.min(6 + level, 13);
  const foes = [];
  let guard = 0;
  while (foes.length < foeCount && guard++ < 400) {
    const x = 6 + Math.floor(rnd() * 6), y = Math.floor(rnd() * H);
    if (grid[y][x] === '#' || grid[y][x] === 'C') continue;
    if (foes.some(f => f[1] === x && f[2] === y)) continue;
    const kind = FOE_POOL[Math.floor(rnd() * Math.min(FOE_POOL.length, 4 + level))];
    foes.push([kind, x, y]);
  }
  if (mode === 'endless' && level % 5 === 0) foes.push(['abbot', 10, 4]);
  const names = {
    skirmish: 'Skirmish — Seeded Field', daily: 'Daily Seed — Today’s Battlefield',
    endless: `Endless Waves — Wave ${level}`, gauntlet: `The Gauntlet — Floor ${level} of 3`,
  };
  const weathers = ['clear', 'fog', 'aurora', 'rain', 'ash'];
  return {
    id: mode, name: names[mode] || mode, weather: weathers[seed % weathers.length],
    par: 8, objective: (mode === 'skirmish' || mode === 'daily') ? 'crystals' : 'rout',
    intro: mode === 'endless' ? 'Waves without end. How long does the dawn last?'
      : mode === 'gauntlet' ? 'Three floors, wounds carry over, 30% mended between.'
      : 'A seeded field: same seed, same battle, every time.',
    hint: 'Generated battlefield. The shrine court in the middle is the safest light on the map.',
    party, map: grid.map(r => r.join('')), heroesAt, foes, level,
  };
}

export const MODES = [
  { id: 'campaign', name: 'Campaign', text: '8 missions, Drowned Steps to the Eclipse Abbot' },
  { id: 'skirmish', name: 'Skirmish', text: 'seeded field, shatter the crystal' },
  { id: 'daily', name: 'Daily Seed', text: 'today’s battlefield, same for everyone' },
  { id: 'endless', name: 'Endless Waves', text: 'wave after wave, boss every fifth' },
  { id: 'gauntlet', name: 'The Gauntlet', text: '3 floors, wounds carry over' },
];
