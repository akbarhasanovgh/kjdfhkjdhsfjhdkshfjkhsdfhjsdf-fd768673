// ScrollPage — Instagram/YouTube-Shorts style vertical fullscreen feed.
// One item per viewport, snap-scroll, swipe up = next.
// Mixes 3 item kinds in a single endless feed: reels (autoplaying YT),
// wiki summaries, and "On this day / curiosity" facts.

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft, Sparkles, Play, BookOpen, Lightbulb, Clock,
  ExternalLink, Heart, Bookmark, Share2, ChevronUp, ChevronDown, Volume2, VolumeX,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useReels, type Reel } from "@/hooks/useReels";
import { useDiscoverFeed, type DiscoverItem } from "@/hooks/useDiscoverFeed";
import { useScrollFacts, type ScrollFact } from "@/hooks/useScrollFacts";
import { supabase } from "@/integrations/supabase/client";

type FeedKind = "reel" | "wiki" | "fact";
interface FeedNode {
  key: string;
  kind: FeedKind;
  reel?: Reel;
  wiki?: DiscoverItem;
  fact?: ScrollFact;
}

function interleave(reels: Reel[], wiki: DiscoverItem[], facts: ScrollFact[]): FeedNode[] {
  const nodes: FeedNode[] = [];
  const max = Math.max(reels.length, wiki.length, facts.length);
  for (let i = 0; i < max; i++) {
    if (reels[i]) nodes.push({ key: `r-${reels[i].id}`, kind: "reel", reel: reels[i] });
    if (facts[i]) nodes.push({ key: `f-${facts[i].id}`, kind: "fact", fact: facts[i] });
    if (wiki[i]) nodes.push({ key: `w-${wiki[i].id}`, kind: "wiki", wiki: wiki[i] });
  }
  return nodes;
}

// ─── Right action rail (Instagram-style) ────────────────────────────────────
function ActionRail({ liked, saved, muted, onLike, onSave, onShare, onMute, showMute }: {
  liked: boolean; saved: boolean; muted: boolean;
  onLike: () => void; onSave: () => void; onShare: () => void; onMute?: () => void;
  showMute?: boolean;
}) {
  const Btn = ({ active, onClick, children, label }: any) => (
    <button onClick={onClick} className="flex flex-col items-center gap-1 group">
      <div className={cn(
        "h-12 w-12 rounded-full flex items-center justify-center backdrop-blur-md transition-all",
        "bg-black/40 hover:bg-black/60 border border-white/10",
        active && "bg-primary/90 hover:bg-primary border-primary",
      )}>
        {children}
      </div>
      <span className="text-[10px] font-semibold text-white/90 drop-shadow">{label}</span>
    </button>
  );
  return (
    <div className="absolute right-3 sm:right-5 bottom-24 sm:bottom-28 z-20 flex flex-col gap-3.5">
      <Btn active={liked} onClick={onLike} label="Yoqdi">
        <Heart className={cn("h-5 w-5 text-white", liked && "fill-white")} />
      </Btn>
      <Btn active={saved} onClick={onSave} label="Saqlash">
        <Bookmark className={cn("h-5 w-5 text-white", saved && "fill-white")} />
      </Btn>
      <Btn onClick={onShare} label="Ulash">
        <Share2 className="h-5 w-5 text-white" />
      </Btn>
      {showMute && (
        <Btn onClick={onMute} label={muted ? "Ovoz" : "O'chir"}>
          {muted ? <VolumeX className="h-5 w-5 text-white" /> : <Volume2 className="h-5 w-5 text-white" />}
        </Btn>
      )}
    </div>
  );
}

