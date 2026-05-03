// MemesPage — Memlar / Discover: a Pinterest-style mixed feed of admin memes,
// Wikipedia summaries, and curated learning content. Tap a card to open a
// detailed reader with underlined vocab + free word-selection saving.

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, RefreshCw, Sparkles, X, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useDiscoverFeed, type DiscoverItem, type DiscoverSection } from "@/hooks/useDiscoverFeed";
import { WordPopover } from "@/components/experiments/WordPopover";
import { WordSavePopup } from "@/components/learning/WordSavePopup";
import type { StoryGloss } from "@/hooks/useAiStories";
import { cn } from "@/lib/utils";

// ─── word-tokenization with gloss matching ──────────────────────────────────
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

function GlossedText({ text, glosses }: { text: string; glosses: StoryGloss[] }) {
  const lemmaMap = useMemo(() => buildLemmaMap(glosses), [glosses]);
  const [learned, setLearned] = useState<Set<string>>(new Set());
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
              onMarkLearned={(w) => setLearned((p) => new Set(p).add(w))}
            />
          );
        }
        return <span key={i}>{tok}</span>;
      })}
    </>
  );
}

// ─── Feed card (masonry tile) ───────────────────────────────────────────────
function FeedCard({ item, onOpen }: { item: DiscoverItem; onOpen: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2 }}
      className={cn(
        "group block w-full text-left mb-4 break-inside-avoid",
        "rounded-3xl overflow-hidden bg-card/70 backdrop-blur-xl",
        "border border-border/60 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.18)]",
        "hover:shadow-[0_18px_60px_-20px_rgba(0,0,0,0.28)] transition-shadow",
      )}
    >
      {item.image && (
        <div className="relative w-full bg-muted overflow-hidden">
          <img
            src={item.image}
            alt={item.title}
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-cover group-hover:scale-[1.02] transition-transform duration-500"
          />
          <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-background/85 backdrop-blur text-[10.5px] font-semibold uppercase tracking-wider">
            {item.kind === "wiki" ? "Wiki" : "Mem"}
          </div>
        </div>
      )}
      <div className="p-4 space-y-2">
        <h3 className="text-[15px] font-semibold tracking-[-0.02em] leading-snug line-clamp-2">
          {item.title}
        </h3>
        {item.summary && (
          <p className="text-[12.5px] text-muted-foreground line-clamp-2">
            {item.summary}
          </p>
        )}
        <p className="text-[13px] text-foreground/85 line-clamp-3 leading-relaxed">
          {item.body}
        </p>
        <div className="flex flex-wrap gap-1 pt-1">
          {item.hashtags.slice(0, 3).map((t) => (
            <span key={t} className="text-[10.5px] text-primary font-medium">
              {t}
            </span>
          ))}
          {item.glosses.length > 0 && (
            <span className="ml-auto inline-flex items-center gap-1 text-[10.5px] text-muted-foreground">
              <Sparkles className="h-3 w-3" /> {item.glosses.length}
            </span>
          )}
        </div>
      </div>
    </motion.button>
  );
}

// ─── Reader (Medium-style article: structured sections + inline images) ────
function ArticleSection({
  section,
  glosses,
}: {
  section: DiscoverSection;
  glosses: StoryGloss[];
}) {
  if (section.type === "heading") {
    if (section.level === 2) {
      return (
        <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.025em] leading-tight mt-8 mb-2">
          {section.text}
        </h2>
      );
    }
    return (
      <h3 className="text-[18px] sm:text-[20px] font-semibold tracking-[-0.02em] leading-tight mt-6 mb-1.5">
        {section.text}
      </h3>
    );
  }
  if (section.type === "image") {
    return (
      <figure className="my-6 -mx-2 sm:mx-0">
        <img
          src={section.src}
          alt={section.caption}
          loading="lazy"
          decoding="async"
          className="w-full h-auto rounded-2xl bg-muted object-cover max-h-[70vh]"
        />
        {section.caption && (
          <figcaption className="text-[12.5px] text-muted-foreground italic text-center mt-2 px-3">
            {section.caption}
          </figcaption>
        )}
      </figure>
    );
  }
  // paragraph
  return (
    <p className="text-[17px] sm:text-[18px] leading-[1.75] tracking-[-0.003em] text-foreground/90 my-4 first:mt-0">
      <GlossedText text={section.text} glosses={glosses} />
    </p>
  );
}

