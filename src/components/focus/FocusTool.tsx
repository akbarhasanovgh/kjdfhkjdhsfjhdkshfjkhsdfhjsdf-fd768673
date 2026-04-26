/**
 * FocusTool — Pomodoro + Lofi.
 *
 * IMPORTANT architectural note:
 *   All state lives in the module-level focusStore singleton (focusStore.ts).
 *   Components subscribe for renders only; the timer interval and the lo-fi
 *   <audio> element survive across mount/unmount. Therefore:
 *     - Hiding the floating overlay does NOT pause music or reset the timer.
 *     - Switching questions in test runners does NOT reset anything.
 *     - Volume changes adjust the existing audio element — no reconnect.
 *     - Only an explicit Reset / Stop / phase switch resets the timer.
 */

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Play, Pause, RotateCcw, Brain, Coffee, Music, Volume2, VolumeX,
  Minus, X, Maximize2, Waves, Headphones, AlertTriangle, Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  focusActions, getFocusState, subscribeFocus,
  PHASE_DURATIONS, PHASE_LABELS, BINAURAL_PRESETS, BINAURAL_BOUNDS,
  type PomodoroPhase, type AudioMode, type BinauralPreset,
} from "./focusStore";

function useFocus() {
  return useSyncExternalStore(subscribeFocus, getFocusState, getFocusState);
}

/* ============================ Inner UI ============================ */

/** Inline editable frequency row: slider + numeric input + unit. */
function FrequencyRow({
  label, hint, value, min, max, step, unit, onChange,
}: {
  label: string; hint?: string;
  value: number; min: number; max: number; step: number; unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-12 shrink-0">
        <div className="text-[10px] font-bold uppercase tracking-wider leading-tight">{label}</div>
        {hint && <div className="text-[8px] text-muted-foreground leading-tight">{hint}</div>}
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="flex-1 h-1 accent-foreground"
      />
      <div className="flex items-center gap-0.5 w-[58px] shrink-0">
        <input
          type="number" min={min} max={max} step={step} value={value}
          onChange={(e) => {
            const n = parseFloat(e.target.value);
            if (!Number.isNaN(n)) onChange(n);
          }}
          className="w-10 bg-background border border-border rounded px-1 py-0.5 text-[10px] font-mono tabular-nums text-right focus:outline-none focus:ring-1 focus:ring-foreground"
        />
        <span className="text-[9px] font-mono text-muted-foreground">{unit}</span>
      </div>
    </div>
  );
}

interface FocusInnerProps {
  compact?: boolean;
  onCollapse?: () => void;
  onClose?: () => void;
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>;
}

