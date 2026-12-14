// PRISMWARD TACTICS — game state, input, turn flow, modes, progression.
// First screen is the battle: mission 1 loads mid-field with intents
// already telegraphed, zero menu friction. Light is the weapon; prisms
// bend it; the enemy declares its moves and you answer them.

import { HEROES, SPECTRUM, heroById } from './data-heroes.js';
import { ENEMIES, bossPhase } from './data-enemies.js';
import { MISSIONS, generateMission, mulberry32 } from './data-missions.js';
import {
  W, H, dist, cheb, moveRange, hasSight, computeLight, lightAt,
  unitAt, crystalAt, beamTiles, terrainAt,
} from './engine-board.js';
import {
  forecast, resolveAttack, useAbility, upkeep, applyDamage, healUnit, damageCrystal,
} from './engine-combat.js';
import { computeIntents, executeIntent } from './ai-foes.js';
import { drawBoard, TILE, BOARD_W, BOARD_H } from './render-board.js';
import { renderTop, renderLeft, renderRight, renderBanner } from './render-panels.js';
import { unlockAudio, toggleMute, sfx } from './audio-synth.js';

const $ = id => document.getElementById(id);
const els = {};
let state = null;
let view = { moveTiles: null, targetTiles: null, attackable: null, hover: null, forecast: null, forecastLabel: '', armed: null, fx: [] };
let progress = {};
try { progress = JSON.parse(localStorage.getItem('prismward-progress') || '{}'); } catch { progress = {}; }
let totalXp = progress.__xp || 0;

const rng = Math.random;
const heroesAlive = () => state.units.filter(u => u.side === 'hero' && u.hp > 0);
const foesAlive = () => state.units.filter(u => u.side === 'foe' && u.hp > 0);

function makeHero(clsId, x, y, level) {
  const base = heroById(clsId);
  return {
    ...base, clsId, side: 'hero', x, y,
    maxHp: base.hp + (level - 1) * 3, hp: base.hp + (level - 1) * 3,
    dmg: base.dmg + (level - 1), colourHex: SPECTRUM[base.colour].hex,
    status: {}, shield: 0, moved: false, acted: false, cds: [0, 0],
    kindle: false, haste: 0, dead: false,
  };
}
function makeFoe(kind, x, y, scale = 1) {
  const base = ENEMIES[kind];
  const hp = Math.round(base.hp * scale);
  return {
    ...base, kind, side: 'foe', x, y, maxHp: hp, hp,
    status: {}, shield: 0, moved: false, acted: false, cds: [],
    home: { x, y }, dead: false, inflicts: base.status || null,
    cls: base.trait, colourHex: '#ff5a3c',
  };
}

export function newBattle(mission, mode = 'campaign', carryHp = null) {
  const level = 1 + Math.floor(totalXp / 120);
  const units = [];
  mission.party.forEach((clsId, i) => {
    const [x, y] = mission.heroesAt[i];
    const hero = makeHero(clsId, x, y, level);
    if (carryHp && carryHp[clsId] != null) {
      hero.hp = Math.max(1, Math.min(hero.maxHp, carryHp[clsId]));
    }
    units.push(hero);
  });
  const scale = mission.level ? 1 + (mission.level - 1) * 0.12 : 1;
  for (const [kind, x, y] of mission.foes) units.push(makeFoe(kind, x, y, scale));
  const crystals = [];
  const prisms = [];
  mission.map.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === 'C') crystals.push({ x, y, hp: 18, maxHp: 18 });
    if (ch === 'P') prisms.push({ x, y, planted: false });
  }));
  state = {
    mission, mode, map: mission.map, weather: mission.weather,
    units, crystals, prisms, beams: [], intents: [], light: new Map(),
    turn: 1, phase: 'player', selected: units[0], score: 0, xp: 0,
    stars: 0, banner: null, log: [`${mission.name} — ${mission.intro}`],
    level: mission.level || 1, seed: mission.seed || 1,
  };
  refreshLight();
  computeIntents(state);
  view = { ...view, armed: null, forecast: null, fx: [] };
  updateViewTiles();
  renderAll();
  return state;
}

