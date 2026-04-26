/**
 * Persistent focus session store.
 *
 * Lives at module scope so state survives:
 *   - hiding/collapsing the overlay
 *   - switching questions (component remounts)
 *   - navigating between test runners
 *
 * The Pomodoro tick interval and the singleton <audio> element are owned here,
 * NOT by React components. Components subscribe for renders only.
 *
 * The singleton only resets when the user explicitly clicks Reset/Stop or
 * the timer naturally completes a phase.
 */

export type PomodoroPhase = "study" | "short-break" | "long-break";
export type AudioMode = "off" | "lofi" | "binaural";
export type BinauralPreset = "gamma" | "beta" | "alpha" | "theta";

/** Research-backed binaural beat presets (frequency *difference* between ears).
 *  Sources: Jirakittayakorn & Wongsawat 2017 (gamma 40Hz attention) +
 *  multiple meta-reviews on beta/alpha entrainment. */
export const BINAURAL_PRESETS: Record<BinauralPreset, { hz: number; carrier: number; label: string; desc: string }> = {
  gamma: { hz: 40, carrier: 250, label: "Gamma", desc: "Yuqori fokus, muammo yechish" },
  beta:  { hz: 18, carrier: 220, label: "Beta",  desc: "Aktiv konsentratsiya" },
  alpha: { hz: 10, carrier: 200, label: "Alpha", desc: "Tinch oqim (flow)" },
  theta: { hz: 6,  carrier: 180, label: "Theta", desc: "Chuqur ijodiy holat" },
};

/** Editable bounds — keep within human-comfort range. */
export const BINAURAL_BOUNDS = {
  carrierMin: 80,
  carrierMax: 500,
  beatMin: 1,
  beatMax: 50,
} as const;

/** Per-mode loudness compensation so the master slider feels equal across modes.
 *  Lofi streams already arrive near broadcast loudness (≈-14 LUFS), but pure
 *  sine binaural beats are perceptually quieter for the same linear gain.
 *  Tuned by ear; adjustable below if a user finds one harsh. */
export const MODE_GAIN = {
  lofi: 0.9,
  binaural: 0.55,
} as const;

export const PHASE_DURATIONS: Record<PomodoroPhase, number> = {
  "study": 25 * 60,
  "short-break": 5 * 60,
  "long-break": 15 * 60,
};

export const PHASE_LABELS: Record<PomodoroPhase, string> = {
  "study": "Fokus",
  "short-break": "Tanaffus",
  "long-break": "Uzun tanaffus",
};

/** Curated lo-fi only streams. No jazz, no other genres. */
export const LOFI_STREAMS = [
  "https://play.streamafrica.net/lofiradio",            // Lofi Girl
  "https://stream.zeno.fm/f3wvbbqmdg8uv",               // Box Lofi
  "https://streams.fluxfm.de/Chillhop/mp3-320/streams.fluxfm.de/", // Chillhop
];

const HEADPHONE_ACK_KEY = "edupath:focus:headphone-ack";

export interface FocusState {
  phase: PomodoroPhase;
  timeLeft: number;
  running: boolean;
  completed: number;
  completionEvent: { from: PomodoroPhase; to: PomodoroPhase; n: number } | null;

  audioMode: AudioMode;
  /** 0..1 master slider — same value in all modes. */
  volume: number;
  muted: boolean;

  lofiIndex: number;
  lofiLoading: boolean;
  lofiError: boolean;
  lofiPlaying: boolean;

  binauralPreset: BinauralPreset;
  /** Live, user-editable values — independent of presets after editing. */
  binauralCarrier: number;
  binauralBeat: number;

  /** True after the user has confirmed they will use headphones for binaural. */
  headphoneAck: boolean;
}

function readAck(): boolean {
  try { return localStorage.getItem(HEADPHONE_ACK_KEY) === "1"; } catch { return false; }
}