// ─── Slide variants (full viewport each) ────────────────────────────────────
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
    `&mute=${muted ? 1 : 0}&autoplay=${isActive ? 1 : 0}`;

  return (
    <div className="absolute inset-0 bg-black flex items-center justify-center">
      {/* Letterboxed video — covers center, no crop */}
      <div className="relative w-full h-full max-w-[min(100%,calc(100dvh*9/16))] mx-auto">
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
      {/* Bottom info gradient */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-5 sm:p-8 pr-20 sm:pr-28 bg-gradient-to-t from-black/90 via-black/40 to-transparent">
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

function WikiSlide({ wiki }: { wiki: DiscoverItem }) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Blurred bg */}
      {wiki.image ? (
        <>
          <img src={wiki.image} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-50" />
          <div className="absolute inset-0 bg-background/40" />
        </>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-violet-500/10 to-sky-500/10" />
      )}
      {/* Content card */}
      <div className="relative z-10 h-full w-full flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-[min(92vw,560px)] max-h-[88dvh] overflow-y-auto rounded-3xl bg-card/95 backdrop-blur-xl border border-border/60 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.45)]">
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
            {wiki.summary && (<p className="mt-2 text-sm sm:text-base text-muted-foreground leading-relaxed">{wiki.summary}</p>)}
            <p className="mt-4 text-[15px] leading-[1.7] text-foreground/90 line-clamp-[10]">{wiki.body}</p>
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

function FactSlide({ fact }: { fact: ScrollFact }) {
  const isHistory = fact.category === "history";
  return (
    <div className="absolute inset-0 overflow-hidden">
      {fact.image ? (
        <>
          <img src={fact.image} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover scale-110 blur-3xl opacity-60" />
          <div className="absolute inset-0 bg-black/55" />
        </>
      ) : (
        <div className={cn(
          "absolute inset-0",
          isHistory
            ? "bg-gradient-to-br from-amber-500/30 via-orange-600/30 to-rose-600/30"
            : "bg-gradient-to-br from-violet-600/30 via-indigo-600/30 to-sky-600/30",
        )} />
      )}
      <div className="relative z-10 h-full w-full flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-[min(92vw,560px)] text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "inline-flex items-center gap-2 px-4 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider mb-6 backdrop-blur",
              isHistory ? "bg-amber-500/30 text-amber-50 border border-amber-300/40"
                        : "bg-violet-500/30 text-violet-50 border border-violet-300/40",
            )}
          >
            {isHistory ? <Clock className="h-3.5 w-3.5" /> : <Lightbulb className="h-3.5 w-3.5" />}
            {isHistory ? "Bugun tarixda" : "Qiziq fakt"}
            {fact.year && <span className="ml-1 tabular-nums">· {fact.year}</span>}
          </motion.div>
          {fact.image && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="mb-6 mx-auto rounded-3xl overflow-hidden max-w-sm shadow-2xl"
            >
              <img src={fact.image} alt={fact.title} className="w-full h-auto max-h-[40dvh] object-cover" />
            </motion.div>
          )}
          <motion.h2
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="text-2xl sm:text-4xl font-semibold tracking-[-0.035em] leading-[1.1] text-white drop-shadow-lg"
          >
            {fact.title}
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 text-[15px] sm:text-[17px] leading-[1.6] text-white/90 max-w-[480px] mx-auto drop-shadow"
          >
            {fact.body}
          </motion.p>
          {fact.source_url && (
            <a href={fact.source_url} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 mt-5 text-sm text-white/80 hover:text-white underline-offset-4 hover:underline">
              {fact.source_label} <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────
type Filter = "all" | "reel" | "wiki" | "fact";
const FILTERS: { id: Filter; label: string; icon: any }[] = [
  { id: "all",  label: "Barchasi",  icon: Sparkles },
  { id: "reel", label: "Videolar",  icon: Play },
  { id: "wiki", label: "Maqolalar", icon: BookOpen },
  { id: "fact", label: "Faktlar",   icon: Lightbulb },
];

export default function ScrollPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [activeIdx, setActiveIdx] = useState(0);
  const [muted, setMuted] = useState(true);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);

  const reelsQ = useReels();
  const wikiQ = useDiscoverFeed({ tag: null, seed: 1 });
  const factsQ = useScrollFacts();

  const nodes = useMemo(() => {
    const all = interleave(reelsQ.data ?? [], wikiQ.data?.items ?? [], factsQ.data ?? []);
    return filter === "all" ? all : all.filter((n) => n.kind === filter);
  }, [filter, reelsQ.data, wikiQ.data, factsQ.data]);

  // Reset to top when filter changes
  useEffect(() => {
    containerRef.current?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    setActiveIdx(0);
  }, [filter]);

  // Detect active slide via IntersectionObserver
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

  // Keyboard nav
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

  const toggleSet = (s: Set<string>, k: string) => {
    const next = new Set(s);
    next.has(k) ? next.delete(k) : next.add(k);
    return next;
  };

  const onShare = async (n: FeedNode) => {
    const title = n.reel?.title ?? n.wiki?.title ?? n.fact?.title ?? "Scroll";
    const url = n.fact?.source_url ?? n.wiki?.source_url ?? window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title, url }); } catch {}
    } else {
      try { await navigator.clipboard.writeText(url); } catch {}
    }
  };

  const loading = reelsQ.isLoading && wikiQ.isLoading && factsQ.isLoading;

  return (
    <div className="fixed inset-0 bg-black overflow-hidden">
      {/* Top bar */}
      <div className="absolute top-0 inset-x-0 z-30 bg-gradient-to-b from-black/70 via-black/30 to-transparent">
        <div className="flex items-center gap-3 px-4 sm:px-6 pt-3 pb-2">
          <Button asChild variant="ghost" size="icon" className="rounded-full text-white hover:bg-white/10 hover:text-white shrink-0">
            <Link to="/home"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <h1 className="text-white text-lg sm:text-xl font-semibold tracking-[-0.025em] flex items-center gap-1.5">
            Scroll
            <motion.span animate={{ rotate: [0, 12, -8, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}>✨</motion.span>
          </h1>
          <div className="flex-1" />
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

      {/* Vertical snap feed */}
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
          className="h-[100dvh] w-full overflow-y-auto snap-y snap-mandatory overscroll-contain scroll-smooth scrollbar-none"
          style={{ scrollbarWidth: "none" }}
        >
          {nodes.map((n, i) => (
            <section
              key={n.key}
              data-idx={i}
              className="snap-start snap-always relative h-[100dvh] w-full"
            >
              {n.kind === "reel" && n.reel && (
                <ReelSlide reel={n.reel} isActive={i === activeIdx} muted={muted} onToggleMute={() => setMuted((m) => !m)} />
              )}
              {n.kind === "wiki" && n.wiki && <WikiSlide wiki={n.wiki} />}
              {n.kind === "fact" && n.fact && <FactSlide fact={n.fact} />}

              <ActionRail
                liked={liked.has(n.key)}
                saved={saved.has(n.key)}
                muted={muted}
                showMute={n.kind === "reel"}
                onLike={() => setLiked((s) => toggleSet(s, n.key))}
                onSave={() => setSaved((s) => toggleSet(s, n.key))}
                onShare={() => onShare(n)}
                onMute={() => setMuted((m) => !m)}
              />
            </section>
          ))}
        </div>
      )}

      {/* Desktop nav arrows */}
      {nodes.length > 0 && (
        <div className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 flex-col gap-2.5">
          <Button variant="ghost" size="icon" onClick={() => goto(-1)} disabled={activeIdx === 0}
            className="rounded-full text-white bg-white/10 hover:bg-white/20 hover:text-white backdrop-blur disabled:opacity-30">
            <ChevronUp className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => goto(1)} disabled={activeIdx === nodes.length - 1}
            className="rounded-full text-white bg-white/10 hover:bg-white/20 hover:text-white backdrop-blur disabled:opacity-30">
            <ChevronDown className="h-5 w-5" />
          </Button>
        </div>
      )}

      {/* Counter */}
      {nodes.length > 0 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 text-white/80 text-[11px] tabular-nums px-3 py-1 rounded-full bg-black/40 backdrop-blur">
          {activeIdx + 1} / {nodes.length}
        </div>
      )}
    </div>
  );
}