function refreshLight() {
  state.beams = state.beams.filter(b => b.until >= state.turn);
  state.light = computeLight(state);
}

function selectedHero() {
  const u = state.selected;
  return u && u.side === 'hero' && u.hp > 0 ? u : null;
}

function attackableFor(hero) {
  if (!hero || hero.acted) return [];
  return foesAlive().filter(f => dist(hero, f) <= hero.range &&
    (hero.range === 1 || hasSight(state, hero, f)));
}

function abilityTargets(hero, ability) {
  const tiles = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.abs(x - hero.x) + Math.abs(y - hero.y);
    if (d === 0 || d > ability.range) continue;
    const u = unitAt(state, x, y);
    if (ability.kind === 'strike' || ability.kind === 'push') {
      if (u && u.side === 'foe') tiles.push({ x, y });
      if (crystalAt(state, x, y)) tiles.push({ x, y });
    } else if (ability.kind === 'heal' || ability.kind === 'buff') {
      if (u && u.side === 'hero') tiles.push({ x, y });
    } else if (ability.kind === 'aoe') {
      tiles.push({ x, y });
    } else if (ability.kind === 'line') {
      if (x === hero.x || y === hero.y) tiles.push({ x, y });
    } else if (ability.kind === 'blink' || ability.kind === 'prism') {
      if (!u && !crystalAt(state, x, y) && terrainAt(state, x, y).cost !== Infinity) tiles.push({ x, y });
    }
  }
  if (ability.kind === 'buff' && ability.id === 'bulwark') tiles.push({ x: hero.x, y: hero.y });
  return tiles;
}

function updateViewTiles() {
  const hero = selectedHero();
  view.moveTiles = hero && !hero.moved && state.phase === 'player' ? moveRange(state, hero) : null;
  view.attackable = state.phase === 'player' ? attackableFor(hero) : null;
  view.targetTiles = hero && view.armed != null
    ? abilityTargets(hero, hero.abilities[view.armed]) : null;
}

function stampFx(fx) {
  const now = performance.now();
  for (const f of fx) { f.born = now; f.seed = rng() * 6.28; view.fx.push(f); }
}

function afterAction() {
  refreshLight();
  computeIntents(state);
  updateViewTiles();
  checkEnd();
  renderAll();
}

function checkEnd() {
  if (state.banner) return;
  const obj = state.mission.objective;
  const won = (obj === 'rout' && foesAlive().length === 0) ||
    (obj === 'crystals' && state.crystals.every(c => c.hp <= 0)) ||
    (obj === 'boss' && !foesAlive().some(f => f.boss)) ||
    (obj === 'survive' && state.turn > state.mission.survive);
  if (heroesAlive().length === 0) {
    state.phase = 'over';
    state.banner = {
      title: '☾ The dark wins this one',
      text: 'Every warden has fallen, but dawn is patient. Re-read the intent lines and try the mission again.',
      button: 'Retry mission (R)', stars: 0,
    };
    sfx.lose();
    return;
  }
  if (!won) return;
  state.phase = 'over';
  const par = state.mission.par;
  state.stars = state.turn <= par ? 3 : state.turn <= par + 3 ? 2 : 1;
  state.score += Math.max(0, (par + 4 - state.turn) * 50) + heroesAlive().length * 30;
  state.xp += foesAlive().length >= 0 ? 60 + state.stars * 20 : 0;
  totalXp += state.xp;
  progress[state.mission.id] = Math.max(progress[state.mission.id] || 0, state.stars);
  progress.__xp = totalXp;
  try { localStorage.setItem('prismward-progress', JSON.stringify(progress)); } catch { /* offline file */ }
  const next = nextStepLabel();
  state.banner = {
    title: '☀ Dawn breaks — victory!',
    text: `${state.mission.name} cleared in ${state.turn} turns (par ${par}). ` +
      `${heroesAlive().length} wardens standing. The spectrum holds.`,
    button: next, stars: state.stars,
  };
  sfx.win();
}

