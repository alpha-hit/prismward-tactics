// PRISMWARD TACTICS — side panels: roster of all eight wardens, mission
// and mode lists, selected-unit card with ability buttons, the forecast
// readout, telegraphed intent list, turn-order rail and battle log.
// The panels are deliberately information-dense: breadth you can see.

import { HEROES, SPECTRUM } from './data-heroes.js';
import { MISSIONS, MODES } from './data-missions.js';
import { WEATHER, bossPhase } from './data-enemies.js';
import { lightAt } from './engine-board.js';

const esc = s => String(s).replace(/[&<>"]/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function renderTop(state, els) {
  const objective = {
    rout: 'Rout every foe',
    crystals: `Shatter the crystals (${state.crystals.filter(c => c.hp > 0).length} left)`,
    survive: `Survive to turn ${state.mission.survive} (now ${state.turn})`,
    boss: 'Kill the Eclipse Abbot',
  }[state.mission.objective];
  els.top.innerHTML = `
    <div class="title">△ PRISMWARD <span>TACTICS</span></div>
    <div class="topstat"><b>${esc(state.mission.name)}</b><small>${esc(state.mission.intro)}</small></div>
    <div class="topstat">Turn <b>${state.turn}</b><small>par ${state.mission.par}</small></div>
    <div class="topstat">Objective<small>${esc(objective)}</small></div>
    <div class="topstat">${esc(WEATHER[state.weather].name)}<small>${esc(WEATHER[state.weather].rule)}</small></div>
    <div class="topstat">Score <b>${state.score}</b><small>${'★'.repeat(state.stars)}${'☆'.repeat(3 - state.stars)} · XP ${state.xp}</small></div>
    <button id="endturn" class="bigbtn" ${state.phase !== 'player' ? 'disabled' : ''}>
      ${state.phase === 'player' ? 'End Turn (E) ▶' : 'Enemy turn…'}</button>`;
}

export function renderLeft(state, els, progress) {
  const deployed = new Set(state.units.filter(u => u.side === 'hero').map(u => u.clsId));
  const roster = HEROES.map(h => {
    const unit = state.units.find(u => u.clsId === h.id);
    const spec = SPECTRUM[h.colour];
    return `<div class="roster ${deployed.has(h.id) ? 'in' : 'bench'}" data-hero="${h.id}"
        style="border-left:4px solid ${spec.hex}">
      <span class="glyph" style="color:${spec.hex}">${h.glyph}</span>
      <div><b>${h.name}</b> <small>${h.cls}</small>
      <small>${spec.name} light · ${h.abilities.map(a => a.name).join(' / ')}</small></div>
      <span class="rhp">${unit ? `${Math.max(0, unit.hp)}/${unit.maxHp}` : 'bench'}</span>
    </div>`;
  }).join('');
  const missions = MISSIONS.map((m, i) => `
    <button class="mission ${state.mission.id === m.id ? 'on' : ''}" data-mission="${i}">
      ${esc(m.name)} <small>${m.objective}${progress[m.id] ? ' · ' + '★'.repeat(progress[m.id]) : ''}</small>
    </button>`).join('');
  const modes = MODES.filter(m => m.id !== 'campaign').map(m => `
    <button class="mission mode ${state.mode === m.id ? 'on' : ''}" data-mode="${m.id}">
      ${m.name} <small>${m.text}</small></button>`).join('');
  els.left.innerHTML = `
    <h3>Wardens of the Spectrum — 8 classes, 16 abilities</h3>${roster}
    <h3>Campaign — 8 missions</h3>${missions}
    <h3>More ways to play</h3>${modes}
    <div class="legend">
      <b>Light is the weapon.</b> Foes in light: +10 hit, can be critted.
      Foes in dark: −20 hit, +2 damage to you.<br>
      <span style="color:#ff5a3c">■ red burns</span>
      <span style="color:#4db8ff">■ blue slows</span>
      <span style="color:#ffc94d">■ gold mends</span>
      <span style="color:#b07dff">■ violet strips armour</span>
      <span style="color:#57e389">■ green cleanses</span>
      <span style="color:#fff">■ white is all</span><br>
      Prisms △ bend beams into crosses. Dashed red = telegraphed intent.
    </div>`;
}

export function renderRight(state, els, view) {
  const u = state.selected;
  let card = '<div class="card dim">Click a warden to command them. Keys 1–6 select, Q/W abilities, E ends the turn, H help, M mute, R restart.</div>';
  if (u) {
    const light = lightAt(state, u.x, u.y);
    const abilities = u.side === 'hero' ? u.abilities.map((a, i) => {
      const cd = u.cds[i] || 0;
      const armed = view.armed === i;
      return `<button class="ability ${armed ? 'armed' : ''}" data-ability="${i}"
          ${cd > 0 || u.acted || state.phase !== 'player' ? 'disabled' : ''}>
        <b>${i === 0 ? 'Q' : 'W'} · ${a.name}</b>${cd > 0 ? ` <em>cd ${cd}</em>` : ''}
        <small>${a.text}</small></button>`;
    }).join('') : '';
    const status = Object.entries(u.status).filter(([, v]) => v > 0)
      .map(([k, v]) => `${k} ${v}`).join(' · ') || 'none';
    card = `<div class="card" style="border-top:4px solid ${u.side === 'hero' ? u.colourHex : '#ff5a3c'}">
      <div class="cardhead"><span class="bigglyph">${u.glyph}</span>
        <div><b>${esc(u.name)}</b> — ${esc(u.cls || u.trait || '')}
        <small>${u.side === 'hero' ? esc(u.weapon) : esc(u.trait || '')}</small></div></div>
      <div class="stats">
        <span>HP <b>${Math.max(0, u.hp)}/${u.maxHp}</b>${u.shield ? ` +${u.shield} shield` : ''}</span>
        <span>Move <b>${u.move}</b></span><span>Range <b>${u.range}</b></span>
        <span>Damage <b>${u.dmg}</b></span><span>Hit <b>${u.hit}%</b></span>
        <span>Armour <b>${u.armour || 0}</b></span>
        ${u.side === 'hero' ? `<span>Light <b>${u.light}</b> ${SPECTRUM[u.colour].name}</span>` : ''}
        <span>Standing in <b>${light.lit ? light.colours.join(' + ') + ' light' : 'darkness'}</b></span>
        <span>Status <b>${status}</b></span>
        ${u.boss ? `<span class="bossphase">${bossPhase(u).name}<small>${bossPhase(u).text}</small></span>` : ''}
      </div>${abilities}
      ${u.side === 'hero' ? `<div class="hint">${u.moved ? 'Moved ✓' : 'Can move'} · ${u.acted ? 'Acted ✓' : 'Can act'} — move and act in any order.</div>` : ''}
    </div>`;
  }
  let forecastHtml = '';
  if (view.forecast) {
    const f = view.forecast;
    forecastHtml = `<div class="card forecast">
      <h4>⚔ Forecast — ${esc(view.forecastLabel)}</h4>
      <div class="fbig">${f.hit}% to hit · ${f.dmg} damage · ${f.crit}% crit${f.lethal ? ' · <b class="lethal">LETHAL</b>' : ''}</div>
      ${f.mods.map(([m, why]) => `<div class="mod"><b>${esc(m)}</b> ${esc(why)}</div>`).join('')}
      ${f.armour ? `<div class="mod"><b>−${f.armour}</b> armour</div>` : ''}
    </div>`;
  }
  const intents = state.intents.filter(i => i.foe.hp > 0).map(i =>
    `<div class="intent ${i.kind}">${esc(i.text)}</div>`).join('');
  const rail = [...state.units].filter(x => x.hp > 0)
    .sort((a, b) => (a.side === b.side ? b.move - a.move : a.side === 'hero' ? -1 : 1))
    .map(x => `<span class="railunit ${x.side} ${state.selected === x ? 'sel' : ''}"
        title="${esc(x.name)} ${Math.max(0, x.hp)}/${x.maxHp}">${x.glyph}<small>${Math.max(0, x.hp)}</small></span>`)
    .join('');
  const log = state.log.slice(-9).map(l => `<div>${esc(l)}</div>`).join('');
  els.right.innerHTML = `
    <div class="rail"><h4>Turn order</h4>${rail}</div>
    ${card}${forecastHtml}
    <div class="card"><h4>⚠ Telegraphed intents — the enemy has declared</h4>
      ${intents || '<div class="dim">No foes remain.</div>'}</div>
    <div class="card log"><h4>Battle log</h4>${log}</div>
    <div class="hintbar">${esc(state.mission.hint)}</div>`;
}

export function renderBanner(state, els) {
  if (!state.banner) { els.banner.style.display = 'none'; return; }
  els.banner.style.display = 'flex';
  els.banner.innerHTML = `<div class="bannerbox">
    <h1>${esc(state.banner.title)}</h1>
    <p>${esc(state.banner.text)}</p>
    ${state.banner.stars != null ? `<div class="stars">${'★'.repeat(state.banner.stars)}${'☆'.repeat(3 - state.banner.stars)}</div>` : ''}
    <button id="bannerbtn" class="bigbtn">${esc(state.banner.button)}</button>
    <small>Score ${state.score} · Turn ${state.turn} · XP earned ${state.xp}</small>
  </div>`;
}
