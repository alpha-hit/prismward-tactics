// PRISMWARD TACTICS — synthesized WebAudio, no audio files, fully offline.
// Every sound is a tiny oscillator envelope; M mutes, and the first click
// or keypress unlocks the context (browser autoplay rules).

let ctx = null;
let muted = false;

export function unlockAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.06),
  move: () => tone(330, 0.12, 'sine', 0.07, 440),
  hit: () => { tone(180, 0.16, 'square', 0.10, 70); tone(90, 0.2, 'sine', 0.14, 45); },
  crit: () => { tone(880, 0.18, 'sawtooth', 0.10, 220); tone(1320, 0.22, 'triangle', 0.08, null, 0.05); },
  miss: () => tone(500, 0.14, 'sine', 0.06, 240),
  heal: () => { tone(523, 0.18, 'sine', 0.08); tone(784, 0.24, 'sine', 0.08, null, 0.09); },
  beam: () => tone(1200, 0.35, 'sawtooth', 0.07, 180),
  blast: () => { tone(120, 0.4, 'square', 0.14, 40); tone(60, 0.5, 'sine', 0.16, 30); },
  prism: () => { tone(1046, 0.2, 'triangle', 0.08); tone(1568, 0.3, 'triangle', 0.07, null, 0.07); },
  death: () => tone(392, 0.4, 'triangle', 0.10, 98),
  turn: () => tone(440, 0.1, 'triangle', 0.06, 587),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, null, i * 0.16)),
};
