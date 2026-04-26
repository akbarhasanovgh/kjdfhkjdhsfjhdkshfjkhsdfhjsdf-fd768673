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

/** Research-backed binaural beat presets. The Hz value is the frequency
 *  *difference* between the two ears; the brain follows it (frequency-following
 *  response). Carrier ~200Hz keeps the tone comfortable.
 *
 *  Sources: Jirakittayakorn & Wongsawat 2017 (gamma 40Hz attention), multiple
 *  meta-reviews on beta/alpha entrainment for cognition.
 */
export const BINAURAL_PRESETS: Record<BinauralPreset, { hz: number; carrier: number; label: string; desc: string }> = {
  gamma: { hz: 40, carrier: 250, label: "Gamma", desc: "Yuqori fokus, muammo yechish" },
  beta:  { hz: 18, carrier: 220, label: "Beta",  desc: "Aktiv konsentratsiya" },
  alpha: { hz: 10, carrier: 200, label: "Alpha", desc: "Tinch oqim (flow)" },
  theta: { hz: 6,  carrier: 180, label: "Theta", desc: "Chuqur ijodiy holat" },
};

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
  // Lofi Girl official stream
  "https://play.streamafrica.net/lofiradio",
  // Box Lofi
  "https://stream.zeno.fm/f3wvbbqmdg8uv",
  // Chillhop
  "https://streams.fluxfm.de/Chillhop/mp3-320/streams.fluxfm.de/",
];

export interface FocusState {
  phase: PomodoroPhase;
  timeLeft: number;
  running: boolean;
  completed: number;
  completionEvent: { from: PomodoroPhase; to: PomodoroPhase; n: number } | null;

  audioMode: AudioMode;
  volume: number;
  muted: boolean;
  lofiIndex: number;
  lofiLoading: boolean;
  lofiError: boolean;
  lofiPlaying: boolean;
  binauralPreset: BinauralPreset;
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
      // Phase complete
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

export const focusActions = {
  setRunning(running: boolean) {
    set({ running });
    if (running) startTicking();
  },
  toggleRunning() {
    this.setRunning(!state.running);
  },
  switchPhase(p: PomodoroPhase) {
    // explicit user phase switch -> reset that phase
    set({ running: false, phase: p, timeLeft: PHASE_DURATIONS[p] });
  },
  resetTimer() {
    // explicit user reset
    set({ running: false, timeLeft: PHASE_DURATIONS[state.phase] });
  },
  dismissCompletion() {
    set({ completionEvent: null });
  },
  /** Full session teardown: stop audio, stop & reset timer to default phase.
   *  Called when leaving a context that owned the focus tool (test runner
   *  unmount, whiteboard unmount). */
  endSession() {
    stopTicking();
    stopLofi();
    stopBinaural();
    state = {
      ...initialState,
      // keep user's volume / mute / preset preferences across sessions
      volume: state.volume,
      muted: state.muted,
      binauralPreset: state.binauralPreset,
    };
    emit();
  },

  /* ----------------------------- Audio ----------------------------- */

  setAudioMode(mode: AudioMode) {
    if (mode === state.audioMode) return;
    // Tear down whatever is currently playing before switching
    if (state.audioMode === "lofi") stopLofi();
    if (state.audioMode === "binaural") stopBinaural();
    set({ audioMode: mode });
    if (mode === "lofi") startLofi();
    else if (mode === "binaural") startBinaural(state.binauralPreset);
  },
  setBinauralPreset(p: BinauralPreset) {
    set({ binauralPreset: p });
    if (state.audioMode === "binaural") startBinaural(p);
  },
  setVolume(v: number) {
    set({ volume: v, muted: false });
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

/* ---------------------------- Audio engine ---------------------------- */
/** Singleton <audio> element. Lives across all component mounts. */
let audioEl: HTMLAudioElement | null = null;
let chimeCtx: AudioContext | null = null;

function getAudioEl(): HTMLAudioElement {
  if (audioEl) return audioEl;
  audioEl = new Audio();
  audioEl.crossOrigin = "anonymous";
  audioEl.preload = "none";
  audioEl.addEventListener("playing", () => {
    set({ lofiLoading: false, lofiError: false, lofiPlaying: true });
  });
  audioEl.addEventListener("waiting", () => {
    set({ lofiLoading: true });
  });
  audioEl.addEventListener("pause", () => {
    set({ lofiPlaying: false });
  });
  audioEl.addEventListener("error", () => {
    // try next stream
    if (state.lofiIndex < LOFI_STREAMS.length - 1) {
      set({ lofiIndex: state.lofiIndex + 1 });
      startLofi(true);
    } else {
      set({ lofiLoading: false, lofiError: true, lofiPlaying: false });
    }
  });
  return audioEl;
}

function applyVolume() {
  const v = state.muted ? 0 : state.volume;
  if (audioEl) audioEl.volume = v;
  if (binauralCtx && binauralMaster) {
    // Smooth ramp prevents audible clicks. Binaural beats are perceptually
    // loud — scale down so the experience matches the slider position.
    binauralMaster.gain.setTargetAtTime(v * 0.6, binauralCtx.currentTime, 0.05);
  }
}

function startLofi(force = false) {
  const el = getAudioEl();
  const url = LOFI_STREAMS[state.lofiIndex];
  // Only set src if changed or forced — avoids reconnect churn on volume changes.
  if (force || el.src !== url) {
    el.src = url;
  }
  applyVolume();
  set({ lofiLoading: true, lofiError: false });
  el.play().catch(() => {
    set({ lofiLoading: false, lofiError: true, lofiPlaying: false });
  });
}

function stopLofi() {
  const el = audioEl;
  if (!el) return;
  el.pause();
  set({ lofiPlaying: false, lofiLoading: false });
}

/* ---- Binaural beats engine ---- */
/** Two stereo-detuned sine oscillators. Carrier ± beatHz/2 in each ear; the
 *  brain perceives the difference and entrains to it. Headphones required. */
let binauralCtx: AudioContext | null = null;
let binauralMaster: GainNode | null = null;
let binauralLeft: OscillatorNode | null = null;
let binauralRight: OscillatorNode | null = null;
let binauralMerger: ChannelMergerNode | null = null;

function startBinaural(preset: BinauralPreset) {
  stopBinaural();
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!binauralCtx) binauralCtx = new Ctx();
    if (binauralCtx.state === "suspended") binauralCtx.resume();
    const ctx = binauralCtx;

    const master = ctx.createGain();
    master.gain.value = state.muted ? 0 : state.volume * 0.6;
    master.connect(ctx.destination);
    binauralMaster = master;

    const { hz, carrier } = BINAURAL_PRESETS[preset];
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
  } catch {}
}

function stopBinaural() {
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
}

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
