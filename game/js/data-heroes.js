// PRISMWARD TACTICS — hero classes, abilities and the spectrum of light.
//
// Eight wardens carry eight colours of captured dawn. The colour a hero
// shines is not decoration: foes standing in red light burn, foes in blue
// light slow, allies in gold light mend, and violet light unravels armour.
// Six wardens deploy per mission; the roster panel always shows all eight.

export const SPECTRUM = {
  red:    { name: 'Ember Red',   hex: '#ff5a3c', soft: 'rgba(255,90,60,',   rule: 'foes in red light burn for 2 at turn start' },
  blue:   { name: 'Glacier Blue',hex: '#4db8ff', soft: 'rgba(77,184,255,',  rule: 'foes in blue light lose 1 move and 10 hit' },
  gold:   { name: 'Dawn Gold',   hex: '#ffc94d', soft: 'rgba(255,201,77,',  rule: 'allies in gold light mend 2 and gain shield' },
  violet: { name: 'Umbral Violet',hex:'#b07dff', soft: 'rgba(176,125,255,', rule: 'foes in violet light lose all armour' },
  green:  { name: 'Verdant Green',hex:'#57e389', soft: 'rgba(87,227,137,', rule: 'allies in green light shrug off poison and slow' },
  white:  { name: 'Prism White', hex: '#f4f7ff', soft: 'rgba(244,247,255,', rule: 'white light counts as every colour at once' },
};

