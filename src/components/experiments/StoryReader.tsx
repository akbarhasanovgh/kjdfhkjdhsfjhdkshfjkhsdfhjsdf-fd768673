// StoryReader — book-style reader. Renders the story body with target
// words highlighted as interactive WordPopover triggers. Tracks progress
// (scroll % + words the user marks as learned) and persists to backend
// debounced via useUpdateStoryProgress.

import { memo, useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useTrackStoryView, useUpdateStoryProgress, type AiStory, type StoryGloss } from "@/hooks/useAiStories";
import { WordPopover } from "./WordPopover";
import { StoryAudioPlayer } from "./StoryAudioPlayer";
import { Badge } from "@/components/ui/badge";
import { Clock, BookOpen, Sparkles, Headphones } from "lucide-react";

interface Props {
  story: AiStory;
}

/**
 * Build a lookup map: every inflection of a target word → its gloss.
 * We use a simple stem heuristic (strip common suffixes) plus the exact form,
 * then split paragraphs into runs of [text | matched word].
 */
function buildLemmaMap(glosses: StoryGloss[]) {
  const map = new Map<string, StoryGloss>();
  for (const g of glosses) {
    if (!g.word) continue;
    const w = g.word.toLowerCase();
    map.set(w, g);
    // Common inflections — cheap and fine for ~12 words per story
    const variants = [
      `${w}s`,
      `${w}es`,
      `${w}ed`,
      `${w}d`,
      `${w}ing`,
      w.endsWith("y") ? `${w.slice(0, -1)}ies` : null,
      w.endsWith("y") ? `${w.slice(0, -1)}ied` : null,
      w.endsWith("e") ? `${w.slice(0, -1)}ing` : null,
    ].filter(Boolean) as string[];
    for (const v of variants) if (!map.has(v)) map.set(v, g);
  }
  return map;
}

function tokenize(text: string): string[] {
  // Keep punctuation/whitespace as their own tokens so we can re-stitch.
  return text.split(/(\s+|[.,;:!?"'()\[\]\u2014\u2013\u2026])/g).filter(Boolean);
}

export const StoryReader = memo(function StoryReader({ story }: Props) {
  const lemmaMap = useMemo(() => buildLemmaMap(story.glosses ?? []), [story.glosses]);
  const trackView = useTrackStoryView();
  const updateProgress = useUpdateStoryProgress();
  const containerRef = useRef<HTMLDivElement>(null);
  const [learned, setLearned] = useState<Set<string>>(new Set());
  const [scrollPct, setScrollPct] = useState(0);

  // Fire view-count once when story renders
  useEffect(() => {
    trackView.mutate(story.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story.id]);

  // Track scroll progress (window-level, since we render inside main scroll)
  useEffect(() => {
    const handler = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      if (total <= 0) {
        setScrollPct(100);
        return;
      }
      const pct = Math.max(0, Math.min(100, (-rect.top / total) * 100));
      setScrollPct(pct);
    };
    handler();
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  // Debounce-write progress every 6s of activity
  useEffect(() => {
    const t = setTimeout(() => {
      updateProgress.mutate({
        storyId: story.id,
        wordsLearned: Array.from(learned),
        scrollPct,
        completed: scrollPct >= 95,
      });
    }, 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [learned, scrollPct, story.id]);

  const markLearned = useCallback((lemma: string) => {
    setLearned((prev) => {
      const next = new Set(prev);
      next.add(lemma);
      return next;
    });
  }, []);

  const paragraphs = useMemo(() => story.body.split(/\n{2,}/), [story.body]);

  return (
    <article
      ref={containerRef}
      className="relative max-w-2xl mx-auto px-5 sm:px-8 py-10 sm:py-14"
    >
      {/* Reading progress bar */}
      <div
        aria-hidden
        className="fixed top-0 left-0 right-0 h-[2px] bg-primary/80 origin-left z-50 transition-transform duration-100"
        style={{ transform: `scaleX(${scrollPct / 100})` }}
      />

      {/* Cover */}
      {story.cover_image_url && (
        <div className="relative -mx-5 sm:-mx-8 mb-8 sm:mb-10 aspect-[21/9] overflow-hidden rounded-3xl bg-muted">
          <img
            src={story.cover_image_url}
            alt={story.title}
            className="w-full h-full object-cover"
            loading="eager"
          />
          {story.meme_gif_url && story.vibe === "memes" && (
            <img
              src={story.meme_gif_url}
              alt=""
              className="absolute bottom-3 right-3 h-20 w-auto rounded-xl shadow-xl border border-white/30"
            />
          )}
        </div>
      )}

      {/* Header */}
      <header className="mb-8 space-y-4">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge
            variant="secondary"
            className="rounded-full text-[10.5px] uppercase tracking-wider font-semibold"
          >
            {story.exam_type === "sat"
              ? "SAT"
              : story.exam_type === "ielts"
              ? "IELTS"
              : "General"}
          </Badge>
          <Badge
            variant="outline"
            className="rounded-full text-[10.5px] uppercase tracking-wider font-medium"
          >
            {story.difficulty}
          </Badge>
          <span className="ml-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            {Math.max(1, Math.round(story.reading_time_seconds / 60))} daqiqa
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <BookOpen className="h-3 w-3" />
            {story.word_count} so'z
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Sparkles className="h-3 w-3" />
            {(story.glosses ?? []).length} ta yangi so'z
          </span>
          {story.audio_url && (
            <span className="inline-flex items-center gap-1 text-xs text-primary font-medium">
              <Headphones className="h-3 w-3" />
              Audio mavjud
            </span>
          )}
        </div>

        <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.04em] leading-[1.05]">
          {story.title}
        </h1>

        {story.audio_url && <StoryAudioPlayer src={story.audio_url} />}

        <p className="text-sm text-muted-foreground">
          So'zlarning ostiga chiziq tortilgan — ustiga sichqoncha olib boring
          (yoki bosing) va ta'rifni, talaffuzni, tarjimani ko'ring.
        </p>
      </header>

      {/* Body */}
      <div
        className="prose prose-neutral dark:prose-invert max-w-none
                   text-[17px] sm:text-[18.5px] leading-[1.85] tracking-[-0.005em]
                   text-foreground/90"
        style={{ fontFamily: "'Inter', sans-serif" }}
      >
        {paragraphs.map((para, pi) => (
          <p key={pi} className="mb-6">
            {tokenize(para).map((tok, ti) => {
              const lc = tok.toLowerCase().replace(/[.,;:!?"'()\[\]\u2014\u2013\u2026]/g, "");
              const gloss = lemmaMap.get(lc);
              if (gloss) {
                return (
                  <WordPopover
                    key={`${pi}-${ti}`}
                    display={tok}
                    gloss={gloss}
                    isLearned={learned.has(gloss.word)}
                    onMarkLearned={markLearned}
                  />
                );
              }
              return <span key={`${pi}-${ti}`}>{tok}</span>;
            })}
          </p>
        ))}
      </div>

      {/* Footer summary */}
      <footer className="mt-12 pt-8 border-t border-border/60">
        <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-6">
          <h2 className="text-sm font-semibold tracking-wider uppercase text-muted-foreground mb-3">
            Bu hikoyada o'rgangan so'zlaringiz
          </h2>
          <p className="text-sm text-foreground/80">
            <span className="font-semibold text-foreground">{learned.size}</span>
            {" / "}
            <span className="text-foreground">{(story.glosses ?? []).length}</span>
            {" "}belgilandi
          </p>
        </div>
      </footer>
    </article>
  );
});
