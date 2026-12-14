// PRISMWARD TACTICS — combat: the forecast that spells out every modifier
// (so a miss always tells you why), damage, statuses, abilities, upkeep.

import { dist, cheb, terrainAt, lightAt, inColour, beamTiles, aoeTiles, unitAt, crystalAt } from './engine-board.js';

// Full hit/damage forecast for attacker -> defender. Every modifier is
// listed with its reason; the panel renders this verbatim.
export function forecast(state, attacker, defender, bonusDmg = 0) {
  const mods = [];
  let hit = attacker.hit;
  let dmg = attacker.dmg + bonusDmg + (attacker.kindle ? 3 : 0);
  let crit = 10;
  const defLight = lightAt(state, defender.x, defender.y);
  const atkLight = lightAt(state, attacker.x, attacker.y);
  if (attacker.side === 'hero') {
    if (defLight.lit) { hit += 10; crit += 15; mods.push(['+10 hit, +15 crit', `foe caught in ${defLight.strongest} light`]); }
    else { hit -= 20; mods.push(['−20 hit', 'foe stands in darkness']); }
    if (inColour(state, defender, 'violet') && defender.armour > 0) {
      mods.push(['armour 0', 'violet light unravels armour']);
    }
  } else {
    if (!atkLight.lit) { dmg += 2; mods.push(['+2 dmg', 'attacker strikes from darkness']); }
    if (defLight.lit) { hit -= 10; mods.push(['−10 hit', 'target stands in protective light']); }
  }
  if (state.map[attacker.y][attacker.x] === '^') { hit += 15; mods.push(['+15 hit', 'high ground']); }
  const cover = terrainAt(state, defender.x, defender.y).cover;
  if (cover && dist(attacker, defender) > 1) { hit -= cover; mods.push([`−${cover} hit`, terrainAt(state, defender.x, defender.y).rule]); }
  if (state.weather === 'fog' && dist(attacker, defender) > 1) { hit -= 10; mods.push(['−10 hit', 'ground fog']); }
  if (state.weather === 'aurora') { crit += 15; mods.push(['+15 crit', 'aurora']); }
  if (attacker.status.slow) { hit -= 10; mods.push(['−10 hit', 'slowed by blue light']); }
  // Flanking: an ally of the attacker beside the defender.
  const flank = state.units.some(u => u.hp > 0 && u.side === attacker.side &&
    u !== attacker && cheb(u, defender) === 1);
  if (flank) { hit += 15; dmg += 2; mods.push(['+15 hit, +2 dmg', 'flanked by an ally']); }
  let armour = defender.armour || 0;
  if (inColour(state, defender, 'violet')) armour = 0;
  const net = Math.max(1, dmg - armour);
  return {
    hit: Math.max(5, Math.min(99, hit)), dmg: net, rawDmg: dmg,
    armour, crit: Math.min(75, crit), mods,
    lethal: net >= defender.hp + (defender.shield || 0),
  };
}

export function applyDamage(state, target, amount, source, fx) {
  let left = amount;
  if (target.shield > 0) {
    const soaked = Math.min(target.shield, left);
    target.shield -= soaked; left -= soaked;
    if (soaked) fx.push({ type: 'floater', x: target.x, y: target.y, text: `shield −${soaked}`, colour: '#ffc94d' });
  }
  target.hp -= left;
  fx.push({ type: 'floater', x: target.x, y: target.y, text: `−${left}`, colour: target.side === 'hero' ? '#ff8a7a' : '#ffe27a', big: left >= 9 });
  fx.push({ type: 'burst', x: target.x, y: target.y, colour: target.side === 'hero' ? '#ff5a3c' : '#ffc94d', n: 10 });
  if (target.hp <= 0 && !target.dead) {
    target.dead = true;
    fx.push({ type: 'floater', x: target.x, y: target.y, text: '✦', colour: '#ffffff', big: true });
    state.log.push(`${target.name} falls${source ? ' to ' + source : ''}.`);
    if (target.explodes) {
      for (const u of state.units) {
        if (u.hp > 0 && u.side === 'hero' && cheb(u, target) === 1) {
          state.log.push(`The mite bursts — ${u.name} takes ${target.explodes}.`);
          applyDamage(state, u, target.explodes, 'ember mite', fx);
        }
      }
    }
    if (target.side === 'foe') state.score += 40 + (target.xp || 0);
  }
  return left;
}

