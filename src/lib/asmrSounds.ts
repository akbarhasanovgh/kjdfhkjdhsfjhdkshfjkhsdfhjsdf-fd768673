// Lightweight, asset-free "ASMR" sounds for the memory match game.
// Uses Web Audio API to synthesize gentle, non-disturbing tones + an ambient
// pad. Nothing is preloaded until the user explicitly enables sound (some
// browsers also require a user gesture before AudioContext can resume).

let ctx: AudioContext | null = null;
let ambientNodes: { src: AudioBufferSourceNode; gain: GainNode } | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;
  const AC = (window.AudioContext || (window as any).webkitAudioContext) as
    | typeof AudioContext
    | undefined;
  if (!AC) return null;
  try {
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

async function ensureRunning() {
  const c = getCtx();
  if (!c) return null;
  if (c.state === "suspended") {
    try {
      await c.resume();
    } catch {
      /* ignore */
    }
  }
  return c;
}

/* ─── one-shot UI sounds ───────────────────────────────────────── */

function playTone(freq: number, duration = 0.18, type: OscillatorType = "sine", gain = 0.06) {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, c.currentTime);
  g.gain.linearRampToValueAtTime(gain, c.currentTime + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration);
  osc.connect(g).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + duration + 0.02);
}

export function playMatchChime() {
  ensureRunning();
  // Soft major third → fifth
  playTone(880, 0.22, "sine", 0.05);
  setTimeout(() => playTone(1318, 0.28, "sine", 0.045), 90);
}

export function playWrongTap() {
  ensureRunning();
  playTone(220, 0.16, "sine", 0.035);
}

export function playRoundUp() {
  ensureRunning();
  playTone(523, 0.18, "sine", 0.05);
  setTimeout(() => playTone(659, 0.18, "sine", 0.05), 110);
  setTimeout(() => playTone(784, 0.32, "sine", 0.05), 220);
}

/* ─── ambient loop (filtered pink-ish noise + slow pad) ───────── */

function buildNoiseBuffer(c: AudioContext, seconds = 6): AudioBuffer {
  const len = c.sampleRate * seconds;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  // Pink-ish noise via Voss-McCartney approximation (cheap)
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.96300 * b1 + white * 0.2965164;
    b2 = 0.57000 * b2 + white * 1.0526913;
    data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.18;
  }
  return buf;
}

export async function startAmbient() {
  const c = await ensureRunning();
  if (!c || ambientNodes) return;
  const src = c.createBufferSource();
  src.buffer = buildNoiseBuffer(c, 6);
  src.loop = true;

  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 600;
  lp.Q.value = 0.4;

  const gain = c.createGain();
  gain.gain.value = 0;
  src.connect(lp).connect(gain).connect(c.destination);
  src.start();

  // Fade in slowly
  gain.gain.linearRampToValueAtTime(0.05, c.currentTime + 1.4);
  ambientNodes = { src, gain };
}

export function stopAmbient() {
  const c = getCtx();
  if (!c || !ambientNodes) return;
  const { src, gain } = ambientNodes;
  ambientNodes = null;
  try {
    gain.gain.cancelScheduledValues(c.currentTime);
    gain.gain.linearRampToValueAtTime(0, c.currentTime + 0.6);
    setTimeout(() => {
      try { src.stop(); } catch { /* ignore */ }
    }, 700);
  } catch {
    /* ignore */
  }
}