function ItemReader({ item, onClose }: { item: DiscoverItem; onClose: () => void }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const sections =
    item.sections && item.sections.length > 0
      ? item.sections
      : ([{ type: "paragraph", text: item.body }] as DiscoverSection[]);

  // Estimate read time from total paragraph words
  const wordCount = sections.reduce(
    (n, s) => (s.type === "paragraph" ? n + s.text.split(/\s+/).length : n),
    0,
  );
  const readMin = Math.max(1, Math.round(wordCount / 220));

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-3xl p-0 overflow-y-auto bg-background"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3 backdrop-blur-xl bg-background/85 border-b border-border/60">
          <div className="flex items-center gap-2 min-w-0">
            <Badge variant="outline" className="rounded-full text-[10px] uppercase tracking-wider shrink-0">
              {item.source_label}
            </Badge>
            <span className="text-xs text-muted-foreground truncate">
              {readMin} min · {wordCount.toLocaleString()} so'z
            </span>
          </div>
          <Button variant="ghost" size="icon" className="rounded-full" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {item.image && (
          <div className="w-full bg-muted">
            <img
              src={item.image}
              alt={item.title}
              className="w-full h-auto max-h-[60vh] object-cover"
            />
          </div>
        )}

        <article className="px-5 sm:px-10 py-8 max-w-2xl mx-auto">
          <header className="space-y-3 mb-6">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] leading-[1.1]">
              {item.title}
            </h1>
            {item.summary && (
              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                {item.summary}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {item.hashtags.map((t) => (
                <Badge key={t} variant="secondary" className="rounded-full text-[11px] font-normal">
                  {t}
                </Badge>
              ))}
            </div>
          </header>

          <div
            ref={bodyRef}
            className="relative selection:bg-primary/20"
          >
            {sections.map((sec, i) => (
              <ArticleSection key={i} section={sec} glosses={item.glosses} />
            ))}
            {/* Free word-selection save (works across all paragraphs) */}
            <WordSavePopup containerRef={bodyRef} source="discover" sourceContext={item.title} />
          </div>

          <div className="rounded-2xl bg-muted/50 border border-border/50 p-4 mt-10">
            <p className="text-[12.5px] text-muted-foreground leading-relaxed">
              💡 <span className="font-semibold text-foreground">Maslahat:</span>{" "}
              Istalgan so'zni belgilang — Lug'atga saqlash tugmasi chiqadi. Tagi chizilgan so'zlar — siz uchun mos vocab so'zlari.
            </p>
          </div>
        </article>
      </SheetContent>
    </Sheet>
  );
}

// ─── Reels tab ──────────────────────────────────────────────────────────────
import { useReels, type Reel } from "@/hooks/useReels";
import { useWikiArticles, type WikiArticle } from "@/hooks/useWikiArticles";
import { ReelPlayer } from "@/components/learning/ReelPlayer";
import { Play, Clock } from "lucide-react";

function formatDuration(seconds?: number | null) {
  if (!seconds || seconds <= 0) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function ReelCard({ reel, onOpen }: { reel: Reel; onOpen: () => void }) {
  const dur = formatDuration(reel.duration_seconds);
  const thumb = reel.thumbnail_url || `https://i.ytimg.com/vi/${reel.youtube_video_id}/hqdefault.jpg`;
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2 }}
      className="group block w-full text-left rounded-3xl overflow-hidden bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.18)] hover:shadow-[0_18px_60px_-20px_rgba(0,0,0,0.28)] transition-shadow"
    >
      <div className="relative aspect-video bg-muted overflow-hidden">
        <img src={thumb} alt={reel.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="h-14 w-14 rounded-full bg-background/90 backdrop-blur flex items-center justify-center shadow-xl">
            <Play className="h-5 w-5 ml-0.5" />
          </div>
        </div>
        {dur && (
          <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/75 text-white text-[11px] font-medium tabular-nums">
            {dur}
          </div>
        )}
        <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-background/85 backdrop-blur text-[10.5px] font-semibold uppercase tracking-wider">
          {reel.captions?.length ? `${reel.captions.length} subtitr` : "Reel"}
        </div>
      </div>
      <div className="p-4 space-y-1.5">
        <h3 className="text-[15px] font-semibold tracking-[-0.02em] leading-snug line-clamp-2">{reel.title}</h3>
        {reel.description && (
          <p className="text-[12.5px] text-muted-foreground line-clamp-2">{reel.description}</p>
        )}
      </div>
    </motion.button>
  );
}

