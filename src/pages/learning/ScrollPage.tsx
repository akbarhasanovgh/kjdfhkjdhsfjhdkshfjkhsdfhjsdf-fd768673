// ScrollPage — YouTube-like browse + watch UI inside the sidebar layout.
// - Browse: category chips + responsive grid of thumbnails (reels & wiki).
// - Watch: large player on the left, "Up next" rail of related items on the right.
// - Wiki articles render as a full Medium-style article with section structure,
//   inline images, vocab-glossed underlined words, and free single-word save.
// - No social counters (likes, views, comments). Pure consumption.

import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { CSSProperties, ReactElement } from "react";
import { Grid, type CellComponentProps, type GridImperativeAPI } from "react-window";
import { ArrowLeft, Play, BookOpen, ExternalLink, NotebookPen, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useReels, type Reel } from "@/hooks/useReels";
import {
  useDiscoverTitles,
  useDiscoverDetail,
  useDiscoverThumbs,
  type DiscoverItem,
  type DiscoverSection,
} from "@/hooks/useDiscoverFeed";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { WordPopover } from "@/components/experiments/WordPopover";
import { StorySelectionLookup } from "@/components/experiments/StorySelectionLookup";
import type { StoryGloss } from "@/hooks/useAiStories";

type Kind = "reel" | "wiki";
interface FeedItem {
  key: string;
  kind: Kind;
  reel?: Reel;
  wiki?: DiscoverItem;
}

function buildFeed(reels: Reel[], wiki: DiscoverItem[]): FeedItem[] {
  const out: FeedItem[] = [];
  const max = Math.max(reels.length, wiki.length);
  for (let i = 0; i < max; i++) {
    if (reels[i]) out.push({ key: `r-${reels[i].id}`, kind: "reel", reel: reels[i] });
    if (wiki[i]) out.push({ key: `w-${wiki[i].id}`, kind: "wiki", wiki: wiki[i] });
  }
  return out;
}