const initialState: FocusState = {
  phase: "study",
  timeLeft: PHASE_DURATIONS["study"],
  running: false,
  completed: 0,
  completionEvent: null,
  audioMode: "off",
  volume: 0.5,
  muted: false,
  lofiIndex: 0,
  lofiLoading: false,
  lofiError: false,
  lofiPlaying: false,
  binauralPreset: "gamma",
  binauralCarrier: BINAURAL_PRESETS.gamma.carrier,
  binauralBeat: BINAURAL_PRESETS.gamma.hz,
  headphoneAck: typeof window !== "undefined" ? readAck() : false,
};

let state: FocusState = { ...initialState };
const listeners = new Set<() => void>();

function emit() { listeners.forEach((l) => l()); }

export function getFocusState(): FocusState { return state; }

export function subscribeFocus(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

function set(patch: Partial<FocusState>) {
  state = { ...state, ...patch };
  emit();
}

/* ---------------------------- Pomodoro ---------------------------- */

let tickHandle: ReturnType<typeof setInterval> | null = null;

function startTicking() {
  if (tickHandle) return;
  tickHandle = setInterval(() => {
    if (!state.running) return;
    if (state.timeLeft <= 1) {
      const from = state.phase;
      let nextPhase: PomodoroPhase;
      let nextCompleted = state.completed;
      if (from === "study") {
        nextCompleted = state.completed + 1;
        nextPhase = nextCompleted % 4 === 0 ? "long-break" : "short-break";
      } else {
        nextPhase = "study";
      }
      set({
        running: false,
        phase: nextPhase,
        timeLeft: PHASE_DURATIONS[nextPhase],
        completed: nextCompleted,
        completionEvent: { from, to: nextPhase, n: nextCompleted },
      });
      playChime();
    } else {
      set({ timeLeft: state.timeLeft - 1 });
    }
  }, 1000);
}

function stopTicking() {
  if (tickHandle) { clearInterval(tickHandle); tickHandle = null; }
}

/* ------------------------------ Actions ------------------------------ */

const FADE_MS = 220;

function clamp(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)); }

export const focusActions = {
  setRunning(running: boolean) {
    set({ running });
    if (running) startTicking();
  },
  toggleRunning() { this.setRunning(!state.running); },
  switchPhase(p: PomodoroPhase) {
    set({ running: false, phase: p, timeLeft: PHASE_DURATIONS[p] });
  },
  resetTimer() {
    set({ running: false, timeLeft: PHASE_DURATIONS[state.phase] });
  },
  dismissCompletion() { set({ completionEvent: null }); },

  endSession() {
    stopTicking();
    // Hard stop on session end; no fade so audio definitely stops.
    stopLofi(true);
    stopBinaural(true);
    state = {
      ...initialState,
      // keep user's volume / mute / preset preferences across sessions
      volume: state.volume,
      muted: state.muted,
      binauralPreset: state.binauralPreset,
      binauralCarrier: state.binauralCarrier,
      binauralBeat: state.binauralBeat,
      headphoneAck: state.headphoneAck,
    };
    emit();
  },

  /* ----- Audio mode + transitions ----- */

  /** Switch audio modes with a short fade-out + fade-in to avoid clicks. */
  async setAudioMode(mode: AudioMode) {
    if (mode === state.audioMode) return;

    // Binaural requires the headphone acknowledgement gate; silently no-op
    // if not granted. The UI is responsible for showing the gate first.
    if (mode === "binaural" && !state.headphoneAck) {
      // Reflect the user's intent so the warning UI can render contextually.
      set({ audioMode: mode });
      return;
    }

    const prev = state.audioMode;
    set({ audioMode: mode });

    // Fade out the previous source
    if (prev === "lofi") await stopLofi(false);
    if (prev === "binaural") await stopBinaural(false);

    // Start the new source (fades in inside start helpers)
    if (mode === "lofi") startLofi();
    else if (mode === "binaural") startBinaural();
  },

  acknowledgeHeadphones() {
    try { localStorage.setItem(HEADPHONE_ACK_KEY, "1"); } catch {}
    set({ headphoneAck: true });
    // If the user already chose binaural while gated, start it now.
    if (state.audioMode === "binaural") startBinaural();
  },

  /* ----- Binaural editing ----- */

  setBinauralPreset(p: BinauralPreset) {
    const preset = BINAURAL_PRESETS[p];
    set({
      binauralPreset: p,
      binauralCarrier: preset.carrier,
      binauralBeat: preset.hz,
    });
    if (state.audioMode === "binaural") updateBinauralFrequencies();
  },
  setBinauralCarrier(hz: number) {
    set({ binauralCarrier: clamp(hz, BINAURAL_BOUNDS.carrierMin, BINAURAL_BOUNDS.carrierMax) });
    if (state.audioMode === "binaural") updateBinauralFrequencies();
  },
  setBinauralBeat(hz: number) {
    set({ binauralBeat: clamp(hz, BINAURAL_BOUNDS.beatMin, BINAURAL_BOUNDS.beatMax) });
    if (state.audioMode === "binaural") updateBinauralFrequencies();
  },

  /* ----- Volume ----- */

  setVolume(v: number) {
    set({ volume: clamp(v, 0, 1), muted: false });
    applyVolume();
  },
  toggleMute() {
    set({ muted: !state.muted });
    applyVolume();
  },
  retryLofi() {
    set({ lofiIndex: 0, lofiError: false });
    if (state.audioMode === "lofi") startLofi(true);
  },
};

