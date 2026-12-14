// PRISMWARD TACTICS — the nine kinds of thing that live in the dark,
// plus the three-phase boss. Every foe telegraphs its intent before the
// player commits: dashed line, named target, predicted damage.

export const ENEMIES = {
  husk: {
    name: 'Gloam Husk', glyph: '♟', hp: 14, move: 3, range: 1, dmg: 6, hit: 75,
    armour: 0, xp: 10, body: '#4a4a63', eye: '#ffd94d',
    trait: 'Shambles at the nearest warden. Fears bright light.',
    ai: 'nearest',
  },
  hound: {
    name: 'Night Hound', glyph: '♞', hp: 11, move: 6, range: 1, dmg: 7, hit: 82,
    armour: 0, xp: 12, body: '#33334d', eye: '#ff5a3c',
    trait: 'Hunts whichever hero stands in the deepest dark.',
    ai: 'darkest',
  },
  spitter: {
    name: 'Venom Spitter', glyph: '♜', hp: 12, move: 3, range: 3, dmg: 5, hit: 78,
    armour: 0, xp: 14, body: '#3d5a3a', eye: '#a6ff6e', status: 'poison',
    trait: 'Spits poison from range and keeps its distance.',
    ai: 'kite',
  },
  brute: {
    name: 'Dusk Brute', glyph: '♜', hp: 30, move: 3, range: 1, dmg: 11, hit: 72,
    armour: 3, xp: 22, body: '#5a3a4a', eye: '#ffb03c',
    trait: 'Armoured slab of dusk. Violet light strips its armour.',
    ai: 'nearest',
  },
  acolyte: {
    name: 'Umbral Acolyte', glyph: '♝', hp: 13, move: 4, range: 2, dmg: 4, hit: 76,
    armour: 0, xp: 16, body: '#4a3566', eye: '#b07dff', heals: 7,
    trait: 'Mends the most wounded foe instead of attacking.',
    ai: 'mender',
  },
  wraith: {
    name: 'Pale Wraith', glyph: '♟', hp: 12, move: 5, range: 1, dmg: 8, hit: 84,
    armour: 0, xp: 18, body: '#cfd6e8', eye: '#4db8ff', phases: true,
    trait: 'Phases through walls, pines and heroes alike.',
    ai: 'weakest',
  },
  archer: {
    name: 'Gloom Archer', glyph: '➶', hp: 12, move: 4, range: 4, dmg: 6, hit: 80,
    armour: 0, xp: 15, body: '#3a4a5a', eye: '#ffe27a',
    trait: 'Snipes the brightest-lit hero from the treeline.',
    ai: 'brightest',
  },
  mite: {
    name: 'Ember Mite', glyph: '✦', hp: 7, move: 5, range: 1, dmg: 4, hit: 80,
    armour: 0, xp: 6, body: '#8a3a1e', eye: '#ffc94d', explodes: 5,
    trait: 'Bursts into flame for 5 when killed. Kill it from afar.',
    ai: 'nearest',
  },
  sentinel: {
    name: 'Obsidian Sentinel', glyph: '♜', hp: 24, move: 2, range: 2, dmg: 9, hit: 76,
    armour: 4, xp: 24, body: '#23232e', eye: '#ff3c5a',
    trait: 'Nearly immovable. Guards crystals and shrines.',
    ai: 'guard',
  },
  abbot: {
    name: 'THE ECLIPSE ABBOT', glyph: '♛', hp: 78, move: 3, range: 2, dmg: 12, hit: 80,
    armour: 2, xp: 120, body: '#17121f', eye: '#ffffff', boss: true,
    trait: 'Three phases: telegraphed slam, summoned husks, eclipse beam.',
    ai: 'boss',
  },
};

// Boss phases, by remaining-health fraction. Each phase changes what the
// Abbot telegraphs, so the intent line always tells the truth.
export const BOSS_PHASES = [
  { above: 0.66, name: 'Phase I — The Tolling', move: 3, dmg: 12,
    text: 'Telegraphs a 3×3 slam a full turn ahead. Step out of the ring.' },
  { above: 0.33, name: 'Phase II — The Choir', move: 4, dmg: 13,
    text: 'Summons two Gloam Husks every other turn and slams wider.' },
  { above: 0.0, name: 'Phase III — Total Eclipse', move: 4, dmg: 15,
    text: 'Fires an eclipse beam down a whole row or column. Break the line.' },
];

export const bossPhase = foe => {
  const frac = foe.hp / foe.maxHp;
  return BOSS_PHASES.find(p => frac > p.above) || BOSS_PHASES[2];
};

// Terrain: cost to enter (Infinity = impassable), cover against ranged
// attacks, and the rule the forecast panel quotes verbatim.
export const TERRAIN = {
  '.': { name: 'flagstones', cost: 1, cover: 0, rule: 'open ground' },
  ',': { name: 'wet grass', cost: 1, cover: 0, rule: 'open ground' },
  'T': { name: 'pine stand', cost: 2, cover: 20, rule: 'pine cover −20 to be hit, blocks sight' },
  '^': { name: 'high ground', cost: 2, cover: 0, rule: 'high ground +15 hit for the attacker' },
  '~': { name: 'black water', cost: 3, cover: 0, rule: 'black water: slow, and douses burn' },
  'o': { name: 'oil slick', cost: 1, cover: 0, rule: 'oil ignites in red light: 4 burn' },
  'S': { name: 'dawn shrine', cost: 1, cover: 0, rule: 'shrine: +1 light radius, mends 3 a turn', light: 3, colour: 'gold' },
  'B': { name: 'brazier', cost: 1, cover: 0, rule: 'brazier: a fixed pool of red light', light: 2, colour: 'red' },
  'P': { name: 'standing prism', cost: 1, cover: 0, rule: 'prism: bends beams into a cross', prism: true },
  'C': { name: 'gloom crystal', cost: Infinity, cover: 0, rule: 'crystal: destroy it (18 HP) to win', crystal: 18 },
  '#': { name: 'ruined wall', cost: Infinity, cover: 0, rule: 'wall: blocks movement and sight' },
  'r': { name: 'rubble', cost: 2, cover: 10, rule: 'rubble cover −10 to be hit' },
};

export const WEATHER = {
  clear:  { name: 'Clear dawn', rule: 'no weather effect' },
  rain:   { name: 'Cold rain', rule: 'burn deals half; black water spreads nowhere' },
  fog:    { name: 'Ground fog', rule: 'every light radius −1, ranged hit −10' },
  aurora: { name: 'Aurora', rule: 'crits +15% for everyone; light pools shimmer' },
  ash:    { name: 'Ashfall', rule: 'red light +1 radius; gold light −1' },
};
