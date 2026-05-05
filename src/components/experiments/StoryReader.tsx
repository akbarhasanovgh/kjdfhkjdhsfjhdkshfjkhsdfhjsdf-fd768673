// StoryReader — book-style reader. Renders the story body with target
// words highlighted as interactive WordPopover triggers. Tracks progress
// (scroll % + words the user marks as learned) and persists to backend
// debounced via useUpdateStoryProgress.

import { memo, useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useTrackStoryView, useUpdateStoryProgress, type AiStory, type StoryGloss } from "@/hooks/useAiStories";
import { useStoryVocabMatches } from "@/hooks/useStoryVocabMatches";
import { useUserVocabWords } from "@/hooks/useVocabulary";
import { WordPopover } from "./WordPopover";
import { StoryAudioPlayer } from "./StoryAudioPlayer";
import { StorySelectionLookup } from "./StorySelectionLookup";
import { Headphones } from "lucide-react";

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
  // Pull the admin vocab pool that matches this story's exam (e.g. IELTS).
  // Merged with the story's curated glosses so every "must-know" word is
  // automatically underlined, with image + definition like SAT stories.
  const { data: examVocab = [] } = useStoryVocabMatches(story.exam_type);
  const { data: savedWords = [] } = useUserVocabWords();

  const lemmaMap = useMemo(
    () => buildLemmaMap([...(story.glosses ?? []), ...examVocab]),
    [story.glosses, examVocab],
  );

  const savedWordSet = useMemo(
    () => new Set(savedWords.map((w) => w.word.toLowerCase())),
    [savedWords],
  );

  const trackView = useTrackStoryView();
  const updateProgress = useUpdateStoryProgress();
  const containerRef = useRef<HTMLDivElement>(null);
  const [learned, setLearned] = useState<Set<string>>(new Set());

  // Words the user actively looked up via selection during this session —
  // they stay underlined (with a lighter accent). Persisted to localStorage
  // per story id so the underline survives a page refresh during the same
  // reading session.
  const sessionStorageKey = `story-session-marked:${story.id}`;
  const [sessionMarked, setSessionMarked] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(sessionStorageKey);
      if (!raw) return new Set();
      const arr = JSON.parse(raw) as string[];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  });
  const [scrollPct, setScrollPct] = useState(0);

  // Persist session-marked words on every change (cheap — Set is tiny).
  useEffect(() => {
    try {
      localStorage.setItem(sessionStorageKey, JSON.stringify(Array.from(sessionMarked)));
    } catch { /* quota / private mode — ignore */ }
  }, [sessionMarked, sessionStorageKey]);

  const handleSessionMark = useCallback((w: string) => {
    setSessionMarked((prev) => {
      if (prev.has(w)) return prev;
      const next = new Set(prev);
      next.add(w);
      return next;
    });
  }, []);

  // Allow the lookup component to fetch admin vocab metadata (image, IPA,
  // example) instantly when the user selects a must-know word.
  const getVocabGloss = useCallback(
    (word: string) => lemmaMap.get(word.toLowerCase()),
    [lemmaMap],
  );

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

  // Count distinct underlined headwords actually appearing in the body.
  const totalUnderlined = useMemo(() => {
    const seen = new Set<string>();
    for (const para of paragraphs) {
      for (const tok of tokenize(para)) {
        const lc = tok.toLowerCase().replace(/[.,;:!?"'()\[\]\u2014\u2013\u2026]/g, "");
        const g = lemmaMap.get(lc);
        if (g) seen.add(g.word);
      }
    }
    return seen.size;
  }, [paragraphs, lemmaMap]);

  return (
    <article
      ref={containerRef}
      className="relative max-w-2xl mx-auto px-4 sm:px-8 py-6 sm:py-14 pb-24 md:pb-14"
    >
      {/* Reading progress bar */}
      <div
        aria-hidden
        className="fixed top-0 left-0 right-0 h-[2px] bg-primary/80 origin-left z-50 transition-transform duration-100"
        style={{ transform: `scaleX(${scrollPct / 100})` }}
      />

      {/* Cover */}
      {story.cover_image_url && (
        <div className="relative -mx-4 sm:-mx-8 mb-6 sm:mb-10 aspect-[21/9] overflow-hidden rounded-2xl sm:rounded-3xl bg-muted">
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
              className="absolute bottom-3 right-3 h-16 sm:h-20 w-auto rounded-xl shadow-xl border border-white/30"
            />
          )}
        </div>
      )}

      {/* Header */}
      <header className="mb-6 sm:mb-8 space-y-3 sm:space-y-4">
        {story.audio_url && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs text-primary font-medium">
              <Headphones className="h-3 w-3" />
              Audio mavjud
            </span>
          </div>
        )}

        <h1 className="text-[1.7rem] sm:text-4xl font-semibold tracking-[-0.04em] leading-[1.1]">
          {story.title}
        </h1>

        {story.audio_url && <StoryAudioPlayer src={story.audio_url} />}

        <p className="text-[13px] sm:text-sm text-muted-foreground leading-relaxed">
          So'z ostiga chiziq tortilgan — bosib ta'rif, talaffuz va tarjimani
          ko'ring. Boshqa so'zni belgilab, lug'atga qo'shish ham mumkin.
        </p>
      </header>

      {/* Body */}
      <div
        className="prose prose-neutral dark:prose-invert max-w-none
                   text-[16px] sm:text-[18.5px] leading-[1.8] sm:leading-[1.85] tracking-[-0.005em]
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
              // Words the user looked up this session stay underlined (lighter accent).
              if (lc && sessionMarked.has(lc)) {
                return (
                  <span
                    key={`${pi}-${ti}`}
                    className="underline decoration-dotted underline-offset-[5px] decoration-muted-foreground/50"
                  >
                    {tok}
                  </span>
                );
              }
              return <span key={`${pi}-${ti}`}>{tok}</span>;
            })}
          </p>
        ))}
      </div>

      {/* Selection-aware lookup popup (search → translate → save) */}
      <StorySelectionLookup
        containerRef={containerRef}
        examType={story.exam_type}
        sourceContext={story.title}
        onSessionMark={handleSessionMark}
        alreadySavedSet={savedWordSet}
        getVocabGloss={getVocabGloss}
      />

      {/* Footer summary */}
      <footer className="mt-12 pt-8 border-t border-border/60">
        <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-6">
          <h2 className="text-sm font-semibold tracking-wider uppercase text-muted-foreground mb-3">
            Bu hikoyada o'rgangan so'zlaringiz
          </h2>
          <p className="text-sm text-foreground/80">
            <span className="font-semibold text-foreground">{learned.size}</span>
            {" / "}
            <span className="text-foreground">{totalUnderlined}</span>
            {" "}belgilandi
          </p>
        </div>
      </footer>
    </article>
  );
});