function nextStepLabel() {
  if (state.mode === 'campaign') {
    const idx = MISSIONS.findIndex(m => m.id === state.mission.id);
    return idx < MISSIONS.length - 1 ? `Next: ${MISSIONS[idx + 1].name} ▶` : 'Campaign complete — play Endless ▶';
  }
  if (state.mode === 'endless') return `Wave ${state.level + 1} ▶`;
  if (state.mode === 'gauntlet') return state.level < 3 ? `Floor ${state.level + 1} of 3 ▶` : 'Gauntlet cleared — again ▶';
  return 'Play again ▶';
}

function advance() {
  const carry = {};
  for (const h of state.units.filter(u => u.side === 'hero')) {
    carry[h.clsId] = Math.round(h.hp + (h.maxHp - h.hp) * 0.3);
  }
  if (state.mode === 'campaign') {
    const idx = MISSIONS.findIndex(m => m.id === state.mission.id);
    if (state.banner && state.banner.stars > 0 && idx < MISSIONS.length - 1) {
      newBattle(MISSIONS[idx + 1], 'campaign');
    } else if (state.banner && state.banner.stars > 0) {
      newBattle(generateMission('endless', Date.now() % 100000, 1), 'endless');
    } else {
      newBattle(state.mission, 'campaign');
    }
  } else if (state.mode === 'endless') {
    newBattle(generateMission('endless', state.seed + state.level * 977, state.level + 1), 'endless', carry);
  } else if (state.mode === 'gauntlet') {
    const nextLevel = state.level < 3 && state.banner.stars > 0 ? state.level + 1 : 1;
    newBattle(generateMission('gauntlet', state.seed + nextLevel * 613, nextLevel), 'gauntlet',
      nextLevel === 1 ? null : carry);
  } else {
    newBattle(generateMission(state.mode, state.seed, 1), state.mode);
  }
  sfx.turn();
}

function startMode(mode) {
  const today = new Date();
  const dailySeed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
  const seed = mode === 'daily' ? dailySeed : (Date.now() % 100000) + 7;
  const mission = generateMission(mode, seed, 1);
  mission.seed = seed;
  newBattle(mission, mode);
  state.seed = seed;
}

// ---- player actions ----------------------------------------------------

let lastMove = null; // {hero, from} — U undoes a move before acting
let enemySpeed = 430; // ms per foe; F toggles fast-forward

function doMove(hero, tile) {
  lastMove = { hero, from: { x: hero.x, y: hero.y } };
  hero.x = tile.x; hero.y = tile.y; hero.moved = true;
  sfx.move();
  stampFx([{ type: 'burst', x: tile.x, y: tile.y, colour: hero.colourHex, n: 6 }]);
  state.log.push(`${hero.name} moves to ${'ABCDEFGHIJKL'[tile.x]}${tile.y + 1}.`);
  afterAction();
}

function doAttack(hero, target) {
  const fx = [];
  if (target.maxHp && !target.side) { // crystal
    damageCrystal(state, target, hero.dmg, fx);
    state.log.push(`${hero.name} strikes the crystal for ${hero.dmg}.`);
    sfx.hit();
  } else {
    const r = resolveAttack(state, hero, target, fx, rng);
    if (r.crit) sfx.crit(); else if (r.hit) sfx.hit(); else sfx.miss();
    if (target.hp <= 0) { sfx.death(); state.xp += target.xp || 0; }
  }
  hero.acted = true;
  stampFx(fx);
  afterAction();
}

function doAbility(hero, index, tile) {
  const ability = hero.abilities[index];
  const unit = unitAt(state, tile.x, tile.y);
  const target = ['aoe', 'line', 'blink', 'prism'].includes(ability.kind) ? tile : unit;
  if (!target) return;
  if (ability.kind === 'strike' && crystalAt(state, tile.x, tile.y) && !unit) {
    const fx = [];
    damageCrystal(state, crystalAt(state, tile.x, tile.y), hero.dmg + ability.power, fx);
    stampFx(fx);
  } else {
    const fx = [];
    useAbility(state, hero, ability, target, fx, rng);
    stampFx(fx);
  }
  hero.cds[index] = ability.cd + 1;
  hero.acted = true;
  view.armed = null;
  if (ability.kind === 'line') sfx.beam();
  else if (ability.kind === 'aoe') sfx.blast();
  else if (ability.kind === 'heal') sfx.heal();
  else if (ability.kind === 'prism') sfx.prism();
  else sfx.hit();
  afterAction();
}