/* ---------------------------- Lofi engine ---------------------------- */
let audioEl: HTMLAudioElement | null = null;
let chimeCtx: AudioContext | null = null;
let lofiFadeHandle: ReturnType<typeof setInterval> | null = null;

function getAudioEl(): HTMLAudioElement {
  if (audioEl) return audioEl;
  audioEl = new Audio();
  audioEl.crossOrigin = "anonymous";
  audioEl.preload = "none";
  audioEl.addEventListener("playing", () => {
    set({ lofiLoading: false, lofiError: false, lofiPlaying: true });
  });
  audioEl.addEventListener("waiting", () => set({ lofiLoading: true }));
  audioEl.addEventListener("pause", () => set({ lofiPlaying: false }));
  audioEl.addEventListener("error", () => {
    if (state.lofiIndex < LOFI_STREAMS.length - 1) {
      set({ lofiIndex: state.lofiIndex + 1 });
      startLofi(true);
    } else {
      set({ lofiLoading: false, lofiError: true, lofiPlaying: false });
    }
  });
  return audioEl;
}

/** HTMLAudioElement has no AudioParam, so we ramp .volume manually. */
function rampLofiVolume(target: number, ms: number): Promise<void> {
  return new Promise((resolve) => {
    const el = audioEl;
    if (!el) { resolve(); return; }
    if (lofiFadeHandle) { clearInterval(lofiFadeHandle); lofiFadeHandle = null; }
    const start = el.volume;
    const t0 = performance.now();
    lofiFadeHandle = setInterval(() => {
      const t = (performance.now() - t0) / ms;
      if (t >= 1) {
        el.volume = clamp(target, 0, 1);
        if (lofiFadeHandle) { clearInterval(lofiFadeHandle); lofiFadeHandle = null; }
        resolve();
      } else {
        // Linear ramp is fine for short fades and avoids div-by-zero on 0 target.
        el.volume = clamp(start + (target - start) * t, 0, 1);
      }
    }, 16);
  });
}

function lofiTargetVolume() {
  return state.muted ? 0 : clamp(state.volume * MODE_GAIN.lofi, 0, 1);
}

function startLofi(force = false) {
  const el = getAudioEl();
  const url = LOFI_STREAMS[state.lofiIndex];
  if (force || el.src !== url) el.src = url;
  el.volume = 0; // start silent for fade-in
  set({ lofiLoading: true, lofiError: false });
  el.play()
    .then(() => rampLofiVolume(lofiTargetVolume(), FADE_MS))
    .catch(() => set({ lofiLoading: false, lofiError: true, lofiPlaying: false }));
}

async function stopLofi(immediate = false) {
  const el = audioEl;
  if (!el) return;
  if (immediate) {
    el.pause();
    el.volume = 0;
  } else {
    await rampLofiVolume(0, FADE_MS);
    el.pause();
  }
  set({ lofiPlaying: false, lofiLoading: false });
}

