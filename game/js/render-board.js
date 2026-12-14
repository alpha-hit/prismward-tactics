// PRISMWARD TACTICS — canvas battlefield. Everything is drawn in code:
// flagstone courts, pine stands, black water, spectrum light pools that
// bleed across tiles, dashed red intent lines, and unit tokens with
// class glyphs, health bars, status pips and shield arcs.

import { W, H, key, lightAt } from './engine-board.js';
import { SPECTRUM } from './data-heroes.js';

export const TILE = 64;
export const BOARD_W = W * TILE, BOARD_H = H * TILE;

const TERRAIN_PAINT = {
  '.': ['#2e3350', '#343a5c'], ',': ['#274435', '#2e4f3d'],
  'T': ['#1d3328', '#23402f'], '^': ['#4a4038', '#574a3e'],
  '~': ['#12283f', '#17334f'], 'o': ['#3a2c1c', '#46351f'],
  'S': ['#4d4020', '#5c4c24'], 'B': ['#40301e', '#4d3a22'],
  'P': ['#2c3550', '#333e5e'], 'C': ['#241a38', '#2c2044'],
  '#': ['#3a3a46', '#444452'], 'r': ['#3d3a44', '#474350'],
};

function tileBase(ctx, state, x, y, now) {
  const ch = state.map[y][x];
  const [a, b] = TERRAIN_PAINT[ch] || TERRAIN_PAINT['.'];
  const px = x * TILE, py = y * TILE;
  ctx.fillStyle = (x + y) % 2 ? a : b;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(10,12,24,0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  const cx = px + TILE / 2, cy = py + TILE / 2;
  if (ch === 'T') { // pine stand: layered triangles
    for (const [ox, oy, s] of [[-14, 8, 20], [12, 10, 17], [0, -8, 24]]) {
      ctx.fillStyle = '#2f6b45';
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + oy - s);
      ctx.lineTo(cx + ox - s * 0.55, cy + oy + s * 0.6);
      ctx.lineTo(cx + ox + s * 0.55, cy + oy + s * 0.6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a3220';
      ctx.fillRect(cx + ox - 2, cy + oy + s * 0.6, 4, 6);
    }
  } else if (ch === '~') { // black water with moving glints
    ctx.strokeStyle = 'rgba(120,190,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 18 + Math.sin(now / 700 + x + i) * 2;
      ctx.beginPath();
      ctx.moveTo(px + 8, wy);
      ctx.quadraticCurveTo(cx, wy - 5, px + TILE - 8, wy);
      ctx.stroke();
    }
  } else if (ch === '^') { // high ground chevrons
    ctx.strokeStyle = 'rgba(255,220,160,0.5)';
    ctx.lineWidth = 3;
    for (const oy of [-8, 6]) {
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + oy + 8);
      ctx.lineTo(cx, cy + oy - 6);
      ctx.lineTo(cx + 16, cy + oy + 8);
      ctx.stroke();
    }
  } else if (ch === '#') { // ruined wall bricks
    ctx.fillStyle = '#55555f';
    ctx.fillRect(px + 4, py + 8, TILE - 8, TILE - 16);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(px + 4, py + 8 + i * 12); ctx.lineTo(px + TILE - 4, py + 8 + i * 12); ctx.stroke();
    }
    ctx.fillStyle = '#6a6a76';
    ctx.fillRect(px + 4, py + 8, TILE - 8, 5);
  } else if (ch === 'r') { // rubble
    ctx.fillStyle = '#5d5866';
    for (const [ox, oy, r] of [[-14, 10, 9], [8, 14, 11], [14, -8, 7], [-6, -12, 8]]) {
      ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (ch === 'o') { // oil slick sheen
    const g = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, 30);
    g.addColorStop(0, 'rgba(176,125,255,0.55)');
    g.addColorStop(0.5, 'rgba(77,184,255,0.30)');
    g.addColorStop(1, 'rgba(20,16,8,0.15)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx, cy, 27, 20, 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (ch === 'S') { // dawn shrine: sun disc on a plinth
    ctx.fillStyle = '#8a6d2a';
    ctx.fillRect(cx - 18, cy + 8, 36, 10);
    const g = ctx.createRadialGradient(cx, cy - 6, 2, cx, cy - 6, 20);
    g.addColorStop(0, '#fff6d8'); g.addColorStop(1, 'rgba(255,201,77,0.15)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy - 6, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffc94d';
    ctx.beginPath(); ctx.arc(cx, cy - 6, 10, 0, Math.PI * 2); ctx.fill();
  } else if (ch === 'B') { // brazier flame
    ctx.fillStyle = '#6a4a26';
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy + 4); ctx.lineTo(cx + 14, cy + 4);
    ctx.lineTo(cx + 6, cy + 18); ctx.lineTo(cx - 6, cy + 18);
    ctx.closePath(); ctx.fill();
    const flick = Math.sin(now / 130 + x * 3 + y) * 3;
    const g = ctx.createRadialGradient(cx, cy - 8, 2, cx, cy - 8, 22);
    g.addColorStop(0, '#fff3cf'); g.addColorStop(0.45, '#ff9a3c');
    g.addColorStop(1, 'rgba(255,90,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy + 4);
    ctx.quadraticCurveTo(cx + flick, cy - 26, cx + 11, cy + 4);
    ctx.closePath(); ctx.fill();
  }
}

function drawPrism(ctx, x, y, now, planted) {
  const cx = x * TILE + TILE / 2, cy = y * TILE + TILE / 2;
  const g = ctx.createLinearGradient(cx - 16, cy + 18, cx + 16, cy - 20);
  g.addColorStop(0, 'rgba(77,184,255,0.85)');
  g.addColorStop(0.5, 'rgba(244,247,255,0.95)');
  g.addColorStop(1, 'rgba(255,90,60,0.85)');
  ctx.fillStyle = g;
  ctx.strokeStyle = planted ? '#ffffff' : 'rgba(255,255,255,0.65)';
  ctx.lineWidth = planted ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 22);
  ctx.lineTo(cx - 17, cy + 18);
  ctx.lineTo(cx + 17, cy + 18);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.moveTo(cx, cy - 22); ctx.lineTo(cx, cy + 18); ctx.stroke();
  const sparkle = 0.5 + 0.5 * Math.sin(now / 300 + x + y * 2);
  ctx.fillStyle = `rgba(255,255,255,${0.35 + sparkle * 0.5})`;
  ctx.beginPath(); ctx.arc(cx, cy - 22, 3.5, 0, Math.PI * 2); ctx.fill();
}

function drawCrystal(ctx, c, now) {
  const cx = c.x * TILE + TILE / 2, cy = c.y * TILE + TILE / 2;
  const pulse = 1 + Math.sin(now / 420 + c.x) * 0.05;
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(pulse, pulse);
  const g = ctx.createLinearGradient(0, -30, 0, 26);
  g.addColorStop(0, '#d9c2ff'); g.addColorStop(0.5, '#7a4fd0'); g.addColorStop(1, '#2c1a4d');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#b07dff'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -32); ctx.lineTo(17, -6); ctx.lineTo(10, 26);
  ctx.lineTo(-10, 26); ctx.lineTo(-17, -6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(0, 26); ctx.stroke();
  ctx.restore();
  // crystal HP bar
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(c.x * TILE + 8, c.y * TILE + 4, TILE - 16, 7);
  ctx.fillStyle = '#b07dff';
  ctx.fillRect(c.x * TILE + 9, c.y * TILE + 5, (TILE - 18) * Math.max(0, c.hp / c.maxHp), 5);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(`◆ ${Math.max(0, c.hp)}`, cx, c.y * TILE + 22);
}

function drawUnit(ctx, state, u, now) {
  const cx = u.x * TILE + TILE / 2;
  const bob = u.hp > 0 ? Math.sin(now / 480 + u.x * 1.7 + u.y) * 1.6 : 0;
  const cy = u.y * TILE + TILE / 2 + bob;
  const hero = u.side === 'hero';
  const done = hero && u.acted && u.moved;
  ctx.save();
  if (u.hp <= 0) ctx.globalAlpha = 0.25;
  if (done) ctx.globalAlpha = 0.55;
  // ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(cx, u.y * TILE + TILE - 9, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
  // selection / target rings
  if (state.selected === u) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 27 + Math.sin(now / 200) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  if (hero && !done && state.phase === 'player') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(cx, cy, 25, now / 900, now / 900 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  // body: hooded token with spectrum trim
  const bodyR = u.boss ? 27 : 21;
  const g = ctx.createRadialGradient(cx - 7, cy - 10, 4, cx, cy, bodyR + 6);
  g.addColorStop(0, hero ? u.trim : '#8a8aa8');
  g.addColorStop(0.35, hero ? u.coat : u.body);
  g.addColorStop(1, hero ? '#1c2036' : '#10101c');
  ctx.fillStyle = g;
  ctx.strokeStyle = hero ? u.colourHex : '#ff5a3c';
  ctx.lineWidth = u.boss ? 3.5 : 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, bodyR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // hood / crown arc
  ctx.strokeStyle = hero ? u.colourHex : (u.eye || '#ffd94d');
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy - 2, bodyR - 6, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  // eyes for foes, glyph for everyone
  if (!hero) {
    ctx.fillStyle = u.eye || '#ffd94d';
    ctx.shadowColor = u.eye || '#ffd94d'; ctx.shadowBlur = 7;
    ctx.beginPath(); ctx.arc(cx - 7, cy - 6, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 7, cy - 6, 3, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${u.boss ? 26 : 20}px system-ui`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 4;
  ctx.fillText(u.glyph, cx, cy + (hero ? 1 : 9));
  ctx.shadowBlur = 0;
  // name tag
  ctx.font = 'bold 10px system-ui';
  const label = hero ? u.name : (u.boss ? 'ECLIPSE ABBOT' : u.name.replace('Gloam ', '').replace('Umbral ', ''));
  const tw = ctx.measureText(label).width + 8;
  ctx.fillStyle = 'rgba(8,10,20,0.72)';
  ctx.fillRect(cx - tw / 2, u.y * TILE + 1, tw, 13);
  ctx.fillStyle = hero ? '#ffe9b8' : '#ffb3a3';
  ctx.fillText(label, cx, u.y * TILE + 8);
  // HP bar + shield
  const bw = TILE - 14, bx = u.x * TILE + 7, by = u.y * TILE + TILE - 8;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(bx, by, bw, 6);
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = hero ? (frac > 0.35 ? '#57e389' : '#ff5a3c') : '#ff7a5c';
  ctx.fillRect(bx + 1, by + 1, (bw - 2) * frac, 4);
  if (u.shield > 0) {
    ctx.fillStyle = '#ffc94d';
    ctx.fillRect(bx + 1, by - 4, Math.min(bw - 2, u.shield * 3), 3);
  }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 9px system-ui';
  ctx.fillText(`${Math.max(0, u.hp)}/${u.maxHp}`, cx, by - 8);
  // status pips
  const pips = [];
  if (u.status.burn) pips.push(['♨', '#ff7a2f']);
  if (u.status.poison) pips.push(['☠', '#a6ff6e']);
  if (u.status.slow) pips.push(['❄', '#4db8ff']);
  if (u.status.stun) pips.push(['✦', '#ffffff']);
  pips.forEach(([glyph, colour], i) => {
    ctx.fillStyle = colour; ctx.font = 'bold 12px system-ui';
    ctx.fillText(glyph, u.x * TILE + 10 + i * 13, u.y * TILE + 24);
  });
  // lit / dark marker for foes: the core rule, always readable
  if (!hero && u.hp > 0) {
    const lit = lightAt(state, u.x, u.y).lit;
    ctx.font = 'bold 11px system-ui';
    ctx.fillStyle = lit ? '#ffe27a' : '#5a6a8a';
    ctx.fillText(lit ? '☀ LIT' : '☾ dark', cx, u.y * TILE + TILE - 20);
  }
  ctx.restore();
}

export function drawBoard(ctx, state, view, now) {
  ctx.clearRect(0, 0, BOARD_W, BOARD_H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) tileBase(ctx, state, x, y, now);
  // spectrum light pools (additive glow per colour)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [k, colours] of state.light) {
    const [x, y] = k.split(',').map(Number);
    for (const [colour, strength] of colours) {
      if (colour === 'white') continue;
      const spec = SPECTRUM[colour];
      if (!spec) continue;
      const alpha = Math.min(0.42, 0.10 * strength);
      const g = ctx.createRadialGradient(
        x * TILE + 32, y * TILE + 32, 4, x * TILE + 32, y * TILE + 32, 46);
      g.addColorStop(0, spec.soft + alpha + ')');
      g.addColorStop(1, spec.soft + '0)');
      ctx.fillStyle = g;
      ctx.fillRect(x * TILE - 14, y * TILE - 14, TILE + 28, TILE + 28);
    }
  }
  ctx.restore();
  // darkness vignette on unlit tiles so light reads as a weapon
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!lightAt(state, x, y).lit) {
        ctx.fillStyle = 'rgba(4,6,16,0.34)';
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      }
    }
  }
  for (const p of state.prisms) drawPrism(ctx, p.x, p.y, now, p.planted);
  for (const c of state.crystals) if (c.hp > 0) drawCrystal(ctx, c, now);
  // move / ability target highlights
  if (view.moveTiles) {
    for (const t of view.moveTiles) {
      ctx.fillStyle = 'rgba(77,184,255,0.30)';
      ctx.fillRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = 'rgba(160,220,255,0.8)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(t.x * TILE + 3.5, t.y * TILE + 3.5, TILE - 7, TILE - 7);
    }
  }
  if (view.targetTiles) {
    for (const t of view.targetTiles) {
      ctx.fillStyle = 'rgba(255,201,77,0.32)';
      ctx.fillRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = '#ffc94d'; ctx.lineWidth = 2;
      ctx.strokeRect(t.x * TILE + 3.5, t.y * TILE + 3.5, TILE - 7, TILE - 7);
    }
  }
  // telegraphed intents: dashed red lines + damage badges
  if (state.phase === 'player') {
    for (const intent of state.intents) {
      const foe = intent.foe;
      if (foe.hp <= 0) continue;
      const fx = foe.x * TILE + 32, fy = foe.y * TILE + 32;
      if (intent.kind === 'slam' && intent.target) {
        ctx.fillStyle = 'rgba(255,60,90,0.22)';
        ctx.strokeStyle = '#ff3c5a'; ctx.lineWidth = 2.5;
        const tx = (intent.target.x - 1) * TILE, ty = (intent.target.y - 1) * TILE;
        ctx.fillRect(tx, ty, TILE * 3, TILE * 3);
        ctx.strokeRect(tx + 1, ty + 1, TILE * 3 - 2, TILE * 3 - 2);
        ctx.fillStyle = '#ff8aa0'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('⚠ SLAM', intent.target.x * TILE + 32, ty + 16);
      }
      if (intent.kind === 'beam') {
        ctx.fillStyle = 'rgba(176,125,255,0.25)';
        if (intent.horizontal) ctx.fillRect(0, foe.y * TILE, BOARD_W, TILE);
        else ctx.fillRect(foe.x * TILE, 0, TILE, BOARD_H);
        ctx.fillStyle = '#d9c2ff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('⚠ ECLIPSE BEAM', BOARD_W / 2, intent.horizontal ? foe.y * TILE + 16 : 16);
      }
      if (!intent.target) continue;
      const tx = intent.target.x * TILE + 32, ty = intent.target.y * TILE + 32;
      ctx.strokeStyle = intent.kind === 'heal' ? 'rgba(87,227,137,0.85)' : 'rgba(255,60,60,0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -now / 60;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.setLineDash([]);
      if (intent.kind === 'attack') {
        const mx = (fx + tx) / 2, my = (fy + ty) / 2;
        ctx.fillStyle = 'rgba(120,10,20,0.9)';
        ctx.beginPath(); ctx.arc(mx, my, 13, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ff8a7a'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(String(intent.dmg), mx, my + 4);
      }
    }
  }
  // attackable foe rings for the selected hero
  if (view.attackable) {
    for (const u of view.attackable) {
      ctx.strokeStyle = '#ff3c3c'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(u.x * TILE + 32, u.y * TILE + 32, 28 + Math.sin(now / 180) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff3c3c'; ctx.font = 'bold 14px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('⚔', u.x * TILE + 32, u.y * TILE + 14);
    }
  }
  if (view.hover) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
    ctx.strokeRect(view.hover.x * TILE + 1.5, view.hover.y * TILE + 1.5, TILE - 3, TILE - 3);
  }
  const sorted = [...state.units].sort((a, b) => a.y - b.y);
  for (const u of sorted) if (u.hp > 0 || u.dead) drawUnit(ctx, state, u, now);
  drawFx(ctx, view.fx || [], now);
}

function drawFx(ctx, fx, now) {
  for (const f of fx) {
    const age = (now - f.born) / 1000;
    if (f.type === 'floater') {
      const rise = age * 42;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - age / 1.4);
      ctx.fillStyle = f.colour;
      ctx.font = `bold ${f.big ? 24 : 16}px system-ui`;
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 5;
      ctx.fillText(f.text, f.x * TILE + 32, f.y * TILE + 18 - rise);
      ctx.restore();
    } else if (f.type === 'burst') {
      for (let i = 0; i < (f.n || 10); i++) {
        const ang = (i / (f.n || 10)) * Math.PI * 2 + f.seed;
        const r = age * 90;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - age / 0.7);
        ctx.fillStyle = f.colour;
        ctx.beginPath();
        ctx.arc(f.x * TILE + 32 + Math.cos(ang) * r, f.y * TILE + 32 + Math.sin(ang) * r - age * 20,
          3.5 - age * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (f.type === 'ring') {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 0.9 - age);
      ctx.strokeStyle = f.colour; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(f.x * TILE + 32, f.y * TILE + 32, 12 + age * 130 * (f.radius || 1), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (f.type === 'beam') {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - age / 0.8);
      ctx.fillStyle = f.colour;
      for (const t of f.tiles) {
        ctx.globalAlpha = Math.max(0, 0.5 - age * 0.6);
        ctx.fillRect(t.x * TILE + 6, t.y * TILE + 6, TILE - 12, TILE - 12);
      }
      ctx.restore();
    }
  }
}
