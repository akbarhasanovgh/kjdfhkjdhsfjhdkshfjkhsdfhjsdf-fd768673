/**
 * FocusTool — unified focus session: Pomodoro + ambient audio (binaural + lofi).
 *
 * Two presentations:
 *   - mode="panel"     : self-contained card. Used as the whiteboard widget.
 *   - mode="floating"  : draggable overlay launched from a button (test runners).
 *
 * Audio engines:
 *   - Binaural beats : two stereo-detuned oscillators via Web Audio API.
 *                      Zero network deps. Works offline. Carrier 200 Hz.
 *                      Brain states: Delta(2Hz), Theta(6Hz), Alpha(10Hz), Beta(18Hz).
 *   - Lofi          : streams a curated free public lofi radio. <audio> element.
 *
 * On Pomodoro completion: programmatic 3-tone chime + animated toast popup.
 */

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  Play, Pause, RotateCcw, Brain, Coffee, Music, Headphones, Volume2, VolumeX,
  Minus, X, Maximize2, Waves,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ============================ Types ============================ */

type PomodoroPhase = "study" | "short-break" | "long-break";
type AudioMode = "off" | "binaural" | "lofi";
type BinauralPreset = "delta" | "theta" | "alpha" | "beta";

const PHASE_DURATIONS: Record<PomodoroPhase, number> = {
  "study": 25 * 60,
  "short-break": 5 * 60,
  "long-break": 15 * 60,
};

const PHASE_LABELS: Record<PomodoroPhase, string> = {
  "study": "Fokus",
  "short-break": "Tanaffus",
  "long-break": "Uzun tanaffus",
};

const BINAURAL_PRESETS: Record<BinauralPreset, { hz: number; label: string; desc: string }> = {
  delta: { hz: 2,  label: "Delta",  desc: "Chuqur dam" },
  theta: { hz: 6,  label: "Theta",  desc: "Meditatsiya" },
  alpha: { hz: 10, label: "Alpha",  desc: "Tinch fokus" },
  beta:  { hz: 18, label: "Beta",   desc: "Kuchli fokus" },
};

/** Free public lofi streams. First that loads wins. */
const LOFI_STREAMS = [
  "https://streams.fluxfm.de/Chillhop/mp3-320/streams.fluxfm.de/",
  "https://radio.plaza.one/mp3",
  "https://ice1.somafm.com/groovesalad-128-mp3",
];

/* ============================ Hooks ============================ */

function usePomodoro() {
  const [phase, setPhase] = useState<PomodoroPhase>("study");
  const [timeLeft, setTimeLeft] = useState(PHASE_DURATIONS["study"]);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [completionEvent, setCompletionEvent] = useState<{ from: PomodoroPhase; to: PomodoroPhase; n: number } | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
      return;
    }
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setPhase((curPhase) => {
            if (curPhase === "study") {
              const next = completed + 1;
              setCompleted(next);
              const nextPhase: PomodoroPhase = next % 4 === 0 ? "long-break" : "short-break";
              setCompletionEvent({ from: "study", to: nextPhase, n: next });
              setTimeLeft(PHASE_DURATIONS[nextPhase]);
              return nextPhase;
            } else {
              setCompletionEvent({ from: curPhase, to: "study", n: completed });
              setTimeLeft(PHASE_DURATIONS["study"]);
              return "study";
            }
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, completed]);

  const switchPhase = useCallback((p: PomodoroPhase) => {
    setRunning(false);
    setPhase(p);
    setTimeLeft(PHASE_DURATIONS[p]);
  }, []);

  const reset = useCallback(() => {
    setRunning(false);
    setTimeLeft(PHASE_DURATIONS[phase]);
  }, [phase]);

  const dismissCompletion = useCallback(() => setCompletionEvent(null), []);

  return {
    phase, timeLeft, running, completed, completionEvent,
    setRunning, switchPhase, reset, dismissCompletion,
  };
}

