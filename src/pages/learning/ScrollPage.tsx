// ScrollPage — purposeful "doomscrolling": a single endless feed mixing
// short videos (Reels), wiki summaries, and "On this day / curiosity" facts.
// Tap any item -> centered half-screen player/reader (50% width on desktop)
// with the feed still visible behind. Designed to be addictive AND useful.

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Sparkles, X, Play, BookOpen, Lightbulb, Clock, ExternalLink, Bookmark } from "lucide-react";
import { Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useReels, type Reel } from "@/hooks/useReels";
import { useDiscoverFeed, type DiscoverItem } from "@/hooks/useDiscoverFeed";
import { useScrollFacts, type ScrollFact } from "@/hooks/useScrollFacts";
import { WordSavePopup } from "@/components/learning/WordSavePopup";

type FeedKind = "reel" | "wiki" | "fact";
interface FeedNode {
  key: string;
  kind: FeedKind;
  reel?: Reel;
  wiki?: DiscoverItem;
  fact?: ScrollFact;
}

// Deterministic shuffle so feed feels fresh per session but stable on re-renders.
function interleave(reels: Reel[], wiki: DiscoverItem[], facts: ScrollFact[]): FeedNode[] {
  const nodes: FeedNode[] = [];
  const max = Math.max(reels.length, wiki.length, facts.length);
  for (let i = 0; i < max; i++) {
    if (facts[i]) nodes.push({ key: `f-${facts[i].id}`, kind: "fact", fact: facts[i] });
    if (reels[i]) nodes.push({ key: `r-${reels[i].id}`, kind: "reel", reel: reels[i] });
    if (wiki[i]) nodes.push({ key: `w-${wiki[i].id}`, kind: "wiki", wiki: wiki[i] });
  }
  return nodes;
}

// ─── Card variants ──────────────────────────────────────────────────────────
function ReelCard({ reel, onOpen, idx }: { reel: Reel; onOpen: () => void; idx: number }) {
  const thumb = reel.thumbnail_url || `https://i.ytimg.com/vi/${reel.youtube_video_id}/hqdefault.jpg`;
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: (idx % 6) * 0.04 }}
      whileHover={{ y: -3 }}
      className="group relative block w-full text-left rounded-3xl overflow-hidden bg-card border border-border/60 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.18)] hover:shadow-[0_24px_70px_-20px_rgba(0,0,0,0.35)] transition-all"
    >
      <div className="relative aspect-[4/5] bg-muted overflow-hidden">
        <img src={thumb} alt={reel.title} loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-700" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
        <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/90 text-primary-foreground text-[10px] font-bold uppercase tracking-wider backdrop-blur">
          <Play className="h-3 w-3 fill-current" /> Video
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0.7 }}
            whileHover={{ scale: 1.1, opacity: 1 }}
            className="h-16 w-16 rounded-full bg-white/95 backdrop-blur flex items-center justify-center shadow-2xl"
          >
            <Play className="h-6 w-6 ml-1 fill-black text-black" />
          </motion.div>
        </div>
        <div className="absolute bottom-0 inset-x-0 p-4">
          <h3 className="text-white text-[15px] font-semibold tracking-[-0.02em] leading-snug line-clamp-2 drop-shadow-md">{reel.title}</h3>
          {reel.duration_seconds && (
            <div className="mt-2 inline-flex items-center gap-1 text-white/80 text-[11px]">
              <Clock className="h-3 w-3" /> {Math.floor(reel.duration_seconds / 60)}:{String(reel.duration_seconds % 60).padStart(2, "0")}
            </div>
          )}
        </div>
      </div>
    </motion.button>
  );
}

function WikiCard({ wiki, onOpen, idx }: { wiki: DiscoverItem; onOpen: () => void; idx: number }) {
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: (idx % 6) * 0.04 }}
      whileHover={{ y: -3 }}
      className="group relative block w-full text-left rounded-3xl overflow-hidden bg-card border border-border/60 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.18)] hover:shadow-[0_24px_70px_-20px_rgba(0,0,0,0.35)] transition-all"
    >
      {wiki.image && (
        <div className="relative aspect-[4/3] bg-muted overflow-hidden">
          <img src={wiki.image} alt={wiki.title} loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700" />
          <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background/90 backdrop-blur text-[10px] font-bold uppercase tracking-wider">
            <BookOpen className="h-3 w-3" /> O'qish
          </div>
        </div>
      )}
      <div className="p-5 space-y-2">
        <h3 className="text-[16px] font-semibold tracking-[-0.025em] leading-snug line-clamp-2">{wiki.title}</h3>
        {wiki.summary && (<p className="text-[13px] text-muted-foreground leading-relaxed line-clamp-3">{wiki.summary}</p>)}
        <div className="flex flex-wrap gap-1 pt-1">
          {wiki.hashtags.slice(0, 3).map((t) => (
            <span key={t} className="text-[11px] text-primary font-medium">{t}</span>
          ))}
          {wiki.glosses.length > 0 && (
            <span className="ml-auto inline-flex items-center gap-1 text-[10.5px] text-muted-foreground">
              <Sparkles className="h-3 w-3" /> {wiki.glosses.length} so'z
            </span>
          )}
        </div>
      </div>
    </motion.button>
  );
}