export function healUnit(state, target, amount, fx) {
  const real = Math.min(amount, target.maxHp - target.hp);
  target.hp += real;
  if (real > 0) fx.push({ type: 'floater', x: target.x, y: target.y, text: `+${real}`, colour: '#57e389' });
  return real;
}

// Resolve one attack roll. `rng` is injectable so autotest is exact.
export function resolveAttack(state, attacker, defender, fx, rng, bonusDmg = 0, ignoreArmour = false) {
  const f = forecast(state, attacker, defender, bonusDmg);
  const roll = Math.floor(rng() * 100);
  if (roll >= f.hit) {
    fx.push({ type: 'floater', x: defender.x, y: defender.y, text: 'MISS', colour: '#9fb4d8' });
    state.log.push(`${attacker.name} misses ${defender.name} (${f.hit}% — rolled ${roll}).`);
    return { hit: false, forecast: f };
  }
  const crit = rng() * 100 < f.crit;
  let dmg = ignoreArmour ? f.rawDmg : f.dmg;
  if (crit) dmg = Math.round(dmg * 1.6);
  applyDamage(state, defender, dmg, attacker.name, fx);
  state.log.push(`${attacker.name} ${crit ? 'CRITS ' : 'hits '}${defender.name} for ${dmg}.`);
  if (attacker.status && defender.hp > 0 && attacker.inflicts) {
    defender.status[attacker.inflicts] = 2;
    state.log.push(`${defender.name} is ${attacker.inflicts}ed.`);
  }
  return { hit: true, crit, dmg, forecast: f };
}

// Use an ability. `target` is a unit or a tile {x,y}. Returns true if spent.
export function useAbility(state, hero, ability, target, fx, rng) {
  const foesIn = tiles => state.units.filter(u => u.hp > 0 && u.side === 'foe' &&
    tiles.some(t => t.x === u.x && t.y === u.y));
  switch (ability.kind) {
    case 'strike': {
      const r = resolveAttack(state, hero, target, fx, rng, ability.power);
      if (r.hit && ability.status && target.hp > 0) target.status[ability.status] = 2;
      return true;
    }
    case 'aoe': {
      const tiles = aoeTiles(target.x, target.y, ability.radius || 1);
      fx.push({ type: 'ring', x: target.x, y: target.y, colour: hero.colourHex, radius: ability.radius || 1 });
      for (const foe of foesIn(tiles)) {
        applyDamage(state, foe, ability.power, ability.name, fx);
        if (ability.status && foe.hp > 0) foe.status[ability.status] = 2;
      }
      const c = crystalAt(state, target.x, target.y);
      if (c) damageCrystal(state, c, ability.power, fx);
      state.log.push(`${hero.name} unleashes ${ability.name}.`);
      return true;
    }
    case 'line': {
      const tiles = beamTiles(state, hero, target, ability.range);
      state.beams.push({ tiles, colour: hero.colour, until: state.turn + 1 });
      fx.push({ type: 'beam', tiles, colour: hero.colourHex });
      for (const foe of foesIn(tiles)) {
        applyDamage(state, foe, Math.max(1, ability.power - (ability.id === 'spectrum' ? 0 : foe.armour || 0)), ability.name, fx);
      }
      for (const t of tiles) {
        const c = crystalAt(state, t.x, t.y);
        if (c) damageCrystal(state, c, ability.power, fx);
      }
      state.log.push(`${hero.name} fires ${ability.name} — ${tiles.length} tiles lit.`);
      return true;
    }
    case 'heal': {
      healUnit(state, target, ability.power, fx);
      target.status.poison = 0;
      if (ability.splash) {
        target.shield = (target.shield || 0) + 4;
        for (const u of state.units) {
          if (u.hp > 0 && u.side === 'hero' && u !== target && cheb(u, target) === 1) {
            healUnit(state, u, ability.power, fx);
          }
        }
      }
      state.log.push(`${hero.name} mends ${target.name}.`);
      return true;
    }
    case 'buff': {
      if (ability.id === 'bulwark') target.shield = (target.shield || 0) + ability.power;
      if (ability.id === 'kindle') target.kindle = true;
      if (ability.id === 'rally') { target.haste = (target.haste || 0) + 2; target.acted = false; target.moved = false; }
      fx.push({ type: 'floater', x: target.x, y: target.y, text: ability.name, colour: '#ffc94d' });
      state.log.push(`${hero.name}: ${ability.name} on ${target.name}.`);
      return true;
    }
    case 'push': {
      const dx = Math.sign(target.x - hero.x), dy = Math.sign(target.y - hero.y);
      let nx = target.x, ny = target.y, moved = 0;
      for (let i = 0; i < 2; i++) {
        const tx = nx + dx, ty = ny + dy;
        if (tx < 0 || ty < 0 || tx > 11 || ty > 8) break;
        if (terrainAt(state, tx, ty).cost === Infinity || unitAt(state, tx, ty)) break;
        nx = tx; ny = ty; moved++;
      }
      target.x = nx; target.y = ny;
      const extra = moved < 2 ? 3 : 0;
      applyDamage(state, target, ability.power + extra, ability.name, fx);
      state.log.push(`${hero.name} shoves ${target.name}${extra ? ' into the scenery (+3)' : ''}.`);
      return true;
    }
    case 'blink': {
      fx.push({ type: 'burst', x: hero.x, y: hero.y, colour: '#b07dff', n: 14 });
      hero.x = target.x; hero.y = target.y;
      fx.push({ type: 'burst', x: hero.x, y: hero.y, colour: '#b07dff', n: 14 });
      state.log.push(`${hero.name} steps through shadow.`);
      return true;
    }
    case 'prism': {
      state.prisms.push({ x: target.x, y: target.y, planted: true });
      fx.push({ type: 'floater', x: target.x, y: target.y, text: '△ prism', colour: '#ffffff' });
      state.log.push(`${hero.name} plants a prism — beams will bend here.`);
      return true;
    }
    default:
      return false;
  }
}

