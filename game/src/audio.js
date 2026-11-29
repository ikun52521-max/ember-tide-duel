// Ember & Tide — Lantern Duel: synthesized sound effects.
//
// No audio files ship with the game: every sound is a small WebAudio
// patch (oscillator sweeps and filtered noise) built at run time, so the
// game loads nothing over the network and stays silent until the player
// first presses a key or clicks, which is when browsers allow sound.
// In a headless browser with no audio device every call is a safe no-op.

let ctx = null;
let muted = false;

function audio() {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

// A short burst of white noise through a low-pass filter: the thump of a hit.
function thump(ac, when, freq, dur, gain) {
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, when);
  g.gain.exponentialRampToValueAtTime(0.001, when + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(when);
}

// A sine that slides from one pitch to another: bells, jumps, K.O. booms.
function sweep(ac, when, from, to, dur, gain, type = 'sine') {
  const osc = ac.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, when);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), when + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, when);
  g.gain.exponentialRampToValueAtTime(0.001, when + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(when);
  osc.stop(when + dur + 0.02);
}

export function sfxPunch(heavy) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  thump(ac, t, heavy ? 700 : 1200, heavy ? 0.16 : 0.09, heavy ? 0.5 : 0.32);
  sweep(ac, t, heavy ? 160 : 220, 55, heavy ? 0.18 : 0.1, 0.35, 'triangle');
}

export function sfxBlock() {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  sweep(ac, t, 2400, 1800, 0.05, 0.14, 'square');
  thump(ac, t, 2600, 0.05, 0.12);
}

export function sfxJump() {
  const ac = audio();
  if (!ac) return;
  sweep(ac, ac.currentTime, 280, 620, 0.12, 0.1, 'sine');
}

export function sfxBell() {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  sweep(ac, t, 1244, 1244, 0.5, 0.22);
  sweep(ac, t, 1866, 1866, 0.35, 0.1);
}

export function sfxCount() {
  const ac = audio();
  if (!ac) return;
  sweep(ac, ac.currentTime, 880, 880, 0.09, 0.14, 'square');
}

export function sfxKo() {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  thump(ac, t, 320, 0.7, 0.6);
  sweep(ac, t, 220, 38, 0.7, 0.4, 'sawtooth');
  sweep(ac, t + 0.08, 1244, 1244, 0.4, 0.16);
}

export function sfxWin() {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  [523, 659, 784, 1046].forEach((f, i) => sweep(ac, t + i * 0.11, f, f, 0.22, 0.16, 'triangle'));
}
