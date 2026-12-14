// PRISMWARD TACTICS — board geometry: distances, movement ranges with
// terrain costs, line of sight, and the light grid that is the whole game.

import { TERRAIN } from './data-enemies.js';

export const W = 12, H = 9;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

export function terrainAt(state, x, y) {
  return TERRAIN[state.map[y][x]] || TERRAIN['.'];
}
export function unitAt(state, x, y) {
  return state.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}
export function crystalAt(state, x, y) {
  return state.crystals.find(c => c.hp > 0 && c.x === x && c.y === y) || null;
}

// Dijkstra over terrain costs. `phases` (wraiths) ignores terrain and
// units; everyone else pays the tile cost and cannot end on a unit.
export function moveRange(state, unit) {
  const budget = unit.move + (unit.haste || 0) - (unit.status.slow ? 2 : 0);
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [[unit.x, unit.y, 0]];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (queue.length) {
    queue.sort((a, b) => a[2] - b[2]);
    const [x, y, spent] = queue.shift();
    if (spent > best.get(key(x, y))) continue;
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      if (!inBoard(nx, ny)) continue;
      const t = terrainAt(state, nx, ny);
      let cost = unit.phases ? 1 : t.cost;
      if (!isFinite(cost)) continue;
      if (crystalAt(state, nx, ny)) continue;
      const occ = unitAt(state, nx, ny);
      if (occ && occ !== unit && !unit.phases) cost += 2; // squeeze past, never stop
      const total = spent + cost;
      if (total > budget) continue;
      if (best.has(key(nx, ny)) && best.get(key(nx, ny)) <= total) continue;
      best.set(key(nx, ny), total);
      queue.push([nx, ny, total]);
    }
  }
  const tiles = [];
  for (const [k, spent] of best) {
    const [x, y] = k.split(',').map(Number);
    if (x === unit.x && y === unit.y) continue;
    if (unitAt(state, x, y)) continue;
    tiles.push({ x, y, spent });
  }
  return tiles;
}

// Bresenham line of sight: pines and walls block, the endpoints never do.
export function hasSight(state, a, b) {
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - x), dy = Math.abs(b.y - y);
  const sx = x < b.x ? 1 : -1, sy = y < b.y ? 1 : -1;
  let err = dx - dy, guard = 0;
  while (!(x === b.x && y === b.y) && guard++ < 40) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (x === b.x && y === b.y) break;
    const ch = state.map[y][x];
    if (ch === 'T' || ch === '#') return false;
  }
  return true;
}

// The light grid: for every tile, which colours reach it and how strongly.
// Heroes shine their spectrum, braziers shine red, shrines gold, and any
// beam (ability line, boss eclipse) is painted in by the caller. Prisms
// bend light: a hero beside a prism also shines a cross through it.
export function computeLight(state) {
  const light = new Map(); // key -> Map(colour -> strength)
  const paint = (x, y, colour, strength) => {
    if (!inBoard(x, y) || strength <= 0) return;
    const k = key(x, y);
    if (!light.has(k)) light.set(k, new Map());
    const m = light.get(k);
    m.set(colour, Math.max(m.get(colour) || 0, strength));
    if (colour === 'white') {
      for (const c of ['red', 'blue', 'gold', 'violet', 'green']) {
        m.set(c, Math.max(m.get(c) || 0, strength - 1));
      }
    }
  };
  const fog = state.weather === 'fog' ? 1 : 0;
  const disc = (cx, cy, radius, colour) => {
    for (let y = cy - radius; y <= cy + radius; y++) {
      for (let x = cx - radius; x <= cx + radius; x++) {
        const d = Math.abs(x - cx) + Math.abs(y - cy);
        if (d <= radius) paint(x, y, colour, radius + 1 - d);
      }
    }
  };
  for (const u of state.units) {
    if (u.hp <= 0 || u.side !== 'hero') continue;
    let radius = u.light + (u.kindle ? 1 : 0) - fog;
    if (state.map[u.y][u.x] === 'S') radius += 1;
    if (state.weather === 'ash' && u.colour === 'red') radius += 1;
    if (state.weather === 'ash' && u.colour === 'gold') radius -= 1;
    disc(u.x, u.y, Math.max(1, radius), u.colour);
    // A prism beside a hero bends their light into a long cross.
    for (const p of state.prisms) {
      if (cheb(u, p) <= 1) {
        for (let i = -4; i <= 4; i++) {
          paint(p.x + i, p.y, u.colour, 3 - Math.floor(Math.abs(i) / 2));
          paint(p.x, p.y + i, u.colour, 3 - Math.floor(Math.abs(i) / 2));
        }
      }
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = TERRAIN[state.map[y][x]];
      if (t && t.light) disc(x, y, Math.max(1, t.light - fog), t.colour);
    }
  }
  for (const beam of state.beams || []) {
    for (const tile of beam.tiles) paint(tile.x, tile.y, beam.colour, 4);
  }
  return light;
}

export function lightAt(state, x, y) {
  const m = state.light.get(key(x, y));
  if (!m || m.size === 0) return { lit: false, colours: [], strength: 0, strongest: null };
  let strength = 0, strongest = null;
  for (const [colour, s] of m) {
    if (s > strength) { strength = s; strongest = colour; }
  }
  return { lit: strength >= 2, colours: [...m.keys()], strength, strongest };
}

export const inColour = (state, unit, colour) =>
  lightAt(state, unit.x, unit.y).colours.includes(colour);

// Tiles a line ability would strike from `from` toward `toward`, bending
// into a cross at every prism it crosses. This is Odile's whole job.
export function beamTiles(state, from, toward, range) {
  const dx = Math.sign(toward.x - from.x), dy = Math.sign(toward.y - from.y);
  if (dx !== 0 && dy !== 0) return [];
  const tiles = [];
  let x = from.x, y = from.y;
  for (let i = 0; i < range; i++) {
    x += dx; y += dy;
    if (!inBoard(x, y)) break;
    tiles.push({ x, y });
    if (state.map[y][x] === '#' && !crystalAt(state, x, y)) break;
    if (state.prisms.some(p => p.x === x && p.y === y)) {
      for (let j = -3; j <= 3; j++) {
        if (j === 0) continue;
        const bx = dx !== 0 ? x : x + j, by = dx !== 0 ? y + j : y;
        if (inBoard(bx, by)) tiles.push({ x: bx, y: by, bent: true });
      }
    }
  }
  return tiles;
}

export function aoeTiles(cx, cy, radius) {
  const tiles = [];
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      if (inBoard(x, y)) tiles.push({ x, y });
    }
  }
  return tiles;
}
