// StoryAudioPlayer — minimal native audio player surfaced in the story
// reader header. When the inline player scrolls out of view a sticky
// Spotify-style bottom bar appears, horizontally constrained to the
// story content column so it never overflows the sidebar.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Pause, Play, Volume2, Rewind, FastForward } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  src: string;
}

export function StoryAudioPlayer({ src }: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inlineRef = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0..1
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [rate, setRate] = useState(1);
  const [showMini, setShowMini] = useState(false);
  const [anchor, setAnchor] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onTime = () => {
      setCurrent(el.currentTime);
      setProgress(el.duration ? el.currentTime / el.duration : 0);
    };
    const onMeta = () => setDuration(el.duration || 0);
    const onEnd = () => setPlaying(false);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("ended", onEnd);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("ended", onEnd);
    };
  }, []);

  // Reset when src changes
  useEffect(() => {
    setPlaying(false);
    setProgress(0);
    setCurrent(0);
  }, [src]);

  // Watch the inline player — when it leaves the viewport, surface the
  // floating bottom bar.
  useEffect(() => {
    const node = inlineRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([entry]) => setShowMini(!entry.isIntersecting),
      { rootMargin: "-8px 0px 0px 0px", threshold: 0 }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  // Measure the inline element's horizontal bounds so the floating bar
  // perfectly aligns with the story content column on every viewport.
  useEffect(() => {
    const node = inlineRef.current;
    if (!node) return;
    const measure = () => {
      const r = node.getBoundingClientRect();
      setAnchor({ left: r.left, width: r.width });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, []);

  function toggle() {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  }

  function skip(delta: number) {
    const el = audioRef.current;
    if (!el || !duration) return;
    el.currentTime = Math.max(0, Math.min(duration, el.currentTime + delta));
  }

  function seek(e: React.MouseEvent<HTMLDivElement>) {
    const el = audioRef.current;
    if (!el || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    el.currentTime = pct * duration;
    setProgress(pct);
  }

  function cycleRate() {
    const next = rate === 1 ? 1.25 : rate === 1.25 ? 1.5 : rate === 1.5 ? 0.75 : 1;
    setRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  }

  function fmt(s: number) {
    if (!isFinite(s)) return "0:00";
    const m = Math.floor(s / 60);
    const r = Math.floor(s % 60);
    return `${m}:${r.toString().padStart(2, "0")}`;
  }

  const hasEngaged = current > 0 || playing;
  const showFloating = showMini && hasEngaged;

  // Compute the floating bar's horizontal bounds. We mirror the inline
  // player's column so the bar stays inside the story content area on
  // every device — never overlapping the sidebar.
  const floatStyle: React.CSSProperties = anchor
    ? { left: anchor.left, width: anchor.width }
    : { left: "50%", transform: "translateX(-50%)", width: "min(720px, calc(100vw - 1.5rem))" };

  return (
    <>
      <div
        ref={inlineRef}
        className="rounded-2xl bg-card/70 backdrop-blur-xl border border-border/60 p-3 sm:p-4 flex items-center gap-3 sm:gap-4"
      >
        <audio ref={audioRef} src={src} preload="metadata" />
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pauza" : "Audio versiyani tinglash"}
          className={cn(
            "h-11 w-11 sm:h-12 sm:w-12 rounded-full flex items-center justify-center shrink-0",
            "bg-foreground text-background transition-transform active:scale-95",
            "shadow-[0_4px_18px_-4px_hsl(var(--foreground)/0.4)]",
          )}
        >
          {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <Volume2 className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground">
              Audio versiya
            </span>
          </div>
          <div
            onClick={seek}
            className="relative h-1.5 rounded-full bg-muted cursor-pointer overflow-hidden"
          >
            <div
              className="absolute inset-y-0 left-0 bg-primary rounded-full transition-[width] duration-100"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-1 tabular-nums">
            <span>{fmt(current)}</span>
            <span>{fmt(duration)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={cycleRate}
          className="h-8 px-2.5 rounded-full text-[11px] font-semibold bg-muted text-foreground/80 hover:bg-muted/70 transition-colors tabular-nums shrink-0"
        >
          {rate}×
        </button>
      </div>

      {typeof document !== "undefined" &&
        createPortal(
          <div
            aria-hidden={!showFloating}
            style={floatStyle}
            className={cn(
              "fixed z-40 pointer-events-none",
              "bottom-[calc(env(safe-area-inset-bottom,0px)+76px)] md:bottom-6",
              "transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              showFloating ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
            )}
          >
            <div
              className={cn(
                "pointer-events-auto w-full mx-auto",
                "max-w-[720px]",
                "flex items-center gap-3 sm:gap-4 px-3 sm:px-5 py-3 rounded-2xl",
                "bg-card/95 backdrop-blur-2xl border border-border/70",
                "shadow-[0_24px_60px_-18px_hsl(var(--foreground)/0.35)]"
              )}
            >
              <button
                type="button"
                onClick={() => skip(-15)}
                aria-label="15s orqaga"
                className="hidden sm:flex h-10 w-10 rounded-full items-center justify-center text-foreground/70 hover:text-foreground hover:bg-muted/60 transition-colors shrink-0"
              >
                <Rewind className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={toggle}
                aria-label={playing ? "Pauza" : "Davom etish"}
                className={cn(
                  "h-12 w-12 sm:h-14 sm:w-14 rounded-full flex items-center justify-center shrink-0",
                  "bg-foreground text-background transition-transform active:scale-95",
                  "shadow-[0_6px_22px_-6px_hsl(var(--foreground)/0.45)]"
                )}
              >
                {playing ? <Pause className="h-5 w-5 sm:h-6 sm:w-6" /> : <Play className="h-5 w-5 sm:h-6 sm:w-6 ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={() => skip(15)}
                aria-label="15s oldinga"
                className="hidden sm:flex h-10 w-10 rounded-full items-center justify-center text-foreground/70 hover:text-foreground hover:bg-muted/60 transition-colors shrink-0"
              >
                <FastForward className="h-4 w-4" />
              </button>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground truncate">
                    Audio versiya
                  </span>
                  <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                    {fmt(current)} / {fmt(duration)}
                  </span>
                </div>
                <div
                  onClick={seek}
                  className="relative h-1.5 rounded-full bg-muted cursor-pointer overflow-hidden"
                >
                  <div
                    className="absolute inset-y-0 left-0 bg-primary rounded-full transition-[width] duration-100"
                    style={{ width: `${progress * 100}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={cycleRate}
                className="h-8 px-2.5 rounded-full text-[11px] font-semibold bg-muted text-foreground/80 hover:bg-muted/70 transition-colors tabular-nums shrink-0"
              >
                {rate}×
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
