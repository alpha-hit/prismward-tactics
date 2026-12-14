// PRISMWARD TACTICS — enemy brains and telegraphed intents.
// At the start of every player turn each foe declares exactly what it
// will do: where it will move, whom it will hit, for how much. The
// intent line never lies; moving the target or killing the foe is the
// counterplay, and that is the whole tactical puzzle.

import { dist, cheb, moveRange, hasSight, lightAt, unitAt } from './engine-board.js';
import { forecast } from './engine-combat.js';
import { bossPhase } from './data-enemies.js';

const heroes = state => state.units.filter(u => u.hp > 0 && u.side === 'hero');
const foes = state => state.units.filter(u => u.hp > 0 && u.side === 'foe');

// Pick a target by the foe's hunting rule (its `ai` trait).
export function pickTarget(state, foe) {
  const hs = heroes(state);
  if (!hs.length) return null;
  const by = fn => [...hs].sort((a, b) => fn(a) - fn(b))[0];
  switch (foe.ai) {
    case 'darkest': return by(h => lightAt(state, h.x, h.y).strength * 10 + dist(foe, h));
    case 'brightest': return by(h => -lightAt(state, h.x, h.y).strength * 10 + dist(foe, h));
    case 'weakest': return by(h => h.hp + dist(foe, h));
    case 'guard': return by(h => dist(foe, h)); // only engages what comes close
    default: return by(h => dist(foe, h));
  }
}

// Best tile this foe can reach to strike `target` (or get closer).
function planMove(state, foe, target) {
  const tiles = [{ x: foe.x, y: foe.y }, ...moveRange(state, foe)];
  let best = tiles[0], bestScore = -Infinity;
  for (const t of tiles) {
    const d = Math.abs(t.x - target.x) + Math.abs(t.y - target.y);
    let score = -d * 10;
    if (d <= foe.range && hasSight(state, t, target)) score += 100;
    if (foe.ai === 'kite' && d >= 2 && d <= foe.range) score += 40;
    if (foe.ai === 'kite' && d === 1) score -= 50;
    if (foe.ai === 'guard' && cheb(t, foe.home || foe) > 3) score -= 60;
    if (!lightAt(state, t.x, t.y).lit) score += 6; // foes prefer the dark
    if (score > bestScore) { bestScore = score; best = t; }
  }
  return best;
}

// Compute (and store) every foe's intent for the coming enemy turn.
export function computeIntents(state) {
  state.intents = [];
  for (const foe of foes(state)) {
    if (foe.status.stun) {
      state.intents.push({ foe, kind: 'stunned', text: `${foe.name}: frozen solid, skips its turn` });
      continue;
    }
    if (foe.ai === 'mender') {
      const wounded = foes(state).filter(f => f !== foe && f.hp < f.maxHp)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (wounded) {
        state.intents.push({
          foe, kind: 'heal', target: wounded, dest: planMove(state, foe, wounded),
          text: `${foe.name} will mend ${wounded.name} for ${foe.heals}`,
        });
        continue;
      }
    }
    if (foe.boss) {
      const phase = bossPhase(foe);
      foe.phaseName = phase.name;
      if (phase.name.startsWith('Phase III')) {
        const target = pickTarget(state, foe);
        const horizontal = Math.abs(target.x - foe.x) >= Math.abs(target.y - foe.y);
        state.intents.push({
          foe, kind: 'beam', target, horizontal, dest: { x: foe.x, y: foe.y },
          text: `ECLIPSE BEAM ${horizontal ? 'along row ' + (foe.y + 1) : 'down column ' + (foe.x + 1)} — break the line!`,
        });
        continue;
      }
      if (phase.name.startsWith('Phase II') && state.turn % 2 === 0) {
        state.intents.push({
          foe, kind: 'summon', dest: { x: foe.x, y: foe.y },
          text: 'The Abbot will summon two Gloam Husks',
        });
        continue;
      }
      const target = pickTarget(state, foe);
      const dest = planMove(state, foe, target);
      state.intents.push({
        foe, kind: 'slam', target, dest,
        text: `${foe.name} slams 3×3 around ${target.name} — step out of the ring`,
      });
      continue;
    }
    const target = pickTarget(state, foe);
    if (!target) continue;
    const dest = planMove(state, foe, target);
    const d = Math.abs(dest.x - target.x) + Math.abs(dest.y - target.y);
    const willHit = d <= foe.range && hasSight(state, dest, target);
    const f = willHit ? forecast(state, { ...foe, x: dest.x, y: dest.y }, target) : null;
    state.intents.push({
      foe, kind: willHit ? 'attack' : 'advance', target, dest,
      dmg: f ? f.dmg : 0, hit: f ? f.hit : 0,
      text: willHit
        ? `${foe.name} → ${target.name}: ${f.dmg} dmg at ${f.hit}%`
        : `${foe.name} advances on ${target.name}`,
    });
  }
  return state.intents;
}

export const intentFor = (state, foe) => state.intents.find(i => i.foe === foe);

// Execute one foe's declared intent. Returns a short log line; the
// caller supplies damage/heal callbacks so FX stay in one place.
export function executeIntent(state, intent, fx, rng, tools) {
  const { foe } = intent;
  if (foe.hp <= 0 || foe.status.stun) return;
  if (intent.dest && (intent.dest.x !== foe.x || intent.dest.y !== foe.y)) {
    if (!unitAt(state, intent.dest.x, intent.dest.y)) {
      foe.x = intent.dest.x; foe.y = intent.dest.y;
    }
  }
  switch (intent.kind) {
    case 'attack': {
      const t = intent.target;
      if (t.hp > 0 && dist(foe, t) <= foe.range && hasSight(state, foe, t)) {
        tools.attack(foe, t);
      } else {
        state.log.push(`${foe.name} lunges at empty air — ${t.name} slipped the intent.`);
      }
      break;
    }
    case 'heal': {
      const t = intent.target;
      if (t.hp > 0) { tools.heal(t, foe.heals); state.log.push(`${foe.name} mends ${t.name} for ${foe.heals}.`); }
      break;
    }
    case 'slam': {
      const c = intent.target;
      fx.push({ type: 'ring', x: c.x, y: c.y, colour: '#ff3c5a', radius: 1 });
      for (const h of heroes(state)) {
        if (cheb(h, c) <= 1) tools.damage(h, foe.dmg, 'the Abbot’s slam');
      }
      state.log.push('The Abbot slams the 3×3 ring!');
      break;
    }
    case 'summon': {
      tools.summon(foe);
      break;
    }
    case 'beam': {
      const tiles = [];
      for (let i = 0; i < 12; i++) {
        tiles.push(intent.horizontal ? { x: i, y: foe.y } : { x: foe.x, y: i });
      }
      const valid = tiles.filter(t => t.x < 12 && t.y < 9);
      state.beams.push({ tiles: valid, colour: 'violet', until: state.turn + 1 });
      fx.push({ type: 'beam', tiles: valid, colour: '#b07dff' });
      for (const h of heroes(state)) {
        if (valid.some(t => t.x === h.x && t.y === h.y)) tools.damage(h, foe.dmg, 'eclipse beam');
      }
      state.log.push('TOTAL ECLIPSE — the beam takes the whole line!');
      break;
    }
    default:
      break; // advance / stunned: movement was the action
  }
}
