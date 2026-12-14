# PRISMWARD TACTICS — Light, Bent to War △

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/alpha-hit/prismward-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/alpha-hit/prismward-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Eight wardens. Nine kinds of thing in the dark. One spectrum of
captured dawn, and prisms that bend it around corners.** Foes caught
in your light are +10 to hit and can be critted; foes in darkness are
−20 to hit and strike harder. Every enemy telegraphs its intent —
dashed red line, named target, predicted damage — before you commit.

![Mission 5, the Prism Gardens, mid-battle](screenshots/2-prism-gardens.jpg)

## The spectrum is the weapon system

Each warden shines a colour, and colours stack where pools overlap:

- **Ember Red** burns foes standing in it, and ignites oil slicks
- **Glacier Blue** slows foes (−move, −hit)
- **Dawn Gold** mends allies and wraps them in shield
- **Umbral Violet** strips all armour off foes inside it
- **Verdant Green** cleanses poison and slow
- **Prism White** counts as every colour at once

Standing prisms — and ones Odile plants mid-battle — **bend beams
into crosses** and stretch a neighbouring warden's light into a long
cross. Positioning *is* the damage formula.

## What's inside

- **8 hero classes, 16 abilities** — Prism Warden (Dawn Bulwark,
  Refraction Shove), Longbow of Hours (Ember Volley, Flare Arrow),
  Pyre Adept (Solar Burst, Kindle), Dawn Mender (Mend, Verdant
  Blessing), Umbral Shade (Shadowstep, Eclipse Venom), Causeway
  Lancer (Piercing Line, Rally Charge), Glacier Cantor (Deep Freeze,
  Whiteout), Prismwright (Plant Prism, Spectrum Lance) — cooldowns,
  statuses, shields, flanking.
- **9 enemy kinds + a 3-phase boss** — Gloam Husks, Night Hounds that
  hunt your darkest hero, poison Spitters, armoured Dusk Brutes,
  Acolytes that mend their wounded, wall-phasing Pale Wraiths, Gloom
  Archers that snipe your brightest hero, Ember Mites that explode,
  Obsidian Sentinels — and **the Eclipse Abbot**: telegraphed 3×3
  slam, then a summoned choir, then a full-row eclipse beam.
- **8 campaign missions** (The Drowned Steps → Eclipse of the Abbot)
  with four objective types — rout, shatter the gloom crystals,
  survive the waves, kill the boss — plus **Skirmish, Daily Seed,
  Endless Waves (boss every fifth) and a 3-floor Gauntlet** with
  wounds carrying over. Party XP, levels, stars, par turns, score.
- **Weather that changes the plan** — fog shrinks every light, rain
  halves burn, aurora raises crits, ashfall stretches red light and
  starves gold.
- **Real tactics, honestly forecast** — terrain (pine cover, high
  ground, black water, oil, shrines, braziers, prisms, rubble),
  line of sight, flanking, and a **combat forecast that spells out
  every hit modifier**, so a miss always tells you why.
- Turn-order rail, telegraphed-intent list, battle log, damage
  floaters, blast rings, beams, synthesized WebAudio sound, keyboard
  + mouse + touch, undo-move, fast-forward enemy turns, zero
  dependencies, fully offline. **First screen is the battle — no menu.**

![The Eclipse Abbot, phase II](screenshots/3-eclipse-abbot.jpg)

## How to play

1. Click a warden (or `1`–`6`). Blue tiles are their move;
   red-ringed foes are in range. Hover a foe for the full forecast.
2. Move and act in any order, once each per turn. Abilities on
   `Q`/`W` or the panel buttons; click a highlighted tile to fire.
3. Keep foes lit, keep wardens out of the dark, overlap colours,
   bend beams through prisms, believe the intent lines — then `E`
   to end the turn.

Controls: mouse/touch · `1`–`6` warden · `Q`/`W` abilities ·
`E` end turn · `Space` wait · `U` undo move · `F` fast enemy turn ·
`H` help · `M` mute · `R` restart.

## Run it

```sh
node serve.ts
# open http://localhost:8131
```

Or open `game/index.html` in a browser. Headless logic checks:
`game/index.html?autotest=1` (16 tests). Screenshot scenes:
`?shot=1` … `?shot=4`.

## Source layout

- `game/js/data-heroes.js` — 8 classes, 16 abilities, the spectrum
- `game/js/data-enemies.js` — 9 enemy kinds, boss phases, terrain, weather
- `game/js/data-missions.js` — 8 campaign maps + seeded battlefield generator
- `game/js/engine-board.js` — movement, line of sight, light grid, beams
- `game/js/engine-combat.js` — forecast, attacks, abilities, upkeep
- `game/js/ai-foes.js` — hunting rules and telegraphed intents
- `game/js/render-board.js` — canvas battlefield, light pools, intent lines
- `game/js/render-panels.js` — roster, missions, forecast, intent list, log
- `game/js/audio-synth.js` — synthesized sound, no audio files
- `game/js/main-game.js` — state machine, input, modes, progression
- `main.ts` — hand-in entrypoint (copies game/ + screenshots/, writes dossier.json)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

Original code, art, names and sounds, written for this competition.
MIT licensed.