/** Web Audio binaural beat engine + chime utility. Single shared AudioContext. */
function useAudioEngine(volume: number) {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const leftOscRef = useRef<OscillatorNode | null>(null);
  const rightOscRef = useRef<OscillatorNode | null>(null);
  const splitterRef = useRef<{ leftGain: GainNode; rightGain: GainNode; merger: ChannelMergerNode } | null>(null);

  const ensureCtx = useCallback(() => {
    if (!ctxRef.current) {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      ctxRef.current = new Ctx();
      const master = ctxRef.current.createGain();
      master.gain.value = volume;
      master.connect(ctxRef.current.destination);
      masterRef.current = master;
    }
    if (ctxRef.current.state === "suspended") ctxRef.current.resume();
    return ctxRef.current;
  }, [volume]);

  // keep volume in sync
  useEffect(() => {
    if (masterRef.current && ctxRef.current) {
      masterRef.current.gain.setTargetAtTime(volume, ctxRef.current.currentTime, 0.05);
    }
  }, [volume]);

  const stopBinaural = useCallback(() => {
    try { leftOscRef.current?.stop(); } catch {}
    try { rightOscRef.current?.stop(); } catch {}
    leftOscRef.current?.disconnect();
    rightOscRef.current?.disconnect();
    splitterRef.current?.leftGain.disconnect();
    splitterRef.current?.rightGain.disconnect();
    splitterRef.current?.merger.disconnect();
    leftOscRef.current = null;
    rightOscRef.current = null;
    splitterRef.current = null;
  }, []);

  const startBinaural = useCallback((beatHz: number, carrier = 200) => {
    const ctx = ensureCtx();
    if (!masterRef.current) return;
    stopBinaural();

    const left = ctx.createOscillator();
    const right = ctx.createOscillator();
    left.type = "sine";
    right.type = "sine";
    left.frequency.value = carrier - beatHz / 2;
    right.frequency.value = carrier + beatHz / 2;

    const leftGain = ctx.createGain();
    const rightGain = ctx.createGain();
    leftGain.gain.value = 0.5;
    rightGain.gain.value = 0.5;

    const merger = ctx.createChannelMerger(2);
    left.connect(leftGain).connect(merger, 0, 0);
    right.connect(rightGain).connect(merger, 0, 1);
    merger.connect(masterRef.current);

    left.start();
    right.start();
    leftOscRef.current = left;
    rightOscRef.current = right;
    splitterRef.current = { leftGain, rightGain, merger };
  }, [ensureCtx, stopBinaural]);

  const playChime = useCallback(() => {
    const ctx = ensureCtx();
    const now = ctx.currentTime;
    // Three-tone gentle chime: G5 → C6 → E6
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
  }, [ensureCtx]);

  useEffect(() => () => {
    stopBinaural();
    try { ctxRef.current?.close(); } catch {}
  }, [stopBinaural]);

  return { startBinaural, stopBinaural, playChime };
}

/* ============================ Inner UI ============================ */

interface FocusInnerProps {
  compact?: boolean;
  onCollapse?: () => void;
  onClose?: () => void;
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>;
}