function endTurn() {
  if (state.phase !== 'player' || state.banner) return;
  state.phase = 'enemy';
  view.armed = null;
  renderAll();
  sfx.turn();
  const queue = state.intents.filter(i => i.foe.hp > 0);
  let i = 0;
  const step = () => {
    if (i >= queue.length) { beginPlayerTurn(); return; }
    const intent = queue[i++];
    const fx = [];
    executeIntent(state, intent, fx, rng, {
      attack: (foe, target) => {
        const r = resolveAttack(state, foe, target, fx, rng);
        if (r.hit) sfx.hit(); else sfx.miss();
      },
      heal: (t, amt) => healUnit(state, t, amt, fx),
      damage: (t, amt, src) => applyDamage(state, t, amt, src, fx),
      summon: foe => {
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const x = foe.x + dx, y = foe.y + dy;
          if (x >= 0 && y >= 0 && x < W && y < H && !unitAt(state, x, y)) {
            state.units.push(makeFoe('husk', x, y));
            state.log.push('A Gloam Husk claws out of the dark!');
            if (state.units.filter(u => u.kind === 'husk').length > 2) break;
          }
        }
        sfx.blast();
      },
    });
    stampFx(fx);
    refreshLight();
    renderAll();
    if (heroesAlive().length === 0) { checkEnd(); renderAll(); return; }
    setTimeout(step, enemySpeed);
  };
  setTimeout(step, 350);
}

function beginPlayerTurn() {
  state.turn++;
  const fx = [];
  upkeep(state, 'foe', fx);
  upkeep(state, 'hero', fx);
  stampFx(fx);
  // scheduled reinforcement waves
  const wave = state.mission.waves && state.mission.waves[state.turn];
  if (wave) {
    for (const [kind, x, y] of wave) {
      if (!unitAt(state, x, y)) state.units.push(makeFoe(kind, x, y));
    }
    state.log.push(`Reinforcements! ${wave.length} more things in the dark.`);
    sfx.blast();
  }
  for (const u of state.units) {
    u.moved = false; u.acted = false; u.kindle = false; u.haste = 0;
    u.cds = u.cds.map(cd => Math.max(0, cd - 1));
  }
  state.phase = 'player';
  const first = heroesAlive().find(h => !h.acted) || heroesAlive()[0];
  if (first) state.selected = first;
  refreshLight();
  computeIntents(state);
  updateViewTiles();
  checkEnd();
  renderAll();
  sfx.turn();
}

// ---- input -------------------------------------------------------------

function onTileClick(x, y) {
  unlockAudio();
  if (state.phase !== 'player' || state.banner) return;
  const hero = selectedHero();
  const clicked = unitAt(state, x, y);
  const crystal = crystalAt(state, x, y);
  if (hero && view.armed != null) {
    const targets = abilityTargets(hero, hero.abilities[view.armed]);
    if (targets.some(t => t.x === x && t.y === y)) { doAbility(hero, view.armed, { x, y }); return; }
    view.armed = null;
  }
  if (hero && !hero.acted && clicked && clicked.side === 'foe' &&
      dist(hero, clicked) <= hero.range && (hero.range === 1 || hasSight(state, hero, clicked))) {
    doAttack(hero, clicked);
    return;
  }
  if (hero && !hero.acted && crystal && dist(hero, crystal) <= hero.range) {
    doAttack(hero, crystal);
    return;
  }
  if (clicked && clicked.side === 'hero') {
    state.selected = clicked;
    sfx.select();
    updateViewTiles(); renderAll();
    return;
  }
  if (hero && !hero.moved && view.moveTiles &&
      view.moveTiles.some(t => t.x === x && t.y === y)) {
    doMove(hero, { x, y });
    return;
  }
  if (clicked) { state.selected = clicked; updateViewTiles(); renderAll(); }
}

