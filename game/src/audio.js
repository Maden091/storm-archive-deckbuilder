// Procedural WebAudio bleeps — no audio assets. Created lazily on first user gesture.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur = 0.12, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator(); const gain = c.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
export const sfx = {
  playCard: () => tone(520, 0.1, 'triangle', 0.1, 780),
  hit: () => { tone(180, 0.14, 'square', 0.1, 70); tone(90, 0.18, 'sine', 0.14, 45); },
  block: () => tone(320, 0.1, 'triangle', 0.1, 240),
  hurt: () => tone(140, 0.2, 'sawtooth', 0.1, 80),
  draw: () => tone(700, 0.06, 'sine', 0.05, 900),
  gold: () => { tone(990, 0.08, 'sine', 0.08); tone(1320, 0.12, 'sine', 0.08, null, 0.07); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.12)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, null, i * 0.16)),
  thunder: () => { tone(60, 0.5, 'sawtooth', 0.07, 35); tone(1200, 0.08, 'square', 0.03, 300); },
  select: () => tone(440, 0.06, 'sine', 0.06, 560),
};