function FocusInner({ compact, onCollapse, onClose, dragHandleProps }: FocusInnerProps) {
  const pom = usePomodoro();
  const [audioMode, setAudioMode] = useState<AudioMode>("off");
  const [binaural, setBinaural] = useState<BinauralPreset>("alpha");
  const [volume, setVolume] = useState(0.5);
  const [muted, setMuted] = useState(false);
  const [lofiIndex, setLofiIndex] = useState(0);
  const [lofiLoading, setLofiLoading] = useState(false);
  const [lofiError, setLofiError] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const effectiveVolume = muted ? 0 : volume;
  const { startBinaural, stopBinaural, playChime } = useAudioEngine(effectiveVolume);

  /* ----- Audio mode switch ----- */
  useEffect(() => {
    if (audioMode === "binaural") {
      startBinaural(BINAURAL_PRESETS[binaural].hz);
      if (audioRef.current) { audioRef.current.pause(); }
    } else {
      stopBinaural();
    }
    if (audioMode === "lofi") {
      setLofiError(false);
      setLofiLoading(true);
      // Re-init element to ensure stream restart
      const a = audioRef.current;
      if (a) {
        a.src = LOFI_STREAMS[lofiIndex];
        a.volume = effectiveVolume;
        a.play().catch(() => setLofiError(true));
      }
    } else {
      audioRef.current?.pause();
      setLofiLoading(false);
    }
  }, [audioMode, binaural, lofiIndex, startBinaural, stopBinaural]);

  // keep <audio> volume synced
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = effectiveVolume;
  }, [effectiveVolume]);

  /* ----- Pomodoro completion side-effects ----- */
  useEffect(() => {
    if (pom.completionEvent) {
      playChime();
      // Auto-dismiss after 6s in case user is away
      const t = setTimeout(() => pom.dismissCompletion(), 9000);
      return () => clearTimeout(t);
    }
  }, [pom.completionEvent, playChime, pom.dismissCompletion]);

  /* ----- Derived ----- */
  const minutes = Math.floor(pom.timeLeft / 60);
  const seconds = pom.timeLeft % 60;
  const progress = 1 - pom.timeLeft / PHASE_DURATIONS[pom.phase];

  const ringSize = compact ? 96 : 168;
  const ringRadius = ringSize * 0.42;
  const ringStroke = compact ? 5 : 7;
  const circumference = 2 * Math.PI * ringRadius;
  const center = ringSize / 2;

  const isBreak = pom.phase !== "study";
  const accent = isBreak ? "text-emerald-500 stroke-emerald-500" : "text-foreground stroke-foreground";

  return (
    <div className="flex flex-col h-full w-full bg-background text-foreground select-none overflow-hidden">
      {/* Hidden audio element for lofi */}
      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        preload="none"
        onPlaying={() => { setLofiLoading(false); setLofiError(false); }}
        onWaiting={() => setLofiLoading(true)}
        onError={() => {
          setLofiLoading(false);
          if (lofiIndex < LOFI_STREAMS.length - 1) setLofiIndex((i) => i + 1);
          else setLofiError(true);
        }}
      />

      {/* Header */}
      <div
        {...dragHandleProps}
        className={cn(
          "flex items-center justify-between px-3 py-2 border-b border-border/60 shrink-0",
          dragHandleProps && "cursor-grab active:cursor-grabbing"
        )}
      >
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-md bg-foreground text-background flex items-center justify-center">
            <Brain className="h-3.5 w-3.5" />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-[0.14em]">Fokus</span>
        </div>
        <div className="flex items-center gap-0.5">
          {onCollapse && (
            <button
              onClick={onCollapse}
              className="h-7 w-7 rounded-md hover:bg-muted flex items-center justify-center transition-colors"
              title="Yashirish"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="h-7 w-7 rounded-md hover:bg-muted flex items-center justify-center transition-colors"
              title="Yopish"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Phase tabs */}
      <div className="flex gap-1 p-2 shrink-0">
        {(["study", "short-break", "long-break"] as PomodoroPhase[]).map((p) => (
          <button
            key={p}
            onClick={() => pom.switchPhase(p)}
            className={cn(
              "flex-1 text-[10px] font-bold uppercase tracking-wider py-1.5 rounded-md transition-all",
              pom.phase === p
                ? "bg-foreground text-background"
                : "bg-muted/50 text-muted-foreground hover:bg-muted"
            )}
          >
            {PHASE_LABELS[p]}
          </button>
        ))}
      </div>

      {/* Pomodoro ring */}
      <div className="flex items-center justify-center px-4 py-2">
        <div className="relative" style={{ width: ringSize, height: ringSize }}>
          <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`}>
            <circle cx={center} cy={center} r={ringRadius} fill="none" className="stroke-muted/40" strokeWidth={ringStroke} />
            <circle
              cx={center} cy={center} r={ringRadius} fill="none"
              className={accent}
              strokeWidth={ringStroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - progress)}
              transform={`rotate(-90 ${center} ${center})`}
              style={{ transition: "stroke-dashoffset 0.6s ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={cn("font-mono font-black tabular-nums tracking-tight", compact ? "text-2xl" : "text-4xl")}>
              {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5 flex items-center gap-1">
              {isBreak ? <Coffee className="h-3 w-3" /> : <Brain className="h-3 w-3" />}
              {PHASE_LABELS[pom.phase]}
            </span>
          </div>
        </div>
      </div>

      {/* Pomodoro controls */}
      <div className="flex items-center justify-center gap-3 px-4 pb-3">
        <button
          onClick={pom.reset}
          className="h-9 w-9 rounded-full bg-muted hover:bg-muted/70 flex items-center justify-center transition-colors"
          title="Qayta boshlash"
        >
          <RotateCcw className="h-4 w-4 text-muted-foreground" />
        </button>
        <button
          onClick={() => pom.setRunning((r) => !r)}
          className="h-12 w-12 rounded-full bg-foreground text-background hover:opacity-90 flex items-center justify-center shadow-md transition-all active:scale-95"
        >
          {pom.running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
        </button>
        <div className="h-9 px-3 rounded-full bg-muted text-[11px] font-bold flex items-center gap-1 text-muted-foreground tabular-nums">
          🍅 {pom.completed}
        </div>
      </div>

      {/* Audio section */}
      <div className="border-t border-border/60 mt-auto shrink-0">
        {/* Mode tabs */}
        <div className="flex gap-1 p-2">
          {(["off", "binaural", "lofi"] as AudioMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setAudioMode(m)}
              className={cn(
                "flex-1 text-[10px] font-bold uppercase tracking-wider py-1.5 rounded-md transition-all flex items-center justify-center gap-1",
                audioMode === m
                  ? "bg-foreground text-background"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted"
              )}
            >
              {m === "off" && <>O'chiq</>}
              {m === "binaural" && <><Waves className="h-3 w-3" /> Binaural</>}
              {m === "lofi" && <><Music className="h-3 w-3" /> Lofi</>}
            </button>
          ))}
        </div>

        {/* Binaural presets */}
        {audioMode === "binaural" && (
          <div className="px-2 pb-2">
            <div className="grid grid-cols-4 gap-1">
              {(Object.keys(BINAURAL_PRESETS) as BinauralPreset[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setBinaural(p)}
                  className={cn(
                    "rounded-md py-1.5 px-1 transition-all border",
                    binaural === p
                      ? "bg-foreground text-background border-foreground"
                      : "bg-background border-border text-muted-foreground hover:bg-muted"
                  )}
                  title={BINAURAL_PRESETS[p].desc}
                >
                  <div className="text-[10px] font-bold uppercase">{BINAURAL_PRESETS[p].label}</div>
                  <div className="text-[8px] tabular-nums opacity-70">{BINAURAL_PRESETS[p].hz}Hz</div>
                </button>
              ))}
            </div>
            <div className="mt-1.5 text-[9px] text-muted-foreground text-center flex items-center justify-center gap-1">
              <Headphones className="h-2.5 w-2.5" />
              Quloqchin orqali eshiting
            </div>
          </div>
        )}

        {/* Lofi status */}
        {audioMode === "lofi" && (
          <div className="px-3 pb-2 text-[10px] text-muted-foreground flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className={cn(
                "h-1.5 w-1.5 rounded-full",
                lofiError ? "bg-destructive" : lofiLoading ? "bg-amber-500 animate-pulse" : "bg-emerald-500"
              )} />
              {lofiError ? "Ulanib bo'lmadi" : lofiLoading ? "Yuklanmoqda..." : "Lofi efirda"}
            </span>
            {lofiError && (
              <button
                onClick={() => { setLofiIndex(0); setAudioMode("off"); setTimeout(() => setAudioMode("lofi"), 50); }}
                className="underline hover:text-foreground"
              >
                Qayta urinish
              </button>
            )}
          </div>
        )}

        {/* Volume */}
        {audioMode !== "off" && (
          <div className="flex items-center gap-2 px-3 pb-3">
            <button
              onClick={() => setMuted((m) => !m)}
              className="h-7 w-7 rounded-md hover:bg-muted flex items-center justify-center transition-colors text-muted-foreground"
              title={muted ? "Ovozni yoqish" : "O'chirish"}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <input
              type="range" min={0} max={1} step={0.01} value={volume}
              onChange={(e) => { setVolume(parseFloat(e.target.value)); if (muted) setMuted(false); }}
              className="flex-1 h-1 accent-foreground"
            />
            <span className="text-[10px] font-mono tabular-nums text-muted-foreground w-7 text-right">
              {Math.round(volume * 100)}
            </span>
          </div>
        )}
      </div>

      {/* Completion popup overlay */}
      {pom.completionEvent && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/85 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="text-center px-4 animate-in zoom-in-95 duration-300">
            <div className="text-5xl mb-2">{pom.completionEvent.to === "study" ? "🚀" : "☕"}</div>
            <div className="text-base font-black uppercase tracking-wider mb-1">
              {pom.completionEvent.from === "study" ? "Sessiya tugadi" : "Tanaffus tugadi"}
            </div>
            <div className="text-xs text-muted-foreground mb-3">
              {pom.completionEvent.to === "study"
                ? "Yana fokuslanish vaqti."
                : pom.completionEvent.to === "long-break"
                  ? "Uzoq tanaffus oling — yaxshi ish!"
                  : "Qisqa tanaffus oling."}
            </div>
            <div className="flex gap-2 justify-center">
              <button
                onClick={pom.dismissCompletion}
                className="px-4 py-1.5 rounded-md bg-muted text-foreground text-[11px] font-bold uppercase tracking-wider hover:bg-muted/70"
              >
                Yopish
              </button>
              <button
                onClick={() => { pom.dismissCompletion(); pom.setRunning(true); }}
                className="px-4 py-1.5 rounded-md bg-foreground text-background text-[11px] font-bold uppercase tracking-wider hover:opacity-90"
              >
                Boshlash
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================ Public surfaces ============================ */

/** Card surface (whiteboard widget). Fills its parent. */
export function FocusToolPanel() {
  return (
    <div className="relative h-full w-full">
      <FocusInner />
    </div>
  );
}

/** Floating draggable overlay (test-runner tool). */
export function FocusToolFloating({ onClose }: { onClose: () => void }) {
  const [collapsed, setCollapsed] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number }>(() => ({
    x: Math.max(16, (typeof window !== "undefined" ? window.innerWidth : 1200) - 360),
    y: 90,
  }));
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const onMouseDown = (e: React.MouseEvent) => {
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };
  };
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const w = collapsed ? 240 : 320;
      const h = collapsed ? 64 : 540;
      const nx = Math.max(8, Math.min(window.innerWidth - w - 8, d.origX + (e.clientX - d.startX)));
      const ny = Math.max(8, Math.min(window.innerHeight - h - 8, d.origY + (e.clientY - d.startY)));
      setPos({ x: nx, y: ny });
    };
    const onUp = () => { dragRef.current = null; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
  }, [collapsed]);

  if (collapsed) {
    return (
      <div
        className="fixed z-[100] w-[240px] rounded-xl border border-border bg-background shadow-2xl overflow-hidden"
        style={{ left: pos.x, top: pos.y }}
      >
        <div
          onMouseDown={onMouseDown}
          className="flex items-center justify-between px-3 py-2 cursor-grab active:cursor-grabbing"
        >
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-foreground text-background flex items-center justify-center">
              <Brain className="h-3.5 w-3.5" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider">Fokus rejimida</span>
          </div>
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => setCollapsed(false)}
              className="h-7 w-7 rounded-md hover:bg-muted flex items-center justify-center"
              title="Ochish"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onClose}
              className="h-7 w-7 rounded-md hover:bg-muted flex items-center justify-center"
              title="Yopish"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed z-[100] w-[320px] h-[540px] rounded-xl border border-border bg-background shadow-2xl overflow-hidden"
      style={{ left: pos.x, top: pos.y }}
    >
      <FocusInner
        onCollapse={() => setCollapsed(true)}
        onClose={onClose}
        dragHandleProps={{ onMouseDown }}
      />
    </div>
  );
}