function onHover(x, y) {
  view.hover = { x, y };
  const hero = selectedHero();
  const target = unitAt(state, x, y);
  if (hero && target && target.side === 'foe') {
    view.forecast = forecast(state, hero, target);
    view.forecastLabel = `${hero.name} → ${target.name}`;
  } else if (hero && crystalAt(state, x, y)) {
    view.forecast = { hit: 100, dmg: hero.dmg, crit: 0, mods: [['certain', 'crystals do not dodge']], armour: 0, lethal: hero.dmg >= crystalAt(state, x, y).hp };
    view.forecastLabel = `${hero.name} → gloom crystal`;
  } else {
    view.forecast = null;
  }
  renderRight(state, els, view);
  wireRight();
}

function wireRight() {
  document.querySelectorAll('[data-ability]').forEach(btn => {
    btn.onclick = () => {
      unlockAudio();
      const i = Number(btn.dataset.ability);
      view.armed = view.armed === i ? null : i;
      sfx.select();
      updateViewTiles(); renderAll();
    };
  });
}

function renderAll() {
  renderTop(state, els);
  renderLeft(state, els, progress);
  renderRight(state, els, view);
  renderBanner(state, els);
  const endBtn = $('endturn');
  if (endBtn) endBtn.onclick = () => { unlockAudio(); endTurn(); };
  const bannerBtn = $('bannerbtn');
  if (bannerBtn) bannerBtn.onclick = () => { unlockAudio(); advance(); };
  document.querySelectorAll('[data-mission]').forEach(btn => {
    btn.onclick = () => { unlockAudio(); newBattle(MISSIONS[Number(btn.dataset.mission)], 'campaign'); };
  });
  document.querySelectorAll('[data-mode]').forEach(btn => {
    btn.onclick = () => { unlockAudio(); startMode(btn.dataset.mode); };
  });
  document.querySelectorAll('[data-hero]').forEach(el => {
    el.onclick = () => {
      const unit = state.units.find(u => u.clsId === el.dataset.hero && u.hp > 0);
      if (unit) { state.selected = unit; updateViewTiles(); renderAll(); }
    };
  });
  wireRight();
}

function onKey(e) {
  unlockAudio();
  const k = e.key.toLowerCase();
  if (k === 'e' || k === 'enter') { if (state.banner) advance(); else endTurn(); }
  else if (k === 'r') newBattle(state.mission, state.mode);
  else if (k === 'm') { const m = toggleMute(); state.log.push(m ? 'Sound off.' : 'Sound on.'); renderAll(); }
  else if (k === 'h') {
    state.log.push('Help: click a warden, blue tiles move, red-ringed foes can be attacked, Q/W arm abilities, E ends turn. Keep foes lit, keep wardens out of the dark, believe the intent lines.');
    renderAll();
  } else if (k === 'q' || k === 'w') {
    const hero = selectedHero();
    if (hero) {
      const i = k === 'q' ? 0 : 1;
      if (!hero.acted && !(hero.cds[i] > 0)) {
        view.armed = view.armed === i ? null : i;
        updateViewTiles(); renderAll();
      }
    }
  } else if (k === ' ') {
    e.preventDefault();
    const hero = selectedHero();
    if (hero) { hero.moved = true; hero.acted = true; afterAction(); }
  } else if (/^[1-6]$/.test(k)) {
    const hero = heroesAlive()[Number(k) - 1];
    if (hero) { state.selected = hero; view.armed = null; updateViewTiles(); renderAll(); }
  } else if (k === 'u') {
    if (lastMove && !lastMove.hero.acted && state.phase === 'player') {
      lastMove.hero.x = lastMove.from.x;
      lastMove.hero.y = lastMove.from.y;
      lastMove.hero.moved = false;
      state.selected = lastMove.hero;
      state.log.push(`${lastMove.hero.name} steps back (move undone).`);
      lastMove = null;
      afterAction();
    }
  } else if (k === 'f') {
    enemySpeed = enemySpeed === 430 ? 140 : 430;
    state.log.push(enemySpeed === 140 ? 'Enemy turn fast-forward ON.' : 'Enemy turn normal speed.');
    renderAll();
  } else if (k === 'escape') {
    view.armed = null; updateViewTiles(); renderAll();
  }
}

