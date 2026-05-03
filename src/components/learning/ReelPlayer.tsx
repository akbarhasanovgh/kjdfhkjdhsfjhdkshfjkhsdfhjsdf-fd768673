// ReelPlayer — full-screen YouTube clip player with Spotify-style synced
// captions on the right. Tap a word to pause and save it to vocabulary.

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Play, Pause, BookPlus, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSaveVocabWord, lookupWord, translateToUzbek } from "@/hooks/useVocabulary";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Reel, Caption } from "@/hooks/useReels";

// Minimal YouTube IFrame typings
declare global {
  interface Window {
    YT?: {
      Player: new (el: HTMLElement | string, opts: Record<string, unknown>) => YTPlayer;
      PlayerState: { PLAYING: number; PAUSED: number; ENDED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}
interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead?: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
}

let ytApiPromise: Promise<void> | null = null;
function loadYouTubeApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise<void>((resolve) => {
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
    window.onYouTubeIframeAPIReady = () => resolve();
  });
  return ytApiPromise;
}

interface WordPopupState {
  word: string;
  uzbek: string | null;
  loading: boolean;
  saving: boolean;
  saved: boolean;
}

export function ReelPlayer({ reel, onClose }: { reel: Reel; onClose: () => void }) {
  const playerHostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [wordPopup, setWordPopup] = useState<WordPopupState | null>(null);
  const captionsListRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const saveWord = useSaveVocabWord();

  const captions = reel.captions ?? [];

  // Init YouTube player
  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    loadYouTubeApi().then(() => {
      if (cancelled || !playerHostRef.current) return;
      playerRef.current = new window.YT!.Player(playerHostRef.current, {
        videoId: reel.youtube_video_id,
        playerVars: {
          autoplay: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          cc_load_policy: 0,
          iv_load_policy: 3,
        },
        events: {
          onReady: () => setPlaying(true),
          onStateChange: (e: { data: number }) => {
            if (!window.YT) return;
            if (e.data === window.YT.PlayerState.PLAYING) setPlaying(true);
            else if (e.data === window.YT.PlayerState.PAUSED) setPlaying(false);
            else if (e.data === window.YT.PlayerState.ENDED) setPlaying(false);
          },
        },
      });
    });

    const tick = () => {
      const p = playerRef.current;
      if (p && typeof p.getCurrentTime === "function") {
        try { setCurrentTime(p.getCurrentTime()); } catch { /* not ready */ }
      }
      raf = window.setTimeout(tick, 200) as unknown as number;
    };
    tick();

    return () => {
      cancelled = true;
      window.clearTimeout(raf);
      try { playerRef.current?.destroy(); } catch { /* */ }
      playerRef.current = null;
    };
  }, [reel.youtube_video_id]);

  // Find the active caption based on current time
  useEffect(() => {
    let idx = -1;
    for (let i = 0; i < captions.length; i++) {
      const c = captions[i];
      if (currentTime >= c.start && currentTime < c.start + c.dur + 0.1) {
        idx = i; break;
      }
      if (currentTime < c.start) break;
      idx = i;
    }
    setActiveIdx(idx);
  }, [currentTime, captions]);

  // Auto-scroll to active caption
  useEffect(() => {
    if (activeIdx < 0 || !captionsListRef.current) return;
    const el = captionsListRef.current.querySelector(`[data-caption-idx="${activeIdx}"]`) as HTMLElement | null;
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [activeIdx]);

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (playing) p.pauseVideo(); else p.playVideo();
  }, [playing]);

  const seekToCaption = useCallback((c: Caption) => {
    const p = playerRef.current;
    if (!p) return;
    p.seekTo(c.start, true);
    p.playVideo();
  }, []);

  const handleWordClick = useCallback(async (raw: string) => {
    const word = raw.toLowerCase().replace(/[^a-z'-]/g, "");
    if (!word || word.length < 2) return;
    playerRef.current?.pauseVideo();
    setWordPopup({ word, uzbek: null, loading: true, saving: false, saved: false });
    try {
      const uz = await translateToUzbek(word);
      setWordPopup((s) => s ? { ...s, uzbek: uz, loading: false } : s);
    } catch {
      setWordPopup((s) => s ? { ...s, loading: false } : s);
    }
  }, []);

  const handleSaveWord = useCallback(async () => {
    if (!wordPopup || !user) {
      if (!user) toast.error("Iltimos, tizimga kiring");
      return;
    }
    setWordPopup((s) => s ? { ...s, saving: true } : s);
    try {
      const lookup = await lookupWord(wordPopup.word);
      await saveWord.mutateAsync({
        word: wordPopup.word,
        definition: lookup?.definition || `Reel: ${reel.title}`,
        uzbek_translation: wordPopup.uzbek || undefined,
        pronunciation: lookup?.pronunciation || undefined,
        example_sentence: lookup?.example || undefined,
        part_of_speech: lookup?.part_of_speech || undefined,
        difficulty: "medium",
        source: "reel",
        source_context: reel.title,
      });
      setWordPopup((s) => s ? { ...s, saving: false, saved: true } : s);
      toast.success(`"${wordPopup.word}" saqlandi`);
      setTimeout(() => setWordPopup(null), 900);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Saqlab bolmadi");
      setWordPopup((s) => s ? { ...s, saving: false } : s);
    }
  }, [wordPopup, user, saveWord, reel.title]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-background/95 backdrop-blur-2xl flex flex-col"
    >
      {/* Header */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-border/40">
        <div className="min-w-0 flex items-center gap-3">
          <Badge variant="outline" className="rounded-full text-[10px] uppercase tracking-wider shrink-0">
            Reels
          </Badge>
          <h2 className="text-sm sm:text-base font-semibold tracking-[-0.02em] truncate">{reel.title}</h2>
        </div>
        <Button variant="ghost" size="icon" className="rounded-full" onClick={onClose}>
          <X className="h-5 w-5" />
        </Button>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr,420px] overflow-hidden">
        {/* Player */}
        <div className="relative flex items-center justify-center bg-black">
          <div className="relative w-full h-full max-h-full aspect-video">
            <div ref={playerHostRef} className="absolute inset-0 w-full h-full" />
          </div>
          <button
            onClick={togglePlay}
            className="absolute bottom-4 left-4 h-11 w-11 rounded-full bg-background/85 backdrop-blur flex items-center justify-center hover:scale-105 transition-transform"
            aria-label={playing ? "Pauza" : "Play"}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
          </button>
        </div>

        {/* Lyrics-style captions */}
        <aside className="border-t lg:border-t-0 lg:border-l border-border/40 flex flex-col min-h-0">
          <div className="px-5 py-3 border-b border-border/40">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
              Subtitr · so'zga bosing va saqlang
            </p>
          </div>
          <div
            ref={captionsListRef}
            className="flex-1 overflow-y-auto px-5 py-6 space-y-1.5 scrollbar-none"
          >
            {captions.length === 0 && (
              <p className="text-sm text-muted-foreground text-center mt-10">
                Bu klip uchun subtitr yo'q.
              </p>
            )}
            {captions.map((c, i) => (
              <CaptionLine
                key={i}
                caption={c}
                idx={i}
                active={i === activeIdx}
                past={i < activeIdx}
                onSeek={() => seekToCaption(c)}
                onWordClick={handleWordClick}
              />
            ))}
            <div className="h-32" />
          </div>
        </aside>
      </div>

      {/* Word popup */}
      <AnimatePresence>
        {wordPopup && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[60] bg-card/95 backdrop-blur-xl border border-border rounded-3xl shadow-2xl px-5 py-4 min-w-[280px] max-w-[90vw]"
          >
            <div className="flex items-start gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-[20px] font-semibold tracking-[-0.02em] leading-tight">
                  {wordPopup.word}
                </p>
                <p className="text-sm text-muted-foreground mt-1 min-h-[20px]">
                  {wordPopup.loading
                    ? <Loader2 className="h-3.5 w-3.5 animate-spin inline" />
                    : (wordPopup.uzbek || "—")}
                </p>
              </div>
              <Button
                size="sm"
                onClick={handleSaveWord}
                disabled={wordPopup.saving || wordPopup.saved}
                className="rounded-full shrink-0 gap-1.5"
              >
                {wordPopup.saved
                  ? <><Check className="h-3.5 w-3.5" /> Saqlandi</>
                  : wordPopup.saving
                    ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    : <><BookPlus className="h-3.5 w-3.5" /> Saqlash</>}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="rounded-full h-8 w-8 shrink-0"
                onClick={() => { setWordPopup(null); playerRef.current?.playVideo(); }}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

const WORD_RE = /([A-Za-z][A-Za-z'-]*)|([^A-Za-z]+)/g;

function CaptionLine({
  caption, idx, active, past, onSeek, onWordClick,
}: {
  caption: Caption;
  idx: number;
  active: boolean;
  past: boolean;
  onSeek: () => void;
  onWordClick: (w: string) => void;
}) {
  const tokens = useMemo(() => {
    const out: Array<{ word: boolean; text: string }> = [];
    let m: RegExpExecArray | null;
    const re = new RegExp(WORD_RE);
    while ((m = re.exec(caption.text)) !== null) {
      if (m[1]) out.push({ word: true, text: m[1] });
      else out.push({ word: false, text: m[2] });
    }
    return out;
  }, [caption.text]);

  return (
    <div
      data-caption-idx={idx}
      onDoubleClick={onSeek}
      className={cn(
        "rounded-2xl px-4 py-2.5 transition-all duration-300 cursor-default leading-snug",
        active && "bg-primary/10 scale-[1.02]",
        !active && past && "opacity-40",
        !active && !past && "opacity-70 hover:opacity-100",
      )}
    >
      <p className={cn(
        "text-[18px] sm:text-[20px] tracking-[-0.015em]",
        active ? "font-semibold text-foreground" : "font-medium text-foreground/90",
      )}>
        {tokens.map((t, i) =>
          t.word ? (
            <span
              key={i}
              onClick={(e) => { e.stopPropagation(); onWordClick(t.text); }}
              className="cursor-pointer hover:text-primary hover:underline decoration-primary/40 underline-offset-4 transition-colors"
            >
              {t.text}
            </span>
          ) : (
            <span key={i}>{t.text}</span>
          ),
        )}
      </p>
    </div>
  );
}