export function damageCrystal(state, crystal, amount, fx) {
  crystal.hp -= amount;
  fx.push({ type: 'floater', x: crystal.x, y: crystal.y, text: `−${amount}`, colour: '#b07dff', big: true });
  if (crystal.hp <= 0) {
    state.score += 150;
    state.log.push('A gloom crystal shatters — dawn rushes in!');
    fx.push({ type: 'ring', x: crystal.x, y: crystal.y, colour: '#ffffff', radius: 2 });
  }
}

// Start-of-turn upkeep: spectrum rules, statuses, shrine mending, oil.
export function upkeep(state, side, fx) {
  for (const u of state.units) {
    if (u.hp <= 0 || u.side !== side) continue;
    const colours = lightAt(state, u.x, u.y).colours;
    if (u.side === 'foe') {
      if (colours.includes('red')) {
        const burn = state.weather === 'rain' ? 1 : 2;
        applyDamage(state, u, burn, 'red light', fx);
        state.log.push(`${u.name} burns in red light (−${burn}).`);
      }
      if (colours.includes('blue')) u.status.slow = Math.max(u.status.slow || 0, 1);
      if (state.map[u.y][u.x] === 'o' && colours.includes('red')) {
        applyDamage(state, u, 4, 'ignited oil', fx);
        state.log.push(`Oil ignites under ${u.name} (−4).`);
      }
    } else {
      if (colours.includes('gold')) {
        healUnit(state, u, 2, fx);
        u.shield = Math.max(u.shield || 0, 3);
      }
      if (colours.includes('green')) { u.status.poison = 0; u.status.slow = 0; }
      if (state.map[u.y][u.x] === 'S') healUnit(state, u, 3, fx);
    }
    if (u.hp <= 0) continue;
    if (u.status.burn) {
      const inWater = state.map[u.y][u.x] === '~';
      if (inWater) { u.status.burn = 0; state.log.push(`${u.name} douses the flames in black water.`); }
      else { applyDamage(state, u, 3, 'burning', fx); u.status.burn--; }
    }
    if (u.hp > 0 && u.status.poison) { applyDamage(state, u, 3, 'poison', fx); u.status.poison--; }
    if (u.status.slow) u.status.slow--;
    if (u.status.stun) u.status.stun--;
  }
}