// ─── Wikipedia tab ──────────────────────────────────────────────────────────
function WikiCard({ article, onOpen }: { article: WikiArticle; onOpen: () => void }) {
  const minutes = Math.max(1, Math.round((article.body.split(/\s+/).length || 0) / 220));
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2 }}
      className="group block w-full text-left mb-4 break-inside-avoid rounded-3xl overflow-hidden bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.18)] hover:shadow-[0_18px_60px_-20px_rgba(0,0,0,0.28)] transition-shadow"
    >
      {article.image_url && (
        <div className="relative w-full bg-muted overflow-hidden">
          <img src={article.image_url} alt={article.title} loading="lazy" className="w-full h-auto object-cover" />
          <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-background/85 backdrop-blur text-[10.5px] font-semibold uppercase tracking-wider">Wiki</div>
        </div>
      )}
      <div className="p-4 space-y-2">
        <h3 className="text-[16px] font-semibold tracking-[-0.02em] leading-snug line-clamp-2">{article.title}</h3>
        {article.summary && (
          <p className="text-[13px] text-foreground/85 line-clamp-3 leading-relaxed">{article.summary}</p>
        )}
        <div className="flex items-center gap-2 pt-1 text-[11px] text-muted-foreground">
          <Clock className="h-3 w-3" /> {minutes} min · {article.view_count} ko'rishlar
        </div>
      </div>
    </motion.button>
  );
}