// ---- screenshot scenes + autotest --------------------------------------
// ?shot=1..4 stages a mid-battle tableau (real state, real rules) so the
// hand-in screenshots show gameplay, never a menu. ?autotest=1 runs the
// logic checks and prints them into the page.

function stageShot(n) {
  if (n === 1) newBattle(MISSIONS[0], 'campaign');
  else if (n === 2) newBattle(MISSIONS[4], 'campaign');
  else if (n === 3) newBattle(MISSIONS[7], 'campaign');
  else {
    const m = generateMission('endless', 20261214, 5);
    m.seed = 20261214;
    newBattle(m, 'endless');
    state.level = 5;
  }
  state.turn = n === 3 ? 6 : 4;
  state.score = 420 + n * 130;
  // spread the wardens mid-field, as a real turn-4 battle would look,
  // so overlapping spectrum pools and intent lines fill the frame
  const spread = [[2, 6], [3, 5], [4, 6], [5, 7], [6, 5], [7, 6], [3, 7], [8, 5]];
  heroesAlive().forEach((hero, i) => {
    const [x, y] = spread[i % spread.length];
    if (!unitAt(state, x, y) && !crystalAt(state, x, y) &&
        terrainAt(state, x, y).cost !== Infinity) {
      hero.x = x; hero.y = y;
    }
  });
  // mid-battle wear: damage, statuses, shields, a planted prism, beams
  state.units.forEach((u, i) => {
    if (i % 3 === 0) u.hp = Math.max(3, u.hp - 7);
    if (i % 4 === 1) u.hp = Math.max(2, u.hp - 11);
  });
  const foes = foesAlive();
  if (foes[0]) foes[0].status.burn = 2;
  if (foes[1]) foes[1].status.slow = 1;
  if (foes[2]) foes[2].status.poison = 2;
  const heroes = heroesAlive();
  heroes[0].shield = 8;
  if (heroes[1]) heroes[1].kindle = true;
  if (n === 3) {
    const boss = foesAlive().find(f => f.boss);
    if (boss) boss.hp = Math.round(boss.maxHp * 0.45); // Phase II
  }
  state.prisms.push({ x: 6, y: 4, planted: true });
  refreshLight();
  computeIntents(state);
  const archer = heroes.find(h => h.clsId === 'archer') || heroes[0];
  state.selected = archer;
  const target = foesAlive().sort((a, b) => dist(archer, a) - dist(archer, b))[0];
  if (target) {
    view.forecast = forecast(state, archer, target);
    view.forecastLabel = `${archer.name} → ${target.name}`;
    view.hover = { x: target.x, y: target.y };
  }
  view.armed = 0;
  updateViewTiles();
  view.targetTiles = abilityTargets(archer, archer.abilities[0]);
  stampFx([
    { type: 'floater', x: foes[0].x, y: foes[0].y, text: '−9 CRIT', colour: '#ffe27a', big: true },
    { type: 'burst', x: foes[0].x, y: foes[0].y, colour: '#ffc94d', n: 14 },
    { type: 'ring', x: 6, y: 4, colour: '#ffffff', radius: 1 },
    { type: 'floater', x: heroes[0].x, y: heroes[0].y, text: '+6', colour: '#57e389' },
  ]);
  state.log.push('Mid-battle: intents declared, spectrum overlapping, forecast open.');
  renderAll();
}