function FactCard({ fact, onOpen, idx }: { fact: ScrollFact; onOpen: () => void; idx: number }) {
  const isHistory = fact.category === "history";
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: (idx % 6) * 0.04 }}
      whileHover={{ y: -3 }}
      className={cn(
        "group relative block w-full text-left rounded-3xl overflow-hidden border border-border/60 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.18)] hover:shadow-[0_24px_70px_-20px_rgba(0,0,0,0.35)] transition-all",
        isHistory
          ? "bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 dark:from-amber-950/40 dark:via-orange-950/30 dark:to-rose-950/30"
          : "bg-gradient-to-br from-violet-50 via-indigo-50 to-sky-50 dark:from-violet-950/40 dark:via-indigo-950/30 dark:to-sky-950/30",
      )}
    >
      {fact.image && (
        <div className="relative aspect-[16/10] bg-muted overflow-hidden">
          <img src={fact.image} alt={fact.title} loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700" />
        </div>
      )}
      <div className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <div className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
            isHistory ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-violet-500/15 text-violet-700 dark:text-violet-300",
          )}>
            {isHistory ? <Clock className="h-3 w-3" /> : <Lightbulb className="h-3 w-3" />}
            {isHistory ? "Bugun tarixda" : "Qiziq fakt"}
          </div>
          {fact.year && (
            <span className="text-[11px] font-bold tabular-nums text-foreground/60">{fact.year}</span>
          )}
        </div>
        <h3 className="text-[17px] font-semibold tracking-[-0.025em] leading-snug line-clamp-3">{fact.title}</h3>
        <p className="text-[13px] text-muted-foreground leading-relaxed line-clamp-3">{fact.body}</p>
      </div>
    </motion.button>
  );
}

// ─── Centered half-screen modal player/reader ───────────────────────────────
function CenteredModal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-8"
        onClick={onClose}
      >
        {/* Soft backdrop — feed still visible */}
        <div className="absolute inset-0 bg-background/55 backdrop-blur-md" />
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[min(92vw,640px)] sm:max-w-[min(56vw,720px)] max-h-[88vh] overflow-hidden rounded-3xl bg-card border border-border/70 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.5)] flex flex-col"
        >
          <Button
            variant="ghost" size="icon"
            onClick={onClose}
            className="absolute top-3 right-3 z-20 rounded-full bg-background/80 backdrop-blur hover:bg-background"
          >
            <X className="h-4 w-4" />
          </Button>
          {children}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function ReelModalBody({ reel }: { reel: Reel }) {
  const src =
    `https://www.youtube.com/embed/${reel.youtube_video_id}` +
    `?autoplay=1&playsinline=1&modestbranding=1&rel=0&cc_load_policy=1&hl=uz&iv_load_policy=3`;
  return (
    <>
      <div className="aspect-video bg-black w-full">
        <iframe src={src} title={reel.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="w-full h-full" frameBorder={0} />
      </div>
      <div className="p-5 sm:p-6 overflow-y-auto">
        <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.025em] leading-tight">{reel.title}</h2>
        {reel.description && (<p className="mt-2 text-sm text-muted-foreground leading-relaxed">{reel.description}</p>)}
      </div>
    </>
  );
}

function WikiModalBody({ wiki }: { wiki: DiscoverItem }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const sections = wiki.sections?.length ? wiki.sections : [{ type: "paragraph" as const, text: wiki.body }];
  return (
    <div className="overflow-y-auto">
      {wiki.image && (
        <div className="aspect-[16/9] bg-muted overflow-hidden">
          <img src={wiki.image} alt={wiki.title} className="w-full h-full object-cover" />
        </div>
      )}
      <article className="p-5 sm:p-7" ref={bodyRef}>
        <Badge variant="outline" className="rounded-full text-[10px] uppercase tracking-wider">{wiki.source_label}</Badge>
        <h2 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-[-0.03em] leading-tight">{wiki.title}</h2>
        {wiki.summary && (<p className="mt-2 text-sm sm:text-base text-muted-foreground leading-relaxed">{wiki.summary}</p>)}
        <div className="mt-5 space-y-3 selection:bg-primary/20">
          {sections.map((s, i) => {
            if (s.type === "heading") return <h3 key={i} className="text-lg font-semibold tracking-[-0.02em] mt-4">{s.text}</h3>;
            if (s.type === "image") return (
              <figure key={i} className="my-3"><img src={s.src} alt={s.caption} className="rounded-2xl w-full" /></figure>
            );
            return <p key={i} className="text-[15px] leading-[1.7] text-foreground/90">{s.text}</p>;
          })}
        </div>
        <WordSavePopup containerRef={bodyRef} source="discover" sourceContext={wiki.title} />
      </article>
    </div>
  );
}