function hashSeed(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRandom(seed: number) {
  return () => {
    seed += 0x6D2B79F5;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickRandomRecommendations(items: FeedItem[], active: FeedItem, seedKey: string, limit = 12) {
  const rng = seededRandom(hashSeed(`${seedKey}:${active.key}:${items.length}`));
  const pool = items.filter((it) => it.key !== active.key);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, limit);
}

function fmtDuration(sec?: number | null) {
  if (!sec || sec <= 0) return null;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// ─── Vocab gloss matcher (mirrors MemesPage / StoryReader) ──────────────────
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

function GlossedText({
  text,
  lemmaMap,
  learned,
  onLearn,
}: {
  text: string;
  lemmaMap: Map<string, StoryGloss>;
  learned: Set<string>;
  onLearn: (w: string) => void;
}) {
  return (
    <>
      {tokenize(text).map((tok, i) => {
        const lc = tok.toLowerCase().replace(/[.,;:!?"'()\[\]\u2014\u2013\u2026]/g, "");
        const gloss = lemmaMap.get(lc);
        if (gloss) {
          return (
            <WordPopover
              key={i}
              display={tok}
              gloss={gloss}
              isLearned={learned.has(gloss.word)}
              onMarkLearned={onLearn}
            />
          );
        }
        return <span key={i}>{tok}</span>;
      })}
    </>
  );
}

// ─── Skeletons ──────────────────────────────────────────────────────────────
function ThumbSkeleton() {
  return (
    <div className="flex flex-col gap-3 animate-pulse">
      <div className="aspect-video rounded-2xl bg-muted" />
      <div className="space-y-2 px-0.5">
        <div className="h-3.5 rounded-full bg-muted w-[85%]" />
        <div className="h-3 rounded-full bg-muted/70 w-[55%]" />
      </div>
    </div>
  );
}

function PlayerSkeleton() {
  return (
    <div className="aspect-video w-full rounded-2xl bg-muted animate-pulse" />
  );
}

// ─── Thumbnail card ─────────────────────────────────────────────────────────
function ItemCard({
  item,
  onOpen,
  size = "md",
  thumbOverride,
  summaryOverride,
  thumbLoading,
}: {
  item: FeedItem;
  onOpen: () => void;
  size?: "sm" | "md";
  thumbOverride?: string | null;
  summaryOverride?: string | null;
  thumbLoading?: boolean;
}) {
  const isReel = item.kind === "reel";
  const r = item.reel;
  const w = item.wiki;

  const thumb = isReel
    ? r?.thumbnail_url ?? `https://i.ytimg.com/vi/${r?.youtube_video_id}/hqdefault.jpg`
    : (thumbOverride ?? w?.image ?? null);
  const title = isReel ? r?.title : w?.title;
  const subtitle = isReel
    ? null
    : (summaryOverride ?? w?.summary ?? w?.source_label ?? "Wikipedia");
  const dur = isReel ? fmtDuration(r?.duration_seconds) : null;

  return (
    <button
      onClick={onOpen}
      className={cn(
        "group text-left flex flex-col gap-2 sm:gap-3 w-full",
        size === "sm" && "flex-row gap-3",
      )}
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl bg-muted shrink-0",
          size === "md" ? "aspect-video w-full" : "w-40 aspect-video",
        )}
      >
        {thumb ? (
          <img
            src={thumb}
            alt=""
            loading="eager"
            decoding="async"
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          !thumbLoading && (
            <div className="absolute inset-0 grid place-items-center text-muted-foreground">
              <BookOpen className="h-6 w-6" />
            </div>
          )
        )}
        {/* Type badge */}
        <span
          className={cn(
            "absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 h-5 rounded-md text-[10px] font-bold uppercase tracking-wider shadow-sm",
            isReel ? "bg-black/65 text-white" : "bg-white/90 text-black",
          )}
        >
          {isReel ? <Play className="h-2.5 w-2.5 fill-current" /> : <BookOpen className="h-2.5 w-2.5" />}
          {isReel ? "Video" : "Maqola"}
        </span>
        {dur && (
          <span className="absolute bottom-2 right-2 px-1.5 h-5 inline-flex items-center rounded-md bg-black/80 text-white text-[11px] font-semibold tabular-nums">
            {dur}
          </span>
        )}
      </div>
      <div className={cn("min-w-0", size === "sm" ? "flex-1" : "px-0.5")}>
        <h3
          className={cn(
            "text-foreground font-semibold leading-snug tracking-[-0.01em] line-clamp-2",
            size === "md" ? "text-[15px]" : "text-[13.5px]",
          )}
        >
          {title}
        </h3>
        {subtitle && <p className="mt-1 text-[12.5px] text-muted-foreground line-clamp-1">{subtitle}</p>}
      </div>
    </button>
  );
}

type ScrollGridCellProps = {
  items: FeedItem[];
  columnCount: number;
  rowCount: number;
  gapX: number;
  gapY: number;
  thumbMap: Map<string, { image: string | null; summary: string | null }>;
  thumbLoadingTitles: Set<string>;
  onOpen: (key: string) => void;
};

const ScrollGridCellBase = forwardRef<HTMLDivElement, CellComponentProps<ScrollGridCellProps>>(({
  columnIndex,
  rowIndex,
  style,
  ariaAttributes,
  items,
  columnCount,
  rowCount,
  gapX,
  gapY,
  thumbMap,
  thumbLoadingTitles,
  onOpen,
}, ref) => {
  const idx = rowIndex * columnCount + columnIndex;
  const it = items[idx];
  if (!it) return <div ref={ref} style={style} {...ariaAttributes} />;

  const isWiki = it.kind === "wiki";
  const title = isWiki ? it.wiki?.title : undefined;
  const override = title ? thumbMap.get(title) : undefined;
  const isLoading = Boolean(isWiki && title && !it.wiki?.image && !override && thumbLoadingTitles.has(title));
  const cellPad: CSSProperties = {
    ...style,
    paddingRight: columnIndex === columnCount - 1 ? 0 : gapX,
    paddingBottom: rowIndex === rowCount - 1 ? 0 : gapY,
    boxSizing: "border-box",
  };

  return (
    <div ref={ref} style={cellPad} {...ariaAttributes}>
      <ItemCard
        item={it}
        thumbOverride={override?.image ?? undefined}
        summaryOverride={override?.summary ?? undefined}
        thumbLoading={isLoading}
        onOpen={() => onOpen(it.key)}
      />
    </div>
  );
});
ScrollGridCellBase.displayName = "ScrollGridCell";
const ScrollGridCell = ScrollGridCellBase as unknown as (props: CellComponentProps<ScrollGridCellProps>) => ReactElement | null;

// ─── Wiki article (full structured body + glosses + word-save) ──────────────
function WikiArticle({ item }: { item: DiscoverItem }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [learned, setLearned] = useState<Set<string>>(new Set());
  const lemmaMap = useMemo(() => buildLemmaMap(item.glosses ?? []), [item.glosses]);
  const onLearn = (w: string) => setLearned((p) => new Set(p).add(w));

  const sections: DiscoverSection[] =
    item.sections && item.sections.length > 0
      ? item.sections
      : [{ type: "paragraph", text: item.body }];

  const wordCount = sections.reduce(
    (n, s) => (s.type === "paragraph" ? n + s.text.split(/\s+/).length : n),
    0,
  );
  const readMin = Math.max(1, Math.round(wordCount / 220));

  return (
    <article className="max-w-2xl">
      {item.image && (
        <div className="mb-6 -mx-3 sm:mx-0 overflow-hidden rounded-2xl bg-muted">
          <img
            src={item.image}
            alt={item.title}
            className="w-full h-auto max-h-[60vh] object-cover"
          />
        </div>
      )}

      <header className="space-y-3 mb-6">
        <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
          <span className="font-semibold uppercase tracking-wider">{item.source_label}</span>
          <span className="opacity-50">·</span>
          <span>{readMin} min · {wordCount.toLocaleString()} so'z</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] leading-[1.1]">
          {item.title}
        </h1>
        {item.summary && (
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            {item.summary}
          </p>
        )}
      </header>

      <div ref={bodyRef} className="relative selection:bg-primary/20">
        {sections.map((sec, i) => {
          if (sec.type === "heading") {
            return sec.level === 2 ? (
              <h2
                key={i}
                className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.025em] leading-tight mt-8 mb-2"
              >
                {sec.text}
              </h2>
            ) : (
              <h3
                key={i}
                className="text-[18px] sm:text-[20px] font-semibold tracking-[-0.02em] leading-tight mt-6 mb-1.5"
              >
                {sec.text}
              </h3>
            );
          }
          if (sec.type === "image") {
            return (
              <figure key={i} className="my-6 -mx-2 sm:mx-0">
                <img
                  src={sec.src}
                  alt={sec.caption}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-auto rounded-2xl bg-muted object-cover max-h-[70vh]"
                />
                {sec.caption && (
                  <figcaption className="text-[12.5px] text-muted-foreground italic text-center mt-2 px-3">
                    {sec.caption}
                  </figcaption>
                )}
              </figure>
            );
          }
          return (
            <p
              key={i}
              className="text-[16.5px] sm:text-[17.5px] leading-[1.75] tracking-[-0.003em] text-foreground/90 my-4 first:mt-0"
            >
              <GlossedText text={sec.text} lemmaMap={lemmaMap} learned={learned} onLearn={onLearn} />
            </p>
          );
        })}

        {/* Story-style: Save + Search lookup (translation, definition, example) */}
        <StorySelectionLookup
          containerRef={bodyRef}
          examType="general"
          sourceContext={item.title}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-8">
        {item.source_url && (
          <Button asChild size="sm" variant="outline" className="rounded-full">
            <a href={item.source_url} target="_blank" rel="noopener noreferrer">
              Manba <ExternalLink className="h-3.5 w-3.5 ml-1" />
            </a>
          </Button>
        )}
        {item.hashtags.slice(0, 6).map((t) => (
          <span
            key={t}
            className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium"
          >
            {t}
          </span>
        ))}
      </div>

      <div className="rounded-2xl bg-muted/50 border border-border/40 p-4 mt-8">
        <p className="text-[12.5px] text-muted-foreground leading-relaxed">
          💡 <span className="font-semibold text-foreground">Maslahat:</span>{" "}
          Tagi chizilgan so'zga bosing — tarjima, talaffuz va misol chiqadi. Boshqa istalgan so'zni belgilang — Lug'atga saqlash tugmasi paydo bo'ladi.
        </p>
      </div>
    </article>
  );
}

// Lazy wrapper: if the stub has no body yet (titles mode), fetch full article.
function WikiArticleLazy({ stub }: { stub: DiscoverItem }) {
  const needsFetch = !stub.body || stub.body.length < 20;
  const title = needsFetch ? stub.title : null;
  const detailQ = useDiscoverDetail(title);
  if (!needsFetch) return <WikiArticle item={stub} />;
  if (detailQ.isLoading) {
    return (
      <div className="max-w-2xl space-y-4 animate-pulse">
        <div className="aspect-video w-full rounded-2xl bg-muted" />
        <div className="h-8 w-3/4 rounded-md bg-muted" />
        <div className="h-4 w-full rounded bg-muted" />
        <div className="h-4 w-5/6 rounded bg-muted" />
        <div className="h-4 w-4/6 rounded bg-muted" />
      </div>
    );
  }
  if (!detailQ.data) {
    return (
      <div className="max-w-2xl py-10 text-center text-muted-foreground">
        Maqolani yuklab bo'lmadi.
      </div>
    );
  }
  return <WikiArticle item={detailQ.data} />;
}

// ─── Per-video notes (localStorage + Supabase sync when logged in) ──────────
const NOTE_MAX_WORDS = 500;
const NOTE_MAX_CHARS = 3000;

function VideoNotes({ itemId, title }: { itemId: string; title: string }) {
  const { user } = useAuth();
  const storageKey = `scroll-notes:${itemId}`;
  const [value, setValue] = useState("");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const hydratedRef = useRef(false);

  // Hydrate: prefer cloud (if signed in), fall back to localStorage.
  useEffect(() => {
    hydratedRef.current = false;
    let cancelled = false;
    const local = (() => { try { return localStorage.getItem(storageKey) ?? ""; } catch { return ""; } })();
    setValue(local);
    setSavedAt(null);

    if (user) {
      supabase
        .from("video_notes")
        .select("content,updated_at")
        .eq("user_id", user.id)
        .eq("item_id", itemId)
        .maybeSingle()
        .then(({ data }) => {
          if (cancelled) return;
          if (data?.content && data.content !== local) {
            setValue(data.content);
            try { localStorage.setItem(storageKey, data.content); } catch {}
          }
          hydratedRef.current = true;
        });
    } else {
      hydratedRef.current = true;
    }
    return () => { cancelled = true; };
  }, [storageKey, itemId, user]);

  // Debounced save: localStorage immediately, cloud after 800ms.
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (value) localStorage.setItem(storageKey, value);
        else localStorage.removeItem(storageKey);
      } catch {}

      if (!user || !hydratedRef.current) {
        setSavedAt(Date.now());
        return;
      }
      setSyncing(true);
      supabase
        .from("video_notes")
        .upsert(
          { user_id: user.id, item_id: itemId, content: value.slice(0, NOTE_MAX_CHARS) },
          { onConflict: "user_id,item_id" }
        )
        .then(({ error }) => {
          setSyncing(false);
          if (!error) setSavedAt(Date.now());
        });
    }, 800);
    return () => clearTimeout(t);
  }, [value, storageKey, itemId, user]);

  const handleChange = (next: string) => {
    // Enforce word + char limits.
    const words = next.trim() ? next.trim().split(/\s+/) : [];
    let v = next.slice(0, NOTE_MAX_CHARS);
    if (words.length > NOTE_MAX_WORDS) {
      v = words.slice(0, NOTE_MAX_WORDS).join(" ");
    }
    setValue(v);
  };

  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <section className="mt-6 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/40 p-4 sm:p-5">
      <header className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <NotebookPen className="h-4 w-4 text-primary" />
          <h3 className="text-[14px] font-semibold tracking-[-0.01em]">Daftarcha</h3>
        </div>
        <div className="flex items-center gap-2 text-[11.5px] text-muted-foreground">
          <span className="tabular-nums">{wordCount}/{NOTE_MAX_WORDS} so'z</span>
          {syncing ? (
            <span className="text-muted-foreground">Saqlanmoqda…</span>
          ) : savedAt ? (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <Check className="h-3 w-3" /> Saqlandi
            </span>
          ) : null}
        </div>
      </header>
      <textarea
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={`"${title}" haqida fikrlaringiz, asosiy g'oyalar, savollar...`}
        className="w-full min-h-[140px] resize-y bg-transparent text-[14px] leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
      />
      <p className="mt-2 text-[11px] text-muted-foreground">
        {user ? "Hisobingizga sinxronlanadi — istalgan qurilmadan ko'rasiz." : "Tizimga kirsangiz, eslatmalar barcha qurilmalarga sinxronlanadi."}
      </p>
    </section>
  );
}