function FocusInner({ compact, onCollapse, onClose, dragHandleProps }: FocusInnerProps) {
  const s = useFocus();

  /* Auto-dismiss completion popup */
  useEffect(() => {
    if (s.completionEvent) {
      const t = setTimeout(() => focusActions.dismissCompletion(), 9000);
      return () => clearTimeout(t);
    }
  }, [s.completionEvent]);

  /* Derived */
  const minutes = Math.floor(s.timeLeft / 60);
  const seconds = s.timeLeft % 60;
  const progress = 1 - s.timeLeft / PHASE_DURATIONS[s.phase];

  const ringSize = compact ? 96 : 168;
  const ringRadius = ringSize * 0.42;
  const ringStroke = compact ? 5 : 7;
  const circumference = 2 * Math.PI * ringRadius;
  const center = ringSize / 2;

  const isBreak = s.phase !== "study";
  const accent = isBreak ? "text-emerald-500 stroke-emerald-500" : "text-foreground stroke-foreground";

  return (
    <div className="flex flex-col h-full w-full bg-background text-foreground select-none overflow-hidden">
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
            onClick={() => focusActions.switchPhase(p)}
            className={cn(
              "flex-1 text-[10px] font-bold uppercase tracking-wider py-1.5 rounded-md transition-all",
              s.phase === p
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
              {PHASE_LABELS[s.phase]}
            </span>
          </div>
        </div>
      </div>

      {/* Pomodoro controls */}
      <div className="flex items-center justify-center gap-3 px-4 pb-3">
        <button
          onClick={() => focusActions.resetTimer()}
          className="h-9 w-9 rounded-full bg-muted hover:bg-muted/70 flex items-center justify-center transition-colors"
          title="Qayta boshlash"
        >
          <RotateCcw className="h-4 w-4 text-muted-foreground" />
        </button>
        <button
          onClick={() => focusActions.toggleRunning()}
          className="h-12 w-12 rounded-full bg-foreground text-background hover:opacity-90 flex items-center justify-center shadow-md transition-all active:scale-95"
        >
          {s.running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
        </button>
        <div className="h-9 px-3 rounded-full bg-muted text-[11px] font-bold flex items-center gap-1 text-muted-foreground tabular-nums">
          🍅 {s.completed}
        </div>
      </div>

      {/* Audio section — Lofi + Binaural */}
      <div className="border-t border-border/60 mt-auto shrink-0">
        <div className="flex gap-1 p-2">
          {(["off", "lofi", "binaural"] as AudioMode[]).map((m) => (
            <button
              key={m}
              onClick={() => focusActions.setAudioMode(m)}
              className={cn(
                "flex-1 text-[10px] font-bold uppercase tracking-wider py-1.5 rounded-md transition-all flex items-center justify-center gap-1",
                s.audioMode === m
                  ? "bg-foreground text-background"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted"
              )}
            >
              {m === "off" && <>O'chiq</>}
              {m === "lofi" && <><Music className="h-3 w-3" /> Lofi</>}
              {m === "binaural" && <><Waves className="h-3 w-3" /> Beats</>}
            </button>
          ))}
        </div>

        {/* Lofi status */}
        {s.audioMode === "lofi" && (
          <div className="px-3 pb-2 text-[10px] text-muted-foreground flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className={cn(
                "h-1.5 w-1.5 rounded-full",
                s.lofiError ? "bg-destructive" : s.lofiLoading ? "bg-amber-500 animate-pulse" : "bg-emerald-500"
              )} />
              {s.lofiError ? "Ulanib bo'lmadi" : s.lofiLoading ? "Yuklanmoqda..." : "Lofi efirda"}
            </span>
            {s.lofiError && (
              <button
                onClick={() => focusActions.retryLofi()}
                className="underline hover:text-foreground"
              >
                Qayta urinish
              </button>
            )}
          </div>
        )}

        {/* Binaural — headphone gate, presets, editable carrier + beat */}
        {s.audioMode === "binaural" && (
          <div className="px-2 pb-2 space-y-2 animate-fade-in">
            {/* Persistent headphone warning. Banner if acknowledged, gate if not. */}
            {!s.headphoneAck ? (
              <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2.5 space-y-1.5">
                <div className="flex items-start gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
                  <div className="text-[10px] leading-snug">
                    <div className="font-bold text-foreground uppercase tracking-wider mb-0.5">
                      Quloqchin shart
                    </div>
                    <div className="text-muted-foreground">
                      Binaural beats faqat stereo quloqchin (chap+o'ng) bilan ishlaydi.
                      Karnay yoki bitta quloqchin samara bermaydi.
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => focusActions.acknowledgeHeadphones()}
                  className="w-full text-[10px] font-bold uppercase tracking-wider py-1.5 rounded-md bg-foreground text-background hover:opacity-90 flex items-center justify-center gap-1"
                >
                  <Check className="h-3 w-3" />
                  Quloqchin taqdim — boshlash
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-[9px] text-amber-600 dark:text-amber-400 px-0.5">
                <Headphones className="h-2.5 w-2.5 shrink-0" />
                <span className="font-medium">Quloqchin taqing — bitta quloqchin samara bermaydi</span>
              </div>
            )}

            {/* Quick presets */}
            <div className="grid grid-cols-4 gap-1">
              {(Object.keys(BINAURAL_PRESETS) as BinauralPreset[]).map((p) => {
                const preset = BINAURAL_PRESETS[p];
                const active =
                  s.binauralPreset === p &&
                  s.binauralCarrier === preset.carrier &&
                  s.binauralBeat === preset.hz;
                return (
                  <button
                    key={p}
                    onClick={() => focusActions.setBinauralPreset(p)}
                    className={cn(
                      "rounded-md py-1.5 px-1 transition-all border text-center",
                      active
                        ? "bg-foreground text-background border-foreground"
                        : "bg-background border-border text-muted-foreground hover:bg-muted"
                    )}
                    title={preset.desc}
                  >
                    <div className="text-[10px] font-bold uppercase">{preset.label}</div>
                    <div className="text-[8px] tabular-nums opacity-70">{preset.hz}Hz</div>
                  </button>
                );
              })}
            </div>

            {/* Editable controls */}
            <div className="space-y-1.5 rounded-md bg-muted/40 p-2">
              <FrequencyRow
                label="Beat"
                hint="Miya to'lqini"
                value={s.binauralBeat}
                min={BINAURAL_BOUNDS.beatMin}
                max={BINAURAL_BOUNDS.beatMax}
                step={0.5}
                unit="Hz"
                onChange={(v) => focusActions.setBinauralBeat(v)}
              />
              <FrequencyRow
                label="Tashuvchi"
                hint="Carrier ohang"
                value={s.binauralCarrier}
                min={BINAURAL_BOUNDS.carrierMin}
                max={BINAURAL_BOUNDS.carrierMax}
                step={1}
                unit="Hz"
                onChange={(v) => focusActions.setBinauralCarrier(v)}
              />
            </div>

            <div className="text-[9px] text-muted-foreground text-center opacity-80 leading-snug">
              {BINAURAL_PRESETS[s.binauralPreset].desc}
            </div>
          </div>
        )}

        {/* Volume — shared by Lofi + Binaural */}
        {s.audioMode !== "off" && (
          <div className="flex items-center gap-2 px-3 pb-3">
            <button
              onClick={() => focusActions.toggleMute()}
              className="h-7 w-7 rounded-md hover:bg-muted flex items-center justify-center transition-colors text-muted-foreground"
              title={s.muted ? "Ovozni yoqish" : "O'chirish"}
            >
              {s.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <input
              type="range" min={0} max={1} step={0.01} value={s.volume}
              onChange={(e) => focusActions.setVolume(parseFloat(e.target.value))}
              className="flex-1 h-1 accent-foreground"
            />
            <span className="text-[10px] font-mono tabular-nums text-muted-foreground w-7 text-right">
              {Math.round(s.volume * 100)}
            </span>
          </div>
        )}
      </div>

      {/* Completion popup overlay */}
      {s.completionEvent && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/85 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="text-center px-4 animate-in zoom-in-95 duration-300">
            <div className="text-5xl mb-2">{s.completionEvent.to === "study" ? "🚀" : "☕"}</div>
            <div className="text-base font-black uppercase tracking-wider mb-1">
              {s.completionEvent.from === "study" ? "Sessiya tugadi" : "Tanaffus tugadi"}
            </div>
            <div className="text-xs text-muted-foreground mb-3">
              {s.completionEvent.to === "study"
                ? "Yana fokuslanish vaqti."
                : s.completionEvent.to === "long-break"
                  ? "Uzoq tanaffus oling — yaxshi ish!"
                  : "Qisqa tanaffus oling."}
            </div>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => focusActions.dismissCompletion()}
                className="px-4 py-1.5 rounded-md bg-muted text-foreground text-[11px] font-bold uppercase tracking-wider hover:bg-muted/70"
              >
                Yopish
              </button>
              <button
                onClick={() => { focusActions.dismissCompletion(); focusActions.setRunning(true); }}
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

/** Floating draggable overlay (test-runner tool).
 *  Collapsed view shows live timer + play state without unmounting anything.
 */
export function FocusToolFloating({ onClose }: { onClose: () => void }) {
  const s = useFocus();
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

  /* End the focus session when the overlay unmounts.
   * Covers: user clicks X, navigates away from the test runner, or the
   * runner is unmounted for any reason. Music stops and timer resets. */
  useEffect(() => {
    return () => { focusActions.endSession(); };
  }, []);

  const minutes = Math.floor(s.timeLeft / 60);
  const seconds = s.timeLeft % 60;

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
            <div className={cn(
              "h-6 w-6 rounded-md flex items-center justify-center",
              s.running ? "bg-foreground text-background" : "bg-muted text-muted-foreground"
            )}>
              <Brain className="h-3.5 w-3.5" />
            </div>
            <span className="text-[11px] font-mono font-bold tabular-nums">
              {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
            </span>
            {s.audioMode === "lofi" && s.lofiPlaying && (
              <Music className="h-3 w-3 text-emerald-500" />
            )}
            {s.audioMode === "binaural" && (
              <Waves className="h-3 w-3 text-violet-500" />
            )}
          </div>
          <div className="flex items-center gap-0.5">
            <button
              onClick={() => focusActions.toggleRunning()}
              className="h-7 w-7 rounded-md hover:bg-muted flex items-center justify-center"
              title={s.running ? "Pauza" : "Boshlash"}
            >
              {s.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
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