function FactModalBody({ fact }: { fact: ScrollFact }) {
  return (
    <div className="overflow-y-auto">
      {fact.image && (
        <div className="aspect-[16/9] bg-muted overflow-hidden">
          <img src={fact.image} alt={fact.title} className="w-full h-full object-cover" />
        </div>
      )}
      <div className="p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2">
          <Badge className="rounded-full" variant="secondary">
            {fact.category === "history" ? "Bugun tarixda" : "Qiziq fakt"}
          </Badge>
          {fact.year && <span className="text-sm font-bold tabular-nums text-muted-foreground">{fact.year}</span>}
        </div>
        <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] leading-tight">{fact.title}</h2>
        <p className="text-[15px] leading-[1.7] text-foreground/90">{fact.body}</p>
        {fact.source_url && (
          <a href={fact.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
            Manba <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        <p className="text-xs text-muted-foreground pt-2 border-t border-border/50">
          💡 Har kuni yangi tarix va faktlar — befoyda emas, foydali doomscrolling.
        </p>
      </div>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────
type Filter = "all" | "reel" | "wiki" | "fact";

export default function ScrollPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<FeedNode | null>(null);

  const reelsQ = useReels();
  const wikiQ = useDiscoverFeed({ tag: null, seed: 1 });
  const factsQ = useScrollFacts();

  const nodes = useMemo(() => {
    const reels = reelsQ.data ?? [];
    const wiki = wikiQ.data?.items ?? [];
    const facts = factsQ.data ?? [];
    const all = interleave(reels, wiki, facts);
    if (filter === "all") return all;
    return all.filter((n) => n.kind === filter);
  }, [filter, reelsQ.data, wikiQ.data, factsQ.data]);

  const loading = reelsQ.isLoading && wikiQ.isLoading && factsQ.isLoading;

  return (
    <SidebarLayout>
      <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/30">
        <header className="sticky top-0 z-30 backdrop-blur-xl bg-background/85 border-b border-border/60">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex items-center gap-3">
            <Button asChild variant="ghost" size="icon" className="rounded-full shrink-0">
              <Link to="/home"><ArrowLeft className="h-4 w-4" /></Link>
            </Button>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.035em] flex items-center gap-2">
                Scroll
                <motion.span
                  animate={{ rotate: [0, 12, -8, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                  className="inline-block"
                >✨</motion.span>
              </h1>
              <p className="text-xs sm:text-[13px] text-muted-foreground truncate">
                Foydali doomscrolling — videolar, faktlar, bilim. Har scroll — yangi narsa.
              </p>
            </div>
          </div>
          <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-3 flex gap-2 overflow-x-auto scrollbar-none">
            {([
              { id: "all" as Filter, label: "Barchasi", icon: Sparkles },
              { id: "reel" as Filter, label: "Videolar", icon: Play },
              { id: "wiki" as Filter, label: "Maqolalar", icon: BookOpen },
              { id: "fact" as Filter, label: "Faktlar", icon: Lightbulb },
            ]).map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 h-9 text-[13px] font-medium transition-all",
                  filter === f.id
                    ? "bg-foreground text-background shadow-md"
                    : "bg-muted/70 text-foreground hover:bg-muted",
                )}
              >
                <f.icon className="h-3.5 w-3.5" />
                {f.label}
              </button>
            ))}
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {loading ? (
            <div className="min-h-[60vh] flex items-center justify-center text-muted-foreground text-sm">Yuklanmoqda…</div>
          ) : nodes.length === 0 ? (
            <div className="min-h-[50vh] flex flex-col items-center justify-center text-center">
              <div className="text-5xl mb-3">🌱</div>
              <p className="text-muted-foreground">Hozircha kontent yo'q. Tez kunda yangilanadi.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {nodes.map((n, idx) => {
                if (n.kind === "reel" && n.reel) return <ReelCard key={n.key} reel={n.reel} idx={idx} onOpen={() => setOpen(n)} />;
                if (n.kind === "wiki" && n.wiki) return <WikiCard key={n.key} wiki={n.wiki} idx={idx} onOpen={() => setOpen(n)} />;
                if (n.kind === "fact" && n.fact) return <FactCard key={n.key} fact={n.fact} idx={idx} onOpen={() => setOpen(n)} />;
                return null;
              })}
            </div>
          )}
        </main>

        {open && (
          <CenteredModal onClose={() => setOpen(null)}>
            {open.kind === "reel" && open.reel && <ReelModalBody reel={open.reel} />}
            {open.kind === "wiki" && open.wiki && <WikiModalBody wiki={open.wiki} />}
            {open.kind === "fact" && open.fact && <FactModalBody fact={open.fact} />}
          </CenteredModal>
        )}
      </div>
    </SidebarLayout>
  );
}
