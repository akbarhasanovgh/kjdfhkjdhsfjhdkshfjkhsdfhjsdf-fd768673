// ScrollPage — vertical short-form feed embedded INSIDE the app sidebar layout.
// Mixes admin-curated YouTube reels and Wikipedia summaries.
// No social actions (like/save/share/comment) — purely content consumption.

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Play, BookOpen, Volume2, VolumeX, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useReels, type Reel } from "@/hooks/useReels";
import { useDiscoverFeed, type DiscoverItem } from "@/hooks/useDiscoverFeed";
import { supabase } from "@/integrations/supabase/client";

type FeedKind = "reel" | "wiki";
interface FeedNode {
  key: string;
  kind: FeedKind;
  reel?: Reel;
  wiki?: DiscoverItem;
}

function interleave(reels: Reel[], wiki: DiscoverItem[]): FeedNode[] {
  const nodes: FeedNode[] = [];
  const max = Math.max(reels.length, wiki.length);
  for (let i = 0; i < max; i++) {
    if (reels[i]) nodes.push({ key: `r-${reels[i].id}`, kind: "reel", reel: reels[i] });
    if (wiki[i]) nodes.push({ key: `w-${wiki[i].id}`, kind: "wiki", wiki: wiki[i] });
  }
  return nodes;
}