/* ---------------------------- Binaural engine ---------------------------- */
let binauralCtx: AudioContext | null = null;
let binauralMaster: GainNode | null = null;
let binauralLeft: OscillatorNode | null = null;
let binauralRight: OscillatorNode | null = null;
let binauralMerger: ChannelMergerNode | null = null;

function binauralTargetGain() {
  return state.muted ? 0 : clamp(state.volume * MODE_GAIN.binaural, 0, 1);
}

function updateBinauralFrequencies() {
  if (!binauralCtx || !binauralLeft || !binauralRight) return;
  const carrier = state.binauralCarrier;
  const hz = state.binauralBeat;
  const now = binauralCtx.currentTime;
  // Smooth pitch shift to avoid clicks while editing.
  binauralLeft.frequency.setTargetAtTime(carrier - hz / 2, now, 0.04);
  binauralRight.frequency.setTargetAtTime(carrier + hz / 2, now, 0.04);
}

function startBinaural() {
  // Respect the headphone gate.
  if (!state.headphoneAck) return;
  // Tear down any existing nodes (no fade — caller already faded out previous mode).
  stopBinaural(true);
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!binauralCtx) binauralCtx = new Ctx();
    if (binauralCtx.state === "suspended") binauralCtx.resume();
    const ctx = binauralCtx;
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.value = 0; // start silent for fade-in
    master.connect(ctx.destination);
    binauralMaster = master;

    const carrier = state.binauralCarrier;
    const hz = state.binauralBeat;
    const left = ctx.createOscillator();
    const right = ctx.createOscillator();
    left.type = "sine";
    right.type = "sine";
    left.frequency.value = carrier - hz / 2;
    right.frequency.value = carrier + hz / 2;

    const leftGain = ctx.createGain();
    const rightGain = ctx.createGain();
    leftGain.gain.value = 0.5;
    rightGain.gain.value = 0.5;

    const merger = ctx.createChannelMerger(2);
    left.connect(leftGain).connect(merger, 0, 0);
    right.connect(rightGain).connect(merger, 0, 1);
    merger.connect(master);

    left.start();
    right.start();
    binauralLeft = left;
    binauralRight = right;
    binauralMerger = merger;

    // Fade in
    master.gain.setTargetAtTime(binauralTargetGain(), now, FADE_MS / 1000 / 4);
  } catch {}
}

function stopBinaural(immediate = false): Promise<void> {
  return new Promise((resolve) => {
    const teardown = () => {
      try { binauralLeft?.stop(); } catch {}
      try { binauralRight?.stop(); } catch {}
      try { binauralLeft?.disconnect(); } catch {}
      try { binauralRight?.disconnect(); } catch {}
      try { binauralMerger?.disconnect(); } catch {}
      try { binauralMaster?.disconnect(); } catch {}
      binauralLeft = null;
      binauralRight = null;
      binauralMerger = null;
      binauralMaster = null;
      resolve();
    };
    if (immediate || !binauralCtx || !binauralMaster) {
      teardown();
      return;
    }
    const now = binauralCtx.currentTime;
    binauralMaster.gain.cancelScheduledValues(now);
    binauralMaster.gain.setTargetAtTime(0, now, FADE_MS / 1000 / 4);
    setTimeout(teardown, FADE_MS + 30);
  });
}

function applyVolume() {
  // Lofi: ramp manually (HTMLAudio).
  if (audioEl && state.audioMode === "lofi") {
    rampLofiVolume(lofiTargetVolume(), 80);
  } else if (audioEl) {
    audioEl.volume = lofiTargetVolume();
  }
  // Binaural: smooth gain ramp.
  if (binauralCtx && binauralMaster) {
    binauralMaster.gain.setTargetAtTime(binauralTargetGain(), binauralCtx.currentTime, 0.05);
  }
}

/* ------------------------------ Chime ------------------------------ */

export function playChime() {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!chimeCtx) chimeCtx = new Ctx();
    if (chimeCtx.state === "suspended") chimeCtx.resume();
    const ctx = chimeCtx;
    const now = ctx.currentTime;
    [783.99, 1046.5, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = now + i * 0.18;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.25, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.7);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.75);
    });
  } catch {}
}
