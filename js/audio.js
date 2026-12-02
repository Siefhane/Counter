/**
 * Tiny synthesized sound effects (Web Audio API, no audio files).
 * The AudioContext is only created after a user gesture, and the
 * on/off preference is remembered in localStorage.
 */

const STORAGE_KEY = 'icr-sound';

let ctx = null;
let master = null;
let enabled = readPreference();
let lastTick = 0;

function readPreference() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

function getContext() {
  if (!enabled) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(c, { freq, type = 'sine', start, duration, peak, endFreq }) {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export const sound = {
  get enabled() {
    return enabled;
  },

  setEnabled(value) {
    enabled = Boolean(value);
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
    } catch {
      /* storage unavailable (private mode) — ignore */
    }
    if (enabled) getContext();
  },

  /** Call from a click/keyboard handler so browsers allow audio. */
  unlock() {
    getContext();
  },

  tick() {
    const c = getContext();
    if (!c) return;
    const now = performance.now();
    if (now - lastTick < 28) return; // avoid a buzz at top speed
    lastTick = now;
    tone(c, { freq: 2100, endFreq: 950, type: 'triangle', start: c.currentTime, duration: 0.045, peak: 0.09 });
  },

  win() {
    const c = getContext();
    if (!c) return;
    const t = c.currentTime + 0.02;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      tone(c, { freq, start: t + i * 0.09, duration: 0.9 - i * 0.08, peak: 0.12 });
      tone(c, { freq: freq * 2, start: t + i * 0.09, duration: 0.35, peak: 0.025, type: 'triangle' });
    });
  },

  soft() {
    const c = getContext();
    if (!c) return;
    tone(c, { freq: 660, endFreq: 440, start: c.currentTime, duration: 0.28, peak: 0.07 });
  },
};