// ─── Reel slide (autoplay YouTube) ──────────────────────────────────────────
function ReelSlide({ reel, isActive, muted, onToggleMute }: {
  reel: Reel; isActive: boolean; muted: boolean; onToggleMute: () => void;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const viewedRef = useRef(false);

  const send = (func: string, args: any[] = []) =>
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args }), "*",
    );

  useEffect(() => {
    if (isActive) {
      send("playVideo");
      muted ? send("mute") : send("unMute");
      if (!viewedRef.current) {
        viewedRef.current = true;
        supabase.rpc("increment_reel_view", { target_reel_id: reel.id }).then(() => {});
      }
    } else {
      send("pauseVideo");
      send("seekTo", [0, true]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, muted]);

  const src =
    `https://www.youtube.com/embed/${reel.youtube_video_id}` +
    `?enablejsapi=1&playsinline=1&modestbranding=1&rel=0&loop=1` +
    `&playlist=${reel.youtube_video_id}&cc_load_policy=1&hl=uz&controls=0&iv_load_policy=3` +
    `&mute=${muted ? 1 : 0}&autoplay=1`;

  return (
    <div className="absolute inset-0 bg-black flex items-center justify-center">
      <div className="relative w-full h-full max-w-[min(100%,calc(100%*9/16))] mx-auto">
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
      {/* Mute toggle */}
      <button
        onClick={onToggleMute}
        className="absolute top-4 right-4 z-20 h-10 w-10 rounded-full bg-black/50 backdrop-blur border border-white/15 flex items-center justify-center text-white hover:bg-black/70 transition"
        aria-label={muted ? "Ovozni yoqish" : "Ovozni o'chirish"}
      >
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>
      {/* Bottom info */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-5 sm:p-7 bg-gradient-to-t from-black/90 via-black/40 to-transparent">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/90 text-primary-foreground text-[10px] font-bold uppercase tracking-wider mb-2">
          <Play className="h-3 w-3 fill-current" /> Video
        </div>
        <h2 className="text-white text-lg sm:text-2xl font-semibold tracking-[-0.02em] leading-tight max-w-3xl drop-shadow-md">
          {reel.title}
        </h2>
        {reel.description && (
          <p className="text-white/85 text-sm mt-2 max-w-2xl line-clamp-2 drop-shadow">{reel.description}</p>
        )}
      </div>
    </div>
  );
}

// ─── Wiki slide ─────────────────────────────────────────────────────────────
function WikiSlide({ wiki }: { wiki: DiscoverItem }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="absolute inset-0 overflow-hidden">
      {wiki.image ? (
        <>
          <img src={wiki.image} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-50" />
          <div className="absolute inset-0 bg-background/40" />
        </>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-violet-500/10 to-sky-500/10" />
      )}
      <div className="relative z-10 h-full w-full flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-[min(92%,560px)] max-h-[88%] overflow-y-auto rounded-3xl bg-card/95 backdrop-blur-xl border border-border/60 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.45)]">
          {wiki.image && (
            <div className="aspect-[16/9] bg-muted overflow-hidden rounded-t-3xl">
              <img src={wiki.image} alt={wiki.title} className="w-full h-full object-cover" />
            </div>
          )}
          <div className="p-5 sm:p-7">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-foreground/10 text-foreground text-[10px] font-bold uppercase tracking-wider mb-3">
              <BookOpen className="h-3 w-3" /> {wiki.source_label}
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] leading-tight">{wiki.title}</h2>
            {wiki.summary && (
              <p className="mt-2 text-sm sm:text-base text-muted-foreground leading-relaxed">{wiki.summary}</p>
            )}
            <p className={cn(
              "mt-4 text-[15px] leading-[1.7] text-foreground/90",
              !expanded && "line-clamp-[8]",
            )}>
              {wiki.body}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-5">
              <Button
                size="sm"
                variant={expanded ? "outline" : "default"}
                onClick={() => setExpanded((v) => !v)}
                className="rounded-full"
              >
                {expanded ? "Yig'ish" : "To'liq o'qish"}
              </Button>
              {wiki.source_url && (
                <Button asChild size="sm" variant="ghost" className="rounded-full">
                  <a href={wiki.source_url} target="_blank" rel="noopener noreferrer">
                    Manba <ExternalLink className="h-3.5 w-3.5 ml-1" />
                  </a>
                </Button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 mt-4">
              {wiki.hashtags.slice(0, 4).map((t) => (
                <span key={t} className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{t}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────
type Filter = "all" | "reel" | "wiki";
const FILTERS: { id: Filter; label: string; icon: any }[] = [
  { id: "all",  label: "Barchasi",  icon: Sparkles },
  { id: "reel", label: "Videolar",  icon: Play },
  { id: "wiki", label: "Maqolalar", icon: BookOpen },
];

export default function ScrollPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [activeIdx, setActiveIdx] = useState(0);
  const [muted, setMuted] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const reelsQ = useReels();
  const wikiQ = useDiscoverFeed({ tag: null, seed: 1 });

  const nodes = useMemo(() => {
    const all = interleave(reelsQ.data ?? [], wikiQ.data?.items ?? []);
    return filter === "all" ? all : all.filter((n) => n.kind === filter);
  }, [filter, reelsQ.data, wikiQ.data]);

  useEffect(() => {
    containerRef.current?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    setActiveIdx(0);
  }, [filter]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) {
        const idx = Number((visible.target as HTMLElement).dataset.idx);
        if (!Number.isNaN(idx)) setActiveIdx(idx);
      }
    }, { root: el, threshold: [0.6] });
    el.querySelectorAll("[data-idx]").forEach((s) => obs.observe(s));
    return () => obs.disconnect();
  }, [nodes.length]);

  const goto = (delta: number) => {
    const el = containerRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(nodes.length - 1, activeIdx + delta));
    el.scrollTo({ top: next * el.clientHeight, behavior: "smooth" });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "j") { e.preventDefault(); goto(1); }
      else if (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "k") { e.preventDefault(); goto(-1); }
      else if (e.key === "m") setMuted((m) => !m);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, nodes.length]);

  const loading = reelsQ.isLoading && wikiQ.isLoading;

  return (
    <SidebarLayout>
      <div className="relative h-[calc(100dvh-4rem)] sm:h-[calc(100dvh-4rem)] bg-black overflow-hidden rounded-none">
        {/* Top bar */}
        <div className="absolute top-0 inset-x-0 z-30 bg-gradient-to-b from-black/70 via-black/30 to-transparent">
          <div className="px-4 sm:px-6 pt-3 pb-2 flex items-center gap-3">
            <h1 className="text-white text-lg sm:text-xl font-semibold tracking-[-0.025em] flex items-center gap-1.5">
              Scroll
              <motion.span animate={{ rotate: [0, 12, -8, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}>✨</motion.span>
            </h1>
          </div>
          <div className="px-4 sm:px-6 pb-3 flex gap-2 overflow-x-auto scrollbar-none">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 h-8 text-[12.5px] font-semibold transition-all backdrop-blur",
                  filter === f.id
                    ? "bg-white text-black"
                    : "bg-white/10 text-white hover:bg-white/20",
                )}
              >
                <f.icon className="h-3.5 w-3.5" />
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-full w-full flex items-center justify-center text-white/70 text-sm">Yuklanmoqda…</div>
        ) : nodes.length === 0 ? (
          <div className="h-full w-full flex flex-col items-center justify-center text-white/80 text-center px-6">
            <div className="text-5xl mb-3">🌱</div>
            <p>Hozircha kontent yo'q.</p>
          </div>
        ) : (
          <div
            ref={containerRef}
            className="h-full w-full overflow-y-auto snap-y snap-mandatory overscroll-contain scroll-smooth scrollbar-none"
            style={{ scrollbarWidth: "none" }}
          >
            {nodes.map((n, i) => (
              <section
                key={n.key}
                data-idx={i}
                className="snap-start snap-always relative h-full w-full"
                style={{ height: "100%" }}
              >
                {n.kind === "reel" && n.reel && (
                  <ReelSlide reel={n.reel} isActive={i === activeIdx} muted={muted} onToggleMute={() => setMuted((m) => !m)} />
                )}
                {n.kind === "wiki" && n.wiki && <WikiSlide wiki={n.wiki} />}
              </section>
            ))}
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