function WatchView({
  active,
  related,
  onSelect,
  onBack,
}: {
  active: FeedItem;
  related: FeedItem[];
  onSelect: (it: FeedItem) => void;
  onBack: () => void;
}) {
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const r = active.reel;
  const w = active.wiki;
  const isReel = active.kind === "reel";
  const [expandedDesc, setExpandedDesc] = useState(false);
  const [iframeReady, setIframeReady] = useState(false);

  // Track view once per reel.
  const viewedRef = useRef<string | null>(null);
  useEffect(() => {
    if (isReel && r && viewedRef.current !== r.id) {
      viewedRef.current = r.id;
      supabase.rpc("increment_reel_view", { target_reel_id: r.id }).then(() => {});
    }
    setExpandedDesc(false);
    setIframeReady(false);
  }, [active.key, isReel, r]);

  useEffect(() => {
    contentScrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [active.key]);

  // Prefetch the next reel's iframe origin & thumbnail to make it pop in fast.
  useEffect(() => {
    const nextReel = related.find((it) => it.kind === "reel")?.reel;
    if (!nextReel) return;
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = "https://www.youtube.com";
    document.head.appendChild(link);
    const img = new Image();
    img.src = nextReel.thumbnail_url ?? `https://i.ytimg.com/vi/${nextReel.youtube_video_id}/hqdefault.jpg`;
    return () => {
      try { document.head.removeChild(link); } catch {}
    };
  }, [related]);

  // Fetch thumbnails for related wiki items in the "Up next" rail.
  const relatedWikiTitles = useMemo(
    () => related
      .filter((it) => it.kind === "wiki" && !it.wiki?.image && it.wiki?.title)
      .map((it) => it.wiki!.title),
    [related],
  );
  const relatedThumbsQ = useDiscoverThumbs(relatedWikiTitles);
  const relatedThumbMap = useMemo(() => {
    const m = new Map<string, { image: string | null; summary: string | null }>();
    for (const t of relatedThumbsQ.data ?? []) {
      m.set(t.title, { image: t.image, summary: t.summary });
    }
    return m;
  }, [relatedThumbsQ.data]);
  const relatedThumbsLoading = relatedThumbsQ.isLoading || relatedThumbsQ.isFetching;

  return (
    <div className="min-h-0 px-3 sm:px-6 lg:px-8 pt-4 pb-6 lg:h-[calc(100vh-3.5rem)] lg:overflow-hidden">
      <div className="mb-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="rounded-full h-8 px-3 -ml-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" /> Orqaga
        </Button>
      </div>

      <div className="grid min-h-0 grid-cols-1 lg:h-[calc(100%-3rem)] lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px] gap-6 lg:gap-8">
        {/* Main column */}
        <div ref={contentScrollRef} data-scroll-reader="true" className="min-w-0 min-h-0 lg:overflow-y-auto overscroll-contain pr-1 pb-8 scroll-smooth">
          {isReel && r ? (
            <div className="relative w-full overflow-hidden rounded-2xl bg-black aspect-video shadow-[0_20px_60px_-20px_rgba(0,0,0,0.45)]">
              {!iframeReady && (
                <div className="absolute inset-0 bg-muted animate-pulse" />
              )}
              <iframe
                key={r.id}
                src={`https://www.youtube.com/embed/${r.youtube_video_id}?autoplay=1&rel=0&modestbranding=1&playsinline=1&cc_load_policy=1&hl=uz`}
                title={r.title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                onLoad={() => setIframeReady(true)}
                className={cn(
                  "absolute inset-0 w-full h-full transition-opacity duration-300",
                  iframeReady ? "opacity-100" : "opacity-0",
                )}
                frameBorder={0}
              />
            </div>
          ) : null}

          {/* Title + meta for video */}
          {isReel && r && (
            <div className="mt-4">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] leading-snug">
                {r.title}
              </h1>
              <div className="mt-2 flex items-center gap-3 text-[13px] text-muted-foreground">
                <span className="font-medium">EduPath</span>
              </div>

              {r.description && (
                <div className="mt-4 rounded-2xl bg-muted/50 border border-border/40 p-4">
                  <p
                    className={cn(
                      "text-[14px] leading-[1.65] text-foreground/90 whitespace-pre-line",
                      !expandedDesc && "line-clamp-3",
                    )}
                  >
                    {r.description}
                  </p>
                  <Button
                    size="sm"
                    variant={expandedDesc ? "outline" : "secondary"}
                    onClick={() => setExpandedDesc((v) => !v)}
                    className="rounded-full h-8 text-[12.5px] mt-3"
                  >
                    {expandedDesc ? "Yig'ish" : "To'liq o'qish"}
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Notes for video */}
          {isReel && r && <VideoNotes itemId={`reel:${r.id}`} title={r.title} />}

          {/* Wiki article */}
          {!isReel && w && <WikiArticleLazy stub={w} />}
        </div>

        {/* Up next column */}
        <aside className="min-w-0 min-h-0 lg:overflow-y-auto overscroll-contain pr-1 pb-8">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] mb-3 px-0.5">
            Keyingisi
          </h2>
          <div className="flex flex-col gap-3">
            {related.map((it) => {
              const t = it.kind === "wiki" ? it.wiki?.title : null;
              const override = t ? relatedThumbMap.get(t) : undefined;
              const isLoading = Boolean(it.kind === "wiki" && t && !it.wiki?.image && !override && relatedThumbsLoading);
              return (
                <ItemCard
                  key={it.key}
                  item={it}
                  size="sm"
                  onOpen={() => onSelect(it)}
                  thumbOverride={override?.image ?? null}
                  summaryOverride={override?.summary ?? null}
                  thumbLoading={isLoading}
                />
              );
            })}
            {related.length === 0 && (
              <p className="text-[13px] text-muted-foreground">Boshqa kontent yo'q.</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────
type Filter = "reel" | "wiki";
const FILTERS: { id: Filter; label: string; icon: any }[] = [
  { id: "reel", label: "Videolar", icon: Play },
  { id: "wiki", label: "Maqolalar", icon: BookOpen },
];

export default function ScrollPage() {
  const [filter, setFilter] = useState<Filter>("reel");
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [recommendationSeed, setRecommendationSeed] = useState(() => Date.now().toString(36));
  const rootRef = useRef<HTMLDivElement>(null);
  const gridScrollerRef = useRef<HTMLDivElement | null>(null);

  // Walk up to find the nearest scrollable ancestor (SidebarLayout's main),
  // and reset its scroll to top. Also reset window for safety.
  const scrollContainerToTop = () => {
    gridScrollerRef.current?.scrollTo({ top: 0, behavior: "auto" });
    let el: HTMLElement | null = rootRef.current;
    while (el) {
      const style = window.getComputedStyle(el);
      const oy = style.overflowY;
      if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight) {
        el.scrollTo({ top: 0, behavior: "auto" });
      }
      el = el.parentElement;
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const reelsQ = useReels();
  const wikiQ = useDiscoverTitles({ tag: null });

  // Preconnect to YouTube once so the first iframe loads fast on click.
  useEffect(() => {
    const links: HTMLLinkElement[] = [];
    const add = (rel: string, href: string, crossOrigin?: string) => {
      const l = document.createElement("link");
      l.rel = rel;
      l.href = href;
      if (crossOrigin) l.crossOrigin = crossOrigin;
      document.head.appendChild(l);
      links.push(l);
    };
    add("preconnect", "https://www.youtube.com");
    add("preconnect", "https://i.ytimg.com");
    add("preconnect", "https://s.ytimg.com");
    add("dns-prefetch", "https://googlevideo.com");
    return () => { links.forEach((l) => { try { document.head.removeChild(l); } catch {} }); };
  }, []);

  // Keyboard arrow-key scrolling. Use the Grid's real scroll element directly;
  // DOM-wide descendant searches and smooth animation fight react-window and
  // cause jank/flicker while cells are recycled.
  useEffect(() => {
    const findScroller = (): HTMLElement | Window => {
      if (!activeKey && gridScrollerRef.current) return gridScrollerRef.current;
      const root = rootRef.current;
      if (root) {
        const reader = root.querySelector<HTMLElement>('[data-scroll-reader="true"]');
        if (reader) {
          const s = window.getComputedStyle(reader);
          if ((s.overflowY === "auto" || s.overflowY === "scroll") && reader.scrollHeight > reader.clientHeight) {
            return reader;
          }
        }
        let el: HTMLElement | null = root.parentElement;
        while (el) {
          const s = window.getComputedStyle(el);
          if ((s.overflowY === "auto" || s.overflowY === "scroll") &&
              el.scrollHeight > el.clientHeight) return el;
          el = el.parentElement;
        }
      }
      return window;
    };
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable) return;
      if (!["ArrowDown", "ArrowUp", "PageDown", "PageUp", " "].includes(e.key)) return;
      const scroller = findScroller();
      const viewport = scroller === window
        ? window.innerHeight
        : (scroller as HTMLElement).clientHeight;
      let dy = 0;
      if (e.key === "ArrowDown") dy = 80;
      else if (e.key === "ArrowUp") dy = -80;
      else if (e.key === "PageDown" || e.key === " ") dy = viewport * 0.9;
      else if (e.key === "PageUp") dy = -viewport * 0.9;
      e.preventDefault();
      const behavior = scroller !== window && (scroller as HTMLElement).dataset.scrollReader === "true" ? "smooth" : "auto";
      scroller.scrollBy({ top: dy, behavior });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeKey]);

  const items = useMemo(() => {
    const all = buildFeed(reelsQ.data ?? [], wikiQ.data?.items ?? []);
    return all.filter((n) => n.kind === filter);
  }, [filter, reelsQ.data, wikiQ.data]);

  const active = useMemo(
    () => items.find((it) => it.key === activeKey) ?? null,
    [items, activeKey],
  );
  const related = useMemo(
    () => (active ? pickRandomRecommendations(items, active, recommendationSeed, 12) : []),
    [items, active, recommendationSeed],
  );

  const loading = filter === "reel" ? reelsQ.isLoading : wikiQ.isLoading;

  // Switching the category should never leave the user trapped in an open
  // article/video that belongs to the previous filter.
  const switchFilter = (next: Filter) => {
    if (next === filter) return;
    setActiveKey(null);
    setRecommendationSeed(Date.now().toString(36));
    setFilter(next);
    scrollContainerToTop();
  };

  return (
    <SidebarLayout>
      <div ref={rootRef} className="bg-background min-h-full flex flex-col">
        {/* Sticky category bar (YouTube-like) */}
        {!active && (
          <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-xl border-b border-border/40">
            <div className="px-3 sm:px-6 lg:px-8 py-3 overflow-x-auto scrollbar-none">
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-background/70 backdrop-blur-2xl border border-border/60 shadow-sm">
                {FILTERS.map((f) => {
                  const isActive = filter === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => switchFilter(f.id)}
                      className={cn(
                        "relative inline-flex items-center justify-center gap-2 h-9 px-4 rounded-full text-[13px] font-medium tracking-tight transition-colors duration-200 shrink-0",
                        isActive ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="scrollTabPill"
                          className="absolute inset-0 rounded-full bg-primary shadow-sm"
                          transition={{ type: "spring", stiffness: 500, damping: 38 }}
                        />
                      )}
                      <f.icon className="relative h-3.5 w-3.5" strokeWidth={2.4} />
                      <span className="relative whitespace-nowrap leading-none">{f.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="px-3 sm:px-6 lg:px-8 py-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-7">
              {Array.from({ length: 8 }).map((_, i) => <ThumbSkeleton key={i} />)}
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="py-24 text-center">
            <div className="text-5xl mb-3">🌱</div>
            <p className="text-muted-foreground">Hozircha kontent yo'q.</p>
          </div>
        ) : active ? (
          <WatchView
            active={active}
            related={related}
            onSelect={(it) => {
              setActiveKey(it.key);
              scrollContainerToTop();
            }}
            onBack={() => {
              setActiveKey(null);
              scrollContainerToTop();
            }}
          />
        ) : (
          <VirtualGrid
            items={items}
            onScrollerReady={(el) => { gridScrollerRef.current = el; }}
            onOpen={(key) => {
              setRecommendationSeed(`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);
              setActiveKey(key);
              scrollContainerToTop();
            }}
          />
        )}
      </div>
    </SidebarLayout>
  );
}

// ─── Virtualized responsive grid ─────────────────────────────────────────────
// Uses react-window <Grid> so 1000+ articles render at 60fps.
// Lazily fetches Wikipedia thumbnails for the rows currently in view via the
// batched `useDiscoverThumbs` hook — images pop in as the user scrolls.
function VirtualGrid({
  items,
  onScrollerReady,
  onOpen,
}: {
  items: FeedItem[];
  onScrollerReady?: (el: HTMLDivElement | null) => void;
  onOpen: (key: string) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const warmedImagesRef = useRef<Set<string>>(new Set());
  const gridRef = useCallback((api: GridImperativeAPI | null) => {
    onScrollerReady?.(api?.element ?? null);
  }, [onScrollerReady]);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [visibleRange, setVisibleRange] = useState<{ start: number; stop: number }>({
    start: 0,
    stop: 0,
  });

  // Track the wrapper's size so the grid sizes correctly.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const rect = el.getBoundingClientRect();
      setWidth(rect.width);
      // Use the viewport height for a roomy scroll area.
      const vh = typeof window !== "undefined" ? window.innerHeight : 800;
      setHeight(Math.max(400, vh - rect.top - 16));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Responsive column count.
  const columnCount = useMemo(() => {
    if (width >= 1280) return 4;
    if (width >= 1024) return 3;
    if (width >= 640) return 2;
    return 1;
  }, [width]);

  const GAP_X = 16;
  const GAP_Y = 28;
  const PAD_X = 16;
  const innerW = Math.max(0, width - PAD_X * 2);
  const colWidth = columnCount > 0
    ? (innerW - GAP_X * (columnCount - 1)) / columnCount
    : innerW;
  // Aspect-video thumbnail (9/16 of column width) + ~64px for title block.
  const rowHeight = Math.round((colWidth * 9) / 16) + 64 + GAP_Y;
  const rowCount = Math.ceil(items.length / columnCount);

  // Collect wiki titles in the currently rendered window + a generous lookahead
  // so the *next* batch of thumbnails is fetched before the user scrolls to it.
  // This makes covers appear instantly during fast scrolling.
  const renderOverscan = 2;     // for cells about to enter viewport
  const prefetchOverscan = 12;  // for cells well below the fold
  const visibleTitles = useMemo(() => {
    const startRow = Math.max(0, visibleRange.start - renderOverscan);
    const stopRow = Math.min(
      rowCount - 1,
      visibleRange.stop + renderOverscan + prefetchOverscan,
    );
    const out: string[] = [];
    for (let r = startRow; r <= stopRow; r++) {
      for (let c = 0; c < columnCount; c++) {
        const it = items[r * columnCount + c];
        if (it?.kind === "wiki" && it.wiki && !it.wiki.image) out.push(it.wiki.title);
      }
    }
    return out;
  }, [items, columnCount, rowCount, visibleRange]);

  // Warm the browser image cache for upcoming reel thumbnails so video covers
  // pop in instantly when the user scrolls into them.
  useEffect(() => {
    const startRow = visibleRange.stop + 1;
    const stopRow = Math.min(rowCount - 1, visibleRange.stop + prefetchOverscan);
    for (let r = startRow; r <= stopRow; r++) {
      for (let c = 0; c < columnCount; c++) {
        const it = items[r * columnCount + c];
        if (it?.kind === "reel" && it.reel) {
          const url =
            it.reel.thumbnail_url ??
            `https://i.ytimg.com/vi/${it.reel.youtube_video_id}/hqdefault.jpg`;
          if (warmedImagesRef.current.has(url)) continue;
          warmedImagesRef.current.add(url);
          const img = new Image();
          img.decoding = "async";
          img.src = url;
        }
      }
    }
  }, [items, columnCount, rowCount, visibleRange]);

  const thumbsQ = useDiscoverThumbs(visibleTitles);
  const thumbMap = useMemo(() => {
    const m = new Map<string, { image: string | null; summary: string | null }>();
    for (const t of thumbsQ.data ?? []) {
      m.set(t.title, { image: t.image, summary: t.summary });
    }
    return m;
  }, [thumbsQ.data]);

  const thumbLoadingTitles = useMemo(
    () => new Set((thumbsQ.isLoading || thumbsQ.isFetching) ? visibleTitles : []),
    [thumbsQ.isLoading, thumbsQ.isFetching, visibleTitles],
  );
  const cellProps = useMemo<ScrollGridCellProps>(() => ({
    items,
    columnCount,
    rowCount,
    gapX: GAP_X,
    gapY: GAP_Y,
    thumbMap,
    thumbLoadingTitles,
    onOpen,
  }), [items, columnCount, rowCount, thumbMap, thumbLoadingTitles, onOpen]);

  return (
    <div ref={wrapRef} className="flex-1 min-h-0" style={{ paddingLeft: PAD_X, paddingRight: PAD_X, paddingTop: 20 }}>
      {width > 0 && height > 0 && (
        <Grid
          gridRef={gridRef}
          cellComponent={ScrollGridCell}
          cellProps={cellProps}
          columnCount={columnCount}
          rowCount={rowCount}
          columnWidth={colWidth + (columnCount > 1 ? 0 : 0)}
          rowHeight={rowHeight}
          defaultHeight={height}
          defaultWidth={innerW}
          overscanCount={2}
          style={{ width: innerW, height }}
          onCellsRendered={({ rowStartIndex, rowStopIndex }) => {
            setVisibleRange((prev) =>
              prev.start === rowStartIndex && prev.stop === rowStopIndex
                ? prev
                : { start: rowStartIndex, stop: rowStopIndex },
            );
          }}
        />
      )}
    </div>
  );
}
