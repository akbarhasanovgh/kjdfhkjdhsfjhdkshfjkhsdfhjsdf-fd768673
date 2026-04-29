// MemesPage — Memlar: a vertical, snap-scroll feed of learning memes.
// Each card shows a meme (image optional) + caption with target vocab
// words underlined. Hovering/tapping an underlined word opens WordPopover.

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Sparkles, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useMemes, useTrackMemeView, MEME_THEMES, type Meme, type MemeTheme } from "@/hooks/useMemes";
import { WordPopover } from "@/components/experiments/WordPopover";
import type { StoryGloss } from "@/hooks/useAiStories";

function buildLemmaMap(glosses: StoryGloss[]) {
  const map = new Map<string, StoryGloss>();
  for (const g of glosses ?? []) {
    if (!g?.word) continue;
    const w = g.word.toLowerCase();
    map.set(w, g);
    const variants = [
      `${w}s`, `${w}es`, `${w}ed`, `${w}d`, `${w}ing`,
      w.endsWith("y") ? `${w.slice(0, -1)}ies` : null,
      w.endsWith("y") ? `${w.slice(0, -1)}ied` : null,
      w.endsWith("e") ? `${w.slice(0, -1)}ing` : null,
    ].filter(Boolean) as string[];
    for (const v of variants) if (!map.has(v)) map.set(v, g);
  }
  return map;
}

function tokenize(text: string) {
  return text.split(/(\s+|[.,;:!?"'()\[\]\u2014\u2013\u2026])/g).filter(Boolean);
}

function MemeCaption({ caption, glosses }: { caption: string; glosses: StoryGloss[] }) {
  const lemmaMap = useMemo(() => buildLemmaMap(glosses), [glosses]);
  const [learned, setLearned] = useState<Set<string>>(new Set());
  return (
    <div className="text-[19px] sm:text-[22px] leading-[1.5] tracking-[-0.01em] font-medium text-foreground whitespace-pre-wrap">
      {tokenize(caption).map((tok, i) => {
        const lc = tok.toLowerCase().replace(/[.,;:!?"'()\[\]\u2014\u2013\u2026]/g, "");
        const gloss = lemmaMap.get(lc);
        if (gloss) {
          return (
            <WordPopover
              key={i}
              display={tok}
              gloss={gloss}
              isLearned={learned.has(gloss.word)}
              onMarkLearned={(w) => setLearned((p) => new Set(p).add(w))}
            />
          );
        }
        return <span key={i}>{tok}</span>;
      })}
    </div>
  );
}

function MemeCard({ meme, index }: { meme: Meme; index: number }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const trackView = useTrackMemeView();
  const seen = useRef(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio > 0.6 && !seen.current) {
            seen.current = true;
            trackView.mutate(meme.id);
          }
        }
      },
      { threshold: [0, 0.6, 1] },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [meme.id, trackView]);

  const themeMeta = MEME_THEMES.find((t) => t.value === meme.theme);

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: Math.min(index * 0.04, 0.2) }}
      className="snap-start min-h-[calc(100dvh-7rem)] flex items-center justify-center px-4 sm:px-8 py-6"
    >
      <article className="w-full max-w-xl rounded-[28px] bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_18px_60px_-20px_rgba(0,0,0,0.18)] overflow-hidden">
        {meme.image_url && (
          <div className="relative aspect-square sm:aspect-[4/5] bg-muted overflow-hidden">
            <img
              src={meme.image_url}
              alt={meme.title}
              className="w-full h-full object-cover"
              loading={index < 2 ? "eager" : "lazy"}
              decoding="async"
            />
            <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-background/85 backdrop-blur text-[11px] font-semibold tracking-wider uppercase">
              <span>{themeMeta?.emoji ?? "✨"}</span>
              <span>{themeMeta?.label ?? meme.theme}</span>
            </div>
          </div>
        )}
        <div className="p-6 sm:p-7 space-y-5">
          {!meme.image_url && (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted/80 text-[11px] font-semibold tracking-wider uppercase w-fit">
              <span>{themeMeta?.emoji ?? "✨"}</span>
              <span>{themeMeta?.label ?? meme.theme}</span>
            </div>
          )}
          <h2 className="text-base sm:text-lg font-semibold tracking-[-0.02em] text-muted-foreground">
            {meme.title}
          </h2>
          <MemeCaption caption={meme.caption} glosses={meme.glosses ?? []} />
          {meme.explanation && (
            <div className="rounded-2xl bg-muted/60 p-4 border border-border/50">
              <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">Izoh: </span>
                {meme.explanation}
              </p>
            </div>
          )}
          <div className="flex items-center gap-2 pt-1">
            <Badge variant="outline" className="rounded-full text-[10.5px] uppercase tracking-wider">
              {meme.level}
            </Badge>
            <Badge variant="secondary" className="rounded-full text-[10.5px] uppercase tracking-wider">
              <Sparkles className="h-3 w-3 mr-1" />
              {(meme.glosses ?? []).length} so‘z
            </Badge>
          </div>
        </div>
      </article>
    </motion.div>
  );
}

export default function MemesPage() {
  const [theme, setTheme] = useState<MemeTheme | "all">("all");
  const { data: memes, isLoading } = useMemes({ theme });

  return (
    <SidebarLayout>
      <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/30">
        {/* Header */}
        <header className="sticky top-0 z-30 backdrop-blur-xl bg-background/80 border-b border-border/60">
          <div className="max-w-3xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button asChild variant="ghost" size="icon" className="rounded-full">
                <Link to="/home"><ArrowLeft className="h-4 w-4" /></Link>
              </Button>
              <div>
                <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.03em]">Memlar</h1>
                <p className="text-xs text-muted-foreground">Memlar bilan o‘rgan — pastga sirpang</p>
              </div>
            </div>
          </div>
          {/* Theme filter chips */}
          <ScrollArea className="w-full">
            <div className="flex gap-2 px-4 sm:px-8 pb-3">
              <Button
                size="sm"
                variant={theme === "all" ? "default" : "outline"}
                className="rounded-full shrink-0 h-8"
                onClick={() => setTheme("all")}
              >
                Barchasi
              </Button>
              {MEME_THEMES.map((t) => (
                <Button
                  key={t.value}
                  size="sm"
                  variant={theme === t.value ? "default" : "outline"}
                  className="rounded-full shrink-0 h-8"
                  onClick={() => setTheme(t.value)}
                >
                  <span className="mr-1">{t.emoji}</span>
                  {t.label}
                </Button>
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </header>

        {/* Feed */}
        <main className={cn("snap-y snap-mandatory")}>
          {isLoading && (
            <div className="min-h-[60vh] flex items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}
          {!isLoading && (memes?.length ?? 0) === 0 && (
            <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-6">
              <div className="text-5xl mb-3">🌱</div>
              <h2 className="text-xl font-semibold tracking-[-0.02em]">Hozircha memlar yo‘q</h2>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                Tez orada admin yangi memlar qo‘shadi. Boshqa mavzuni tanlab ko‘ring.
              </p>
            </div>
          )}
          {memes?.map((m, i) => <MemeCard key={m.id} meme={m} index={i} />)}
        </main>
      </div>
    </SidebarLayout>
  );
}
