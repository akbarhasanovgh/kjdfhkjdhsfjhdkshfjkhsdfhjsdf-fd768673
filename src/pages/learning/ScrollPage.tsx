// ScrollPage — YouTube-like browse + watch UI inside the sidebar layout.
// - Browse: category chips + responsive grid of thumbnails (reels & wiki).
// - Watch: large player on the left, "Up next" rail of related items on the right.
// No social actions (like/save/share/comment) — pure consumption.

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Sparkles, Play, BookOpen, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useReels, type Reel } from "@/hooks/useReels";
import { useDiscoverFeed, type DiscoverItem } from "@/hooks/useDiscoverFeed";
import { supabase } from "@/integrations/supabase/client";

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

function fmtDuration(sec?: number | null) {
  if (!sec || sec <= 0) return null;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function fmtViews(n?: number | null) {
  if (!n || n <= 0) return "0 ko'rishlar";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} mln ko'rishlar`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)} ming ko'rishlar`;
  return `${n} ko'rishlar`;
}

// ─── Thumbnail card ─────────────────────────────────────────────────────────
function ItemCard({
  item,
  onOpen,
  size = "md",
}: {
  item: FeedItem;
  onOpen: () => void;
  size?: "sm" | "md";
}) {
  const isReel = item.kind === "reel";
  const r = item.reel;
  const w = item.wiki;

  const thumb = isReel
    ? r?.thumbnail_url ?? `https://i.ytimg.com/vi/${r?.youtube_video_id}/hqdefault.jpg`
    : w?.image ?? null;
  const title = isReel ? r?.title : w?.title;
  const subtitle = isReel ? "EduPath" : w?.source_label ?? "Wikipedia";
  const dur = isReel ? fmtDuration(r?.duration_seconds) : null;

  return (
    <button
      onClick={onOpen}
      className={cn(
        "group text-left flex flex-col gap-2 sm:gap-3",
        size === "sm" && "flex-row gap-3"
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
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-muted-foreground">
            <BookOpen className="h-6 w-6" />
          </div>
        )}
        {/* Type badge */}
        <span
          className={cn(
            "absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 h-5 rounded-md text-[10px] font-bold uppercase tracking-wider backdrop-blur",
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
        <p className="mt-1 text-[12.5px] text-muted-foreground line-clamp-1">{subtitle}</p>
        {isReel && (
          <p className="text-[12px] text-muted-foreground/80 line-clamp-1">
            {fmtViews(r?.view_count)}
          </p>
        )}
      </div>
    </button>
  );
}

// ─── Watch view: big player + Up next list ──────────────────────────────────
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
  const r = active.reel;
  const w = active.wiki;
  const isReel = active.kind === "reel";
  const [expanded, setExpanded] = useState(false);

  // Track view once per reel.
  const viewedRef = useRef<string | null>(null);
  useEffect(() => {
    if (isReel && r && viewedRef.current !== r.id) {
      viewedRef.current = r.id;
      supabase.rpc("increment_reel_view", { target_reel_id: r.id }).then(() => {});
    }
    setExpanded(false);
  }, [active.key, isReel, r]);

  return (
    <div className="px-3 sm:px-6 lg:px-8 pt-4 pb-12">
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

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px] gap-6 lg:gap-8">
        {/* Main column */}
        <div className="min-w-0">
          {isReel && r ? (
            <div className="relative w-full overflow-hidden rounded-2xl bg-black aspect-video shadow-[0_20px_60px_-20px_rgba(0,0,0,0.45)]">
              <iframe
                key={r.id}
                src={`https://www.youtube.com/embed/${r.youtube_video_id}?autoplay=1&rel=0&modestbranding=1&playsinline=1&cc_load_policy=1&hl=uz`}
                title={r.title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="absolute inset-0 w-full h-full"
                frameBorder={0}
              />
            </div>
          ) : w ? (
            <div className="overflow-hidden rounded-2xl bg-card border border-border/60">
              {w.image && (
                <div className="aspect-[16/9] overflow-hidden bg-muted">
                  <img src={w.image} alt={w.title} className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          ) : null}

          {/* Title + meta */}
          <div className="mt-4">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] leading-snug">
              {isReel ? r?.title : w?.title}
            </h1>
            <div className="mt-2 flex items-center gap-3 text-[13px] text-muted-foreground">
              <span className="font-medium">
                {isReel ? "EduPath" : w?.source_label ?? "Wikipedia"}
              </span>
              {isReel && r?.view_count != null && (
                <>
                  <span className="opacity-50">·</span>
                  <span>{fmtViews(r.view_count)}</span>
                </>
              )}
            </div>
          </div>

          {/* Description / body card */}
          <div className="mt-4 rounded-2xl bg-muted/50 border border-border/40 p-4">
            {isReel ? (
              r?.description ? (
                <p
                  className={cn(
                    "text-[14px] leading-[1.65] text-foreground/90 whitespace-pre-line",
                    !expanded && "line-clamp-3",
                  )}
                >
                  {r.description}
                </p>
              ) : (
                <p className="text-[13px] text-muted-foreground italic">Tavsif yo'q.</p>
              )
            ) : (
              <>
                {w?.summary && (
                  <p className="text-[14px] text-muted-foreground leading-relaxed mb-3">
                    {w.summary}
                  </p>
                )}
                <p
                  className={cn(
                    "text-[14.5px] leading-[1.7] text-foreground/90 whitespace-pre-line",
                    !expanded && "line-clamp-[6]",
                  )}
                >
                  {w?.body}
                </p>
              </>
            )}

            <div className="flex flex-wrap items-center gap-2 mt-3">
              <Button
                size="sm"
                variant={expanded ? "outline" : "secondary"}
                onClick={() => setExpanded((v) => !v)}
                className="rounded-full h-8 text-[12.5px]"
              >
                {expanded ? "Yig'ish" : "To'liq o'qish"}
              </Button>
              {!isReel && w?.source_url && (
                <Button asChild size="sm" variant="ghost" className="rounded-full h-8 text-[12.5px]">
                  <a href={w.source_url} target="_blank" rel="noopener noreferrer">
                    Manba <ExternalLink className="h-3.5 w-3.5 ml-1" />
                  </a>
                </Button>
              )}
            </div>

            {!isReel && w?.hashtags?.length ? (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {w.hashtags.slice(0, 6).map((t) => (
                  <span
                    key={t}
                    className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium"
                  >
                    {t}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {/* Up next column */}
        <aside className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] mb-3 px-0.5">
            Keyingisi
          </h2>
          <div className="flex flex-col gap-3">
            {related.map((it) => (
              <ItemCard key={it.key} item={it} size="sm" onOpen={() => onSelect(it)} />
            ))}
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
type Filter = "all" | "reel" | "wiki";
const FILTERS: { id: Filter; label: string; icon: any }[] = [
  { id: "all", label: "Barchasi", icon: Sparkles },
  { id: "reel", label: "Videolar", icon: Play },
  { id: "wiki", label: "Maqolalar", icon: BookOpen },
];

export default function ScrollPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const reelsQ = useReels();
  const wikiQ = useDiscoverFeed({ tag: null, seed: 1 });

  const items = useMemo(() => {
    const all = buildFeed(reelsQ.data ?? [], wikiQ.data?.items ?? []);
    return filter === "all" ? all : all.filter((n) => n.kind === filter);
  }, [filter, reelsQ.data, wikiQ.data]);

  const active = useMemo(
    () => items.find((it) => it.key === activeKey) ?? null,
    [items, activeKey],
  );
  const related = useMemo(
    () => (active ? items.filter((it) => it.key !== active.key).slice(0, 12) : []),
    [items, active],
  );

  const loading = reelsQ.isLoading && wikiQ.isLoading;

  return (
    <SidebarLayout>
      <div className="bg-background min-h-full">
        {/* Sticky category bar (YouTube-like) */}
        {!active && (
          <div className="sticky top-0 z-20 bg-background/85 backdrop-blur-xl border-b border-border/40">
            <div className="px-3 sm:px-6 lg:px-8 py-3 flex gap-2 overflow-x-auto scrollbar-none">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 h-8 text-[12.5px] font-semibold transition-all",
                    filter === f.id
                      ? "bg-foreground text-background"
                      : "bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]",
                  )}
                >
                  <f.icon className="h-3.5 w-3.5" />
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div className="py-24 text-center text-sm text-muted-foreground">Yuklanmoqda…</div>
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
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onBack={() => setActiveKey(null)}
          />
        ) : (
          <div className="px-3 sm:px-6 lg:px-8 py-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-7">
              {items.map((it) => (
                <ItemCard key={it.key} item={it} onOpen={() => setActiveKey(it.key)} />
              ))}
            </div>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
