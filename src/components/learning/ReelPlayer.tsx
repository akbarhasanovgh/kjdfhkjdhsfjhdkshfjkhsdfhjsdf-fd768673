// ReelsFeed — Instagram-style vertical scrolling reels.
// Each card is a full-viewport YouTube embed that autoplays when in view
// and pauses when out. Native YouTube captions are enabled (cc_load_policy=1).
// Swipe / scroll up to advance to the next clip.

import { useEffect, useRef, useState } from "react";
import { X, ChevronUp, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Reel } from "@/hooks/useReels";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  reels: Reel[];
  initialIndex?: number;
  onClose: () => void;
}

function ReelSlide({ reel, isActive }: { reel: Reel; isActive: boolean }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const viewedRef = useRef(false);

  // postMessage commands to control YT iframe (no API import needed).
  const send = (func: string) => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args: [] }),
      "*",
    );
  };

  useEffect(() => {
    if (isActive) {
      send("playVideo");
      if (!viewedRef.current) {
        viewedRef.current = true;
        supabase.rpc("increment_reel_view", { target_reel_id: reel.id }).then(() => {});
      }
    } else {
      send("pauseVideo");
      send("seekTo");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  // enablejsapi=1 lets us postMessage; cc_load_policy=1 forces native captions.
  const src =
    `https://www.youtube.com/embed/${reel.youtube_video_id}` +
    `?enablejsapi=1&playsinline=1&modestbranding=1&rel=0` +
    `&cc_load_policy=1&hl=uz&controls=1&iv_load_policy=3` +
    `&autoplay=${isActive ? 1 : 0}`;

  return (
    <section className="snap-start snap-always h-[100dvh] w-full relative flex items-center justify-center bg-black">
      <div className="relative w-full h-full max-w-[min(100%,calc(100dvh*16/9))] aspect-video mx-auto">
        <iframe
          ref={iframeRef}
          src={src}
          title={reel.title}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full"
          frameBorder={0}
        />
      </div>

      {/* Title overlay (bottom) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 sm:p-8 bg-gradient-to-t from-black/85 via-black/40 to-transparent">
        <h2 className="text-white text-lg sm:text-2xl font-semibold tracking-[-0.02em] leading-tight max-w-3xl">
          {reel.title}
        </h2>
        {reel.description && (
          <p className="text-white/80 text-sm mt-1.5 max-w-2xl line-clamp-2">
            {reel.description}
          </p>
        )}
      </div>
    </section>
  );
}

export function ReelsFeed({ reels, initialIndex = 0, onClose }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(initialIndex);

  // Scroll to initial reel on mount.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollTo({ top: initialIndex * el.clientHeight, behavior: "instant" as ScrollBehavior });
  }, [initialIndex]);

  // Detect which slide is currently in view.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) {
          const idx = Number((visible.target as HTMLElement).dataset.idx);
          if (!Number.isNaN(idx)) setActiveIdx(idx);
        }
      },
      { root: el, threshold: [0.6] },
    );
    el.querySelectorAll("[data-idx]").forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [reels.length]);

  // Lock body scroll while open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const goto = (delta: number) => {
    const el = containerRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(reels.length - 1, activeIdx + delta));
    el.scrollTo({ top: next * el.clientHeight, behavior: "smooth" });
  };

  // Keyboard nav.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "j") { e.preventDefault(); goto(1); }
      else if (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "k") { e.preventDefault(); goto(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, reels.length]);

  return (
    <div className="fixed inset-0 z-[100] bg-black">
      <div
        ref={containerRef}
        className="h-[100dvh] w-full overflow-y-auto snap-y snap-mandatory overscroll-contain scroll-smooth scrollbar-none"
        style={{ scrollbarWidth: "none" }}
      >
        {reels.map((r, i) => (
          <div key={r.id} data-idx={i}>
            <ReelSlide reel={r} isActive={i === activeIdx} />
          </div>
        ))}
      </div>

      {/* Top: close + counter */}
      <div className="absolute top-0 inset-x-0 z-10 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/60 to-transparent">
        <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full text-white hover:bg-white/10 hover:text-white">
          <X className="h-5 w-5" />
        </Button>
        <span className="text-white/80 text-xs tabular-nums px-2 py-1 rounded-full bg-black/30 backdrop-blur">
          {activeIdx + 1} / {reels.length}
        </span>
      </div>

      {/* Right rail: prev / next (desktop) */}
      <div className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-10 flex-col gap-3">
        <Button
          variant="ghost" size="icon"
          onClick={() => goto(-1)} disabled={activeIdx === 0}
          className={cn("rounded-full text-white bg-white/10 hover:bg-white/20 hover:text-white backdrop-blur disabled:opacity-30")}
        >
          <ChevronUp className="h-5 w-5" />
        </Button>
        <Button
          variant="ghost" size="icon"
          onClick={() => goto(1)} disabled={activeIdx === reels.length - 1}
          className={cn("rounded-full text-white bg-white/10 hover:bg-white/20 hover:text-white backdrop-blur disabled:opacity-30")}
        >
          <ChevronDown className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