// Ability kinds understood by engine-combat.js:
//   strike  single foe, bonus damage        aoe     blast around a tile
//   line    beam through tiles in a row/col heal    mend an ally
//   buff    shield / haste an ally          push    shove a foe away
//   blink   teleport self                   prism   plant a light-bending prism
//   rain    hit every foe in a colour       drain   steal health
export const HEROES = [
  {
    id: 'warden', name: 'Aurel', cls: 'Prism Warden', glyph: '◆', colour: 'gold',
    hp: 30, move: 4, range: 1, dmg: 8, hit: 85, armour: 3, light: 3,
    coat: '#e8b64c', trim: '#fff3cf', weapon: 'tower shield of fused glass',
    blurb: 'Holds the line where the dawn is thickest.',
    abilities: [
      { id: 'bulwark', name: 'Dawn Bulwark', kind: 'buff', cd: 3, range: 2, power: 10,
        text: 'Give an ally (or self) a 10-point shield of solid light.' },
      { id: 'shove', name: 'Refraction Shove', kind: 'push', cd: 2, range: 1, power: 5,
        text: 'Shove a foe 2 tiles and deal 5; walls and water hurt more.' },
    ],
  },
  {
    id: 'archer', name: 'Sable', cls: 'Longbow of Hours', glyph: '➶', colour: 'red',
    hp: 20, move: 5, range: 4, dmg: 7, hit: 88, armour: 0, light: 2,
    coat: '#d94f30', trim: '#ffd9c9', weapon: 'bow strung with a sunbeam',
    blurb: 'Every arrow lands a second before it is loosed.',
    abilities: [
      { id: 'volley', name: 'Ember Volley', kind: 'aoe', cd: 3, range: 4, power: 6, radius: 1,
        text: 'Rain ember arrows on a 3×3 patch for 6 damage.' },
      { id: 'flare', name: 'Flare Arrow', kind: 'strike', cd: 2, range: 5, power: 4, status: 'burn',
        text: 'A burning shot: +4 damage and sets the foe alight.' },
    ],
  },
  {
    id: 'pyre', name: 'Ines', cls: 'Pyre Adept', glyph: '♨', colour: 'red',
    hp: 19, move: 4, range: 3, dmg: 9, hit: 80, armour: 0, light: 3,
    coat: '#ff7a2f', trim: '#ffe3b3', weapon: 'censer of bottled wildfire',
    blurb: 'Burns the dark out of a room, then the room.',
    abilities: [
      { id: 'burst', name: 'Solar Burst', kind: 'aoe', cd: 3, range: 3, power: 8, radius: 1,
        text: 'Detonate captured noon: 8 damage in a 3×3 blast.' },
      { id: 'kindle', name: 'Kindle', kind: 'buff', cd: 2, range: 3, power: 3,
        text: 'An ally gains +3 damage and +1 light until next turn.' },
    ],
  },
  {
    id: 'mender', name: 'Tomas', cls: 'Dawn Mender', glyph: '✚', colour: 'green',
    hp: 22, move: 4, range: 2, dmg: 5, hit: 82, armour: 1, light: 3,
    coat: '#3fae6a', trim: '#dcffe8', weapon: 'staff topped with a green sunrise',
    blurb: 'Stitches wounds with thread pulled from first light.',
    abilities: [
      { id: 'mend', name: 'Mend', kind: 'heal', cd: 1, range: 3, power: 10,
        text: 'Restore 10 health to an ally and cleanse poison.' },
      { id: 'blessing', name: 'Verdant Blessing', kind: 'heal', cd: 3, range: 3, power: 6, splash: true,
        text: 'Heal an ally and everyone beside them for 6, plus shield 4.' },
    ],
  },
  {
    id: 'shade', name: 'Vesper', cls: 'Umbral Shade', glyph: '☾', colour: 'violet',
    hp: 21, move: 6, range: 1, dmg: 10, hit: 90, armour: 1, light: 1,
    coat: '#7a4fd0', trim: '#e6dbff', weapon: 'knife cut from an eclipse',
    blurb: 'Fights best at the exact edge of somebody else’s light.',
    abilities: [
      { id: 'shadowstep', name: 'Shadowstep', kind: 'blink', cd: 3, range: 4, power: 0,
        text: 'Step through shadow to any tile within 4.' },
      { id: 'venom', name: 'Eclipse Venom', kind: 'strike', cd: 2, range: 1, power: 3, status: 'poison',
        text: 'A poisoned cut: +3 damage, then 3 poison a turn.' },
    ],
  },
  {
    id: 'lancer', name: 'Bram', cls: 'Causeway Lancer', glyph: '♞', colour: 'blue',
    hp: 26, move: 5, range: 2, dmg: 8, hit: 84, armour: 2, light: 2,
    coat: '#3d7bd9', trim: '#d6e9ff', weapon: 'lance of frozen river-water',
    blurb: 'Charges down causeways nobody else can even see.',
    abilities: [
      { id: 'pierce', name: 'Piercing Line', kind: 'line', cd: 3, range: 4, power: 7,
        text: 'A lance of ice through a whole row or column: 7 to all in line.' },
      { id: 'rally', name: 'Rally Charge', kind: 'buff', cd: 3, range: 3, power: 2,
        text: 'An ally gains +2 move and may act again if they already acted.' },
    ],
  },
  {
    id: 'frost', name: 'Yuki', cls: 'Glacier Cantor', glyph: '❄', colour: 'blue',
    hp: 20, move: 4, range: 3, dmg: 7, hit: 83, armour: 0, light: 3,
    coat: '#59c2e8', trim: '#e8fbff', weapon: 'choir bell of blue ice',
    blurb: 'Sings rivers shut and nightmares slower.',
    abilities: [
      { id: 'freeze', name: 'Deep Freeze', kind: 'strike', cd: 3, range: 3, power: 4, status: 'stun',
        text: 'Freeze a foe solid: +4 damage and it skips its turn.' },
      { id: 'whiteout', name: 'Whiteout', kind: 'aoe', cd: 4, range: 3, power: 5, radius: 1, status: 'slow',
        text: 'A blizzard in miniature: 5 damage and slow in a 3×3.' },
    ],
  },
  {
    id: 'prism', name: 'Odile', cls: 'Prismwright', glyph: '△', colour: 'white',
    hp: 21, move: 4, range: 3, dmg: 6, hit: 86, armour: 1, light: 2,
    coat: '#e8ecf7', trim: '#ffffff', weapon: 'a lens that argues with physics',
    blurb: 'Bends other people’s light around corners and through foes.',
    abilities: [
      { id: 'plant', name: 'Plant Prism', kind: 'prism', cd: 2, range: 3, power: 0,
        text: 'Plant a prism that bends every beam crossing it into a cross.' },
      { id: 'spectrum', name: 'Spectrum Lance', kind: 'line', cd: 3, range: 5, power: 9,
        text: 'A white beam down a row or column: 9 damage, ignores armour.' },
    ],
  },
];

export const heroById = id => HEROES.find(h => h.id === id);