function WikiArticleReader({ article, onClose }: { article: WikiArticle; onClose: () => void }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const wordCount = article.body.split(/\s+/).length;
  const readMin = Math.max(1, Math.round(wordCount / 220));
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-3xl p-0 overflow-y-auto bg-background">
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3 backdrop-blur-xl bg-background/85 border-b border-border/60">
          <Badge variant="outline" className="rounded-full text-[10px] uppercase tracking-wider">Wikipedia</Badge>
          <span className="text-xs text-muted-foreground">{readMin} min · {wordCount.toLocaleString()} so'z</span>
          <Button variant="ghost" size="icon" className="rounded-full" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>
        {article.image_url && (
          <div className="w-full bg-muted">
            <img src={article.image_url} alt={article.title} className="w-full h-auto max-h-[60vh] object-cover" />
          </div>
        )}
        <article className="px-5 sm:px-10 py-8 max-w-2xl mx-auto">
          <header className="space-y-3 mb-6">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] leading-[1.1]">{article.title}</h1>
            {article.summary && (
              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">{article.summary}</p>
            )}
          </header>
          <div ref={bodyRef} className="relative selection:bg-primary/20 prose prose-neutral dark:prose-invert max-w-none">
            {article.body.split(/\n\n+/).map((para, i) => (
              <p key={i} className="text-[17px] sm:text-[18px] leading-[1.75] tracking-[-0.003em] text-foreground/90 my-4">
                {para}
              </p>
            ))}
            <WordSavePopup containerRef={bodyRef} source="wiki" sourceContext={article.title} />
          </div>
          {article.source_url && (
            <a href={article.source_url} target="_blank" rel="noreferrer noopener" className="inline-block mt-8 text-sm text-primary hover:underline">
              Manba: Wikipedia →
            </a>
          )}
        </article>
      </SheetContent>
    </Sheet>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export default function MemesPage() {
  const [activeTab, setActiveTab] = useState<"memes" | "reels" | "wiki">("memes");
  const [tag, setTag] = useState<string | null>(null);
  const [seed, setSeed] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const [openReelId, setOpenReelId] = useState<string | null>(null);
  const [openWikiId, setOpenWikiId] = useState<string | null>(null);

  const { data, isLoading, isFetching, refetch } = useDiscoverFeed({ tag, seed });
  const items = data?.items ?? [];
  const tags = data?.tags ?? [];
  const openItem = items.find((i) => i.id === openId) ?? null;

  const reelsQuery = useReels();
  const wikiQuery = useWikiArticles();
  const openReel = reelsQuery.data?.find((r) => r.id === openReelId) ?? null;
  const openWiki = wikiQuery.data?.find((w) => w.id === openWikiId) ?? null;

  return (
    <SidebarLayout>
      <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/30">
        {/* Header */}
        <header className="sticky top-0 z-30 backdrop-blur-xl bg-background/80 border-b border-border/60">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Button asChild variant="ghost" size="icon" className="rounded-full shrink-0">
                <Link to="/home"><ArrowLeft className="h-4 w-4" /></Link>
              </Button>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-[-0.03em]">Memlar</h1>
                <p className="text-xs text-muted-foreground truncate">
                  Mem, reels va Wikipedia bilan o'rgan
                </p>
              </div>
            </div>
            {activeTab === "memes" && (
              <Button
                variant="ghost"
                size="sm"
                className="rounded-full gap-1.5"
                onClick={() => { setSeed((s) => s + 1); refetch(); }}
                disabled={isFetching}
              >
                <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
                <span className="hidden sm:inline">Yangilash</span>
              </Button>
            )}
          </div>

          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
            <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-3">
              <TabsList className="rounded-full bg-muted/60 p-1 h-auto">
                <TabsTrigger value="memes" className="rounded-full px-4 py-1.5 text-[13px]">Memlar</TabsTrigger>
                <TabsTrigger value="reels" className="rounded-full px-4 py-1.5 text-[13px]">Reels</TabsTrigger>
                <TabsTrigger value="wiki" className="rounded-full px-4 py-1.5 text-[13px]">Wikipedia</TabsTrigger>
              </TabsList>
            </div>

            {activeTab === "memes" && tags.length > 0 && (
              <ScrollArea className="w-full">
                <div className="flex gap-2 px-4 sm:px-8 pb-3 max-w-6xl mx-auto">
                  <Button size="sm" variant={tag === null ? "default" : "outline"} className="rounded-full shrink-0 h-8 text-[12px]" onClick={() => setTag(null)}>Barchasi</Button>
                  {tags.map((t) => (
                    <Button key={t} size="sm" variant={tag === t ? "default" : "outline"} className="rounded-full shrink-0 h-8 text-[12px]" onClick={() => setTag(tag === t ? null : t)}>
                      {t}
                    </Button>
                  ))}
                </div>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            )}

            <main className="max-w-6xl mx-auto px-4 sm:px-8 py-6">
              <TabsContent value="memes" className="mt-0">
                {isLoading && (
                  <div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
                )}
                {!isLoading && items.length === 0 && (
                  <EmptyState text="Hozircha kontent yo'q" />
                )}
                {items.length > 0 && (
                  <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
                    {items.map((it) => (<FeedCard key={it.id} item={it} onOpen={() => setOpenId(it.id)} />))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="reels" className="mt-0">
                {reelsQuery.isLoading && (
                  <div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
                )}
                {!reelsQuery.isLoading && (reelsQuery.data?.length ?? 0) === 0 && (
                  <EmptyState text="Hozircha reels yo'q. Tez kunda yangi kliplar qo'shiladi." emoji="🎬" />
                )}
                {(reelsQuery.data?.length ?? 0) > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {reelsQuery.data!.map((r) => (
                      <ReelCard key={r.id} reel={r} onOpen={() => setOpenReelId(r.id)} />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="wiki" className="mt-0">
                {wikiQuery.isLoading && (
                  <div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
                )}
                {!wikiQuery.isLoading && (wikiQuery.data?.length ?? 0) === 0 && (
                  <EmptyState text="Hozircha maqolalar yo'q." emoji="📚" />
                )}
                {(wikiQuery.data?.length ?? 0) > 0 && (
                  <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
                    {wikiQuery.data!.map((a) => (
                      <WikiCard key={a.id} article={a} onOpen={() => setOpenWikiId(a.id)} />
                    ))}
                  </div>
                )}
              </TabsContent>
            </main>
          </Tabs>
        </header>

        {openItem && <ItemReader item={openItem} onClose={() => setOpenId(null)} />}
        {openReel && <ReelPlayer reel={openReel} onClose={() => setOpenReelId(null)} />}
        {openWiki && <WikiArticleReader article={openWiki} onClose={() => setOpenWikiId(null)} />}
      </div>
    </SidebarLayout>
  );
}

function EmptyState({ text, emoji = "🌱" }: { text: string; emoji?: string }) {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center text-center px-6">
      <div className="text-5xl mb-3">{emoji}</div>
      <h2 className="text-xl font-semibold tracking-[-0.02em]">{text}</h2>
    </div>
  );
}