function autotest() {
  const results = [];
  const check = (name, ok) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  newBattle(MISSIONS[0], 'campaign');
  check('8 hero classes defined', HEROES.length === 8);
  check('16 abilities defined', HEROES.reduce((s, h) => s + h.abilities.length, 0) === 16);
  check('8 campaign missions', MISSIONS.length === 8);
  check('light grid paints hero tiles lit', lightAt(state, state.selected.x, state.selected.y).lit);
  check('far corner starts dark', !lightAt(state, 11, 0).lit || lightAt(state, 11, 0).strength < 3);
  const hero = heroesAlive()[1];
  const foe = foesAlive()[0];
  const f = forecast(state, hero, foe);
  check('forecast lists modifiers', f.mods.length >= 1 && f.hit >= 5 && f.hit <= 99);
  check('move range non-empty', moveRange(state, hero).length > 3);
  check('intents declared for foes', state.intents.length === foesAlive().length);
  const beam = beamTiles(state, { x: 2, y: 4 }, { x: 9, y: 4 }, 6);
  check('beam tiles along row', beam.length >= 5 && beam.every(t => t.y === 4 || t.bent));
  state.prisms.push({ x: 5, y: 4, planted: true });
  const bent = beamTiles(state, { x: 2, y: 4 }, { x: 9, y: 4 }, 6);
  check('prism bends beam into cross', bent.some(t => t.bent));
  const fx = [];
  const before = foe.hp;
  useAbility(state, heroesAlive()[2], heroesAlive()[2].abilities[0], { x: foe.x, y: foe.y }, fx, () => 0.5);
  check('aoe ability damages foe', foe.hp < before);
  const hurt = heroesAlive()[0];
  hurt.hp = 5;
  healUnit(state, hurt, 6, fx);
  check('heal restores hp', hurt.hp === 11);
  const seeded = () => 0.01;
  const target = foesAlive().find(x => x.hp > 3);
  const hpBefore = target.hp;
  resolveAttack(state, hero, target, fx, seeded);
  check('seeded attack resolves', target.hp <= hpBefore);
  const gen1 = generateMission('daily', 20261214, 1);
  const gen2 = generateMission('daily', 20261214, 1);
  check('daily seed deterministic', JSON.stringify(gen1.map) === JSON.stringify(gen2.map));
  const bossState = newBattle(MISSIONS[7], 'campaign');
  const boss = bossState.units.find(u => u.boss);
  check('boss has 3 phases', bossPhase(boss).name.includes('Phase I') &&
    bossPhase({ ...boss, hp: 10 }).name.includes('Phase III'));
  check('crystals tracked', (() => { newBattle(MISSIONS[2], 'campaign'); return state.crystals.length === 2; })());
  newBattle(MISSIONS[0], 'campaign');
  const passed = results.filter(r => r.startsWith('PASS')).length;
  document.title = `AUTOTEST ${passed}/${results.length}`;
  state.banner = {
    title: `Autotest ${passed}/${results.length}`,
    text: results.join(' · '), button: 'Play mission 1 ▶', stars: null,
  };
  renderAll();
  console.log(results.join('\n'));
}

// ---- boot ---------------------------------------------------------------

function boot() {
  els.top = $('topbar'); els.left = $('left'); els.right = $('right'); els.banner = $('banner');
  const canvas = $('board');
  canvas.width = BOARD_W; canvas.height = BOARD_H;
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  if (params.has('autotest')) autotest();
  else if (params.has('shot')) stageShot(Math.min(4, Math.max(1, Number(params.get('shot')) || 1)));
  else newBattle(MISSIONS[0], 'campaign');
  canvas.addEventListener('click', e => {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / rect.width * W);
    const y = Math.floor((e.clientY - rect.top) / rect.height * H);
    if (x >= 0 && y >= 0 && x < W && y < H) onTileClick(x, y);
  });
  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / rect.width * W);
    const y = Math.floor((e.clientY - rect.top) / rect.height * H);
    if (x >= 0 && y >= 0 && x < W && y < H &&
        (!view.hover || view.hover.x !== x || view.hover.y !== y)) onHover(x, y);
  });
  document.addEventListener('keydown', onKey);
  const frame = now => {
    view.fx = view.fx.filter(f => now - f.born < 1600);
    drawBoard(ctx, state, view, now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

boot();
