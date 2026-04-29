import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  BookOpen,
  Plus,
  Search,
  Volume2,
  Trash2,
  CheckCircle2,
  RotateCcw,
  Loader2,
  BookMarked,
  GraduationCap,
  Languages,
  Sparkles,
  ArrowRight,
  X,
  Star,
  Zap,
  Target,
  FolderPlus,
  Folder,
  FolderOpen,
  MoreHorizontal,
  Pencil,
  Play,
  Clock,
  ChevronRight,
  Infinity as InfinityIcon,
} from "lucide-react";
import {
  useSetWordProgress,
  useUpsertSetWordProgress,
} from "@/hooks/useVocabSetProgress";
import { useSEO } from "@/hooks/useSEO";
import {
  useUserVocabWords,
  useSaveVocabWord,
  useDeleteVocabWord,
  useToggleLearnedWord,
  useVocabSets,
  useVocabWords,
  lookupWord,
  translateToUzbek,
  type UserVocabWord,
  type VocabWord,
} from "@/hooks/useVocabulary";
import {
  useVocabFolders,
  useVocabFolderLinks,
  useCreateVocabFolder,
  useRenameVocabFolder,
  useDeleteVocabFolder,
  useAddWordToFolder,
  useRemoveWordFromFolder,
  type VocabFolder,
} from "@/hooks/useVocabFolders";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useFlashcardImage, prefetchFlashcardImage } from "@/hooks/useFlashcardImage";
import { resolveFlashcardEmoji } from "@/lib/flashcardEmoji";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

/* ===================== Add Word Modal ===================== */
function AddWordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [word, setWord] = useState("");
  const [loading, setLoading] = useState(false);
  const [looked, setLooked] = useState<{
    definition: string;
    part_of_speech: string;
    example: string;
    pronunciation: string;
    audio_url: string;
    uzbek: string;
  } | null>(null);

  const saveWord = useSaveVocabWord();

  const handleLookup = async () => {
    if (!word.trim()) return;
    setLoading(true);
    try {
      const [dictResult, uzbekTranslation] = await Promise.all([
        lookupWord(word),
        translateToUzbek(word),
      ]);
      setLooked({
        definition: dictResult?.definition || "",
        part_of_speech: dictResult?.part_of_speech || "",
        example: dictResult?.example || "",
        pronunciation: dictResult?.pronunciation || "",
        audio_url: dictResult?.audio_url || "",
        uzbek: uzbekTranslation,
      });
    } catch {
      toast.error("So'zni topib bo'lmadi");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!word.trim()) return;
    saveWord.mutate(
      {
        word: word.trim(),
        definition: looked?.definition,
        uzbek_translation: looked?.uzbek,
        example_sentence: looked?.example,
        part_of_speech: looked?.part_of_speech,
        pronunciation: looked?.pronunciation,
        audio_url: looked?.audio_url,
        source: "manual",
      },
      {
        onSuccess: () => {
          setWord("");
          setLooked(null);
          onClose();
        },
      }
    );
  };

  const playAudio = (url: string) => {
    const a = new Audio(url);
    a.play().catch(() => {});
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md p-0 rounded-3xl overflow-hidden border-border/60 bg-background/95 backdrop-blur-2xl">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-3xl">
          <div className="absolute -top-20 left-1/4 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />
        </div>
        <DialogHeader className="px-6 pt-6 pb-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/20 flex items-center justify-center">
              <BookPlus />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold tracking-tight">Yangi so'z</DialogTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">Inglizcha so'z qo'shing va tarjima oling</p>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-6 space-y-4">
          <div className="flex gap-2">
            <Input
              autoFocus
              value={word}
              onChange={(e) => setWord(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLookup()}
              placeholder="Inglizcha so'z..."
              className="h-11 rounded-xl bg-card/60 border-border/60 focus-visible:ring-emerald-500/30"
            />
            <Button
              onClick={handleLookup}
              disabled={loading || !word.trim()}
              className="h-11 px-4 rounded-xl bg-card/60 hover:bg-accent/40 border border-border/60 text-foreground shrink-0"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            </Button>
          </div>

          <AnimatePresence>
            {looked && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="rounded-2xl bg-card/60 border border-border/60 p-4 space-y-3"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xl font-bold text-foreground">{word}</span>
                  {looked.pronunciation && (
                    <span className="text-sm text-muted-foreground">{looked.pronunciation}</span>
                  )}
                  {looked.audio_url && (
                    <button
                      onClick={() => playAudio(looked.audio_url)}
                      className="h-7 w-7 rounded-lg bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/20 flex items-center justify-center hover:bg-emerald-500/20 transition-colors"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                    </button>
                  )}
                  {looked.part_of_speech && (
                    <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {looked.part_of_speech}
                    </span>
                  )}
                </div>

                {looked.uzbek && (
                  <div className="text-base font-semibold text-emerald-500">{looked.uzbek}</div>
                )}

                {looked.definition && (
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                      Ta'rif
                    </span>
                    <p className="text-sm text-foreground mt-0.5">{looked.definition}</p>
                  </div>
                )}

                {looked.example && (
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                      Misol
                    </span>
                    <p className="text-sm italic text-muted-foreground mt-0.5 pl-3 border-l-2 border-emerald-500/30">
                      "{looked.example}"
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <Button
            onClick={handleSave}
            disabled={!word.trim() || saveWord.isPending}
            className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-500/90 text-white font-semibold shadow-sm"
          >
            {saveWord.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Plus className="h-4 w-4 mr-2" />
            )}
            Lug'atga saqlash
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Tiny icon to avoid extra import
function BookPlus() {
  return <BookMarked className="h-4 w-4 text-emerald-500" strokeWidth={2.2} />;
}

/* ===================== Flashcard Review ===================== */
function FlashcardReview({
  words,
  onClose,
  folders,
  savedWordIdsByText,
  folderIdsByUserWordId,
  onQuickSaveAndAddToFolder,
  onAnswer,
  title,
}: {
  words: (UserVocabWord | VocabWord)[];
  onClose: () => void;
  folders?: VocabFolder[];
  savedWordIdsByText?: Map<string, string>;
  folderIdsByUserWordId?: Map<string, Set<string>>;
  onQuickSaveAndAddToFolder?: (
    word: UserVocabWord | VocabWord,
    folderId: string | null
  ) => Promise<void>;
  /** Fired after each answer — used to persist set-word progress. */
  onAnswer?: (word: UserVocabWord | VocabWord, correct: boolean) => void;
  /** Optional header shown above the deck (e.g. "SAT Must-Know · Cheksiz"). */
  title?: string;
}) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState<{ correct: number; wrong: number }>({ correct: 0, wrong: 0 });
  const [done, setDone] = useState(false);
  const [savePopoverOpen, setSavePopoverOpen] = useState(false);
  const [quickSaving, setQuickSaving] = useState(false);

  // ---- All hooks must run on every render (no early returns above this block) ----
  const safeIndex = words.length > 0 ? Math.min(index, words.length - 1) : 0;
  const currentWord = words[safeIndex] ?? null;
  const wordText = currentWord?.word ?? "";
  const definition = currentWord?.definition || "";
  const example =
    currentWord && "example_sentence" in currentWord ? currentWord.example_sentence : null;
  const uzbek =
    currentWord && "uzbek_translation" in currentWord ? currentWord.uzbek_translation : null;
  const partOfSpeech =
    currentWord && "part_of_speech" in currentWord
      ? (currentWord.part_of_speech as string)
      : null;
  const adminVocabWordId =
    currentWord && "set_id" in currentWord ? (currentWord.id as string) : null;

  const { url: imageUrl, loading: imageLoading } = useFlashcardImage({
    term: wordText,
    partOfSpeech,
    definition,
    example,
    vocabWordId: adminVocabWordId,
  });

  const fallbackEmoji = !imageUrl && !imageLoading && currentWord
    ? resolveFlashcardEmoji({ term: wordText, definition, example, partOfSpeech })
    : null;

  useEffect(() => {
    for (let i = 1; i <= 2; i++) {
      const next = words[safeIndex + i];
      if (!next) break;
      prefetchFlashcardImage({
        term: next.word,
        partOfSpeech:
          "part_of_speech" in next ? (next.part_of_speech as string) : null,
        definition: next.definition || "",
        example: "example_sentence" in next ? next.example_sentence : null,
        vocabWordId: "set_id" in next ? (next.id as string) : null,
      });
    }
  }, [safeIndex, words]);

  // ---- Early returns are safe below this line ----
  if (words.length === 0) {
    return (
      <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-12 text-center">
        <div className="h-14 w-14 mx-auto mb-4 rounded-2xl bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/20 flex items-center justify-center">
          <BookOpen className="h-6 w-6 text-emerald-500" />
        </div>
        <p className="font-semibold text-foreground mb-4">Ko'rib chiqish uchun so'zlar yo'q</p>
        <Button onClick={onClose} variant="outline" className="rounded-xl">
          Orqaga
        </Button>
      </div>
    );
  }

  if (done) {
    const total = results.correct + results.wrong;
    const pct = Math.round((results.correct / total) * 100);
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-10 text-center overflow-hidden"
      >
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-12 left-1/3 h-48 w-48 rounded-full bg-emerald-500/15 blur-3xl" />
        </div>
        <div className="relative h-24 w-24 mx-auto mb-5">
          <svg className="h-24 w-24 -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="15" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
            <circle
              cx="18" cy="18" r="15" fill="none"
              stroke="hsl(160 84% 39%)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={`${(pct / 100) * 94.25} 94.25`}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-bold text-foreground tabular-nums">{pct}%</span>
          </div>
        </div>
        <h2 className="text-xl font-bold text-foreground mb-1">Sessiya tugadi</h2>
        <p className="text-sm text-muted-foreground mb-6">{total} ta so'zdan {results.correct} tasi to'g'ri</p>

        <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto mb-6">
          <div className="rounded-2xl bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/20 p-4">
            <span className="text-2xl font-bold text-emerald-500 tabular-nums">{results.correct}</span>
            <p className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wider mt-1">To'g'ri</p>
          </div>
          <div className="rounded-2xl bg-rose-500/10 ring-1 ring-inset ring-rose-500/20 p-4">
            <span className="text-2xl font-bold text-rose-500 tabular-nums">{results.wrong}</span>
            <p className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wider mt-1">Noto'g'ri</p>
          </div>
        </div>

        <Button
          onClick={onClose}
          className="h-11 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-500/90 text-white font-semibold"
        >
          Tugatish
        </Button>
      </motion.div>
    );
  }

  if (!currentWord) return null;

  const handleAnswer = (correct: boolean) => {
    if (currentWord) onAnswer?.(currentWord, correct);
    setResults((prev) => ({
      correct: prev.correct + (correct ? 1 : 0),
      wrong: prev.wrong + (correct ? 0 : 1),
    }));
    setFlipped(false);
    if (index + 1 >= words.length) {
      setDone(true);
    } else {
      setIndex(index + 1);
    }
  };


  const progress = ((index + 1) / words.length) * 100;

  return (
    <div className="space-y-4">
      {title && (
        <div className="text-center mb-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/20 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <InfinityIcon className="h-3 w-3" /> {title}
          </span>
        </div>
      )}
      {/* Top bar */}
      <div className="flex items-center justify-between gap-3">
        <Button
          onClick={onClose}
          variant="ghost"
          className="h-9 px-3 rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent/60"
        >
          <X className="h-4 w-4 mr-1.5" /> Chiqish
        </Button>
        <div className="flex-1 max-w-xs">
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <motion.div
              className="h-full bg-emerald-500"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
        <span className="text-xs font-semibold text-muted-foreground tabular-nums shrink-0">
          {index + 1} / {words.length}
        </span>
      </div>

      {/* Card */}
      <div className="relative">
        <button
          onClick={() => setFlipped(!flipped)}
          className="w-full text-left"
        >
        <div className="relative rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-8 sm:p-10 min-h-[360px] flex flex-col items-center justify-center text-center overflow-hidden">
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div className={cn(
              "absolute -top-12 left-1/4 h-48 w-48 rounded-full blur-3xl transition-colors",
              flipped ? "bg-violet-500/10" : "bg-emerald-500/10"
            )} />
          </div>

          <AnimatePresence mode="wait">
            {!flipped ? (
              <motion.div
                key="front"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                <div className="px-3 py-1 rounded-full bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/20 inline-flex items-center gap-1.5 mb-4">
                  <Sparkles className="h-3 w-3 text-emerald-500" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-500">So'z</span>
                </div>
                <div className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight mb-3">
                  {wordText}
                </div>
                <p className="text-xs text-muted-foreground">Javobni ko'rish uchun bosing</p>
              </motion.div>
            ) : (
              <motion.div
                key="back"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-3 max-w-md w-full flex flex-col items-center"
              >
                {/* Visual slot — three states:
                    1. Loading → shimmer skeleton.
                    2. Image found → photo / illustration.
                    3. No image but a relevant emoji exists → minimal emoji tile.
                    4. No image AND no relevant emoji → slot collapses entirely
                       so the layout still feels intentional with text only. */}
                {imageUrl || imageLoading ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.2 }}
                    className="relative w-full max-w-[260px] aspect-[16/10] rounded-2xl overflow-hidden bg-muted/40 ring-1 ring-inset ring-border/60 mb-1"
                  >
                    {imageLoading ? (
                      <>
                        {/* Shimmer skeleton */}
                        <div className="absolute inset-0 bg-gradient-to-br from-muted/60 via-muted/30 to-muted/60" />
                        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-foreground/10 to-transparent" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Loader2 className="h-5 w-5 text-muted-foreground/70 animate-spin" />
                        </div>
                      </>
                    ) : imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={wordText}
                        loading="eager"
                        decoding="async"
                        fetchPriority="high"
                        className="absolute inset-0 w-full h-full object-cover"
                        onError={(e) => {
                          // Hide broken images gracefully without blocking text content
                          (e.currentTarget.parentElement as HTMLElement).style.display = "none";
                        }}
                      />
                    ) : null}
                  </motion.div>
                ) : fallbackEmoji ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.2, ease: [0.175, 0.885, 0.32, 1.275] }}
                    className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-teal-500/10 to-emerald-500/5 ring-1 ring-inset ring-emerald-500/20 flex items-center justify-center mb-1"
                    aria-hidden="true"
                  >
                    <span className="text-4xl leading-none select-none" role="img">
                      {fallbackEmoji}
                    </span>
                  </motion.div>
                ) : null}
                {uzbek && (
                  <div className="text-2xl font-bold text-emerald-500">{uzbek}</div>
                )}
                {definition && (
                  <p className="text-base text-foreground leading-relaxed">{definition}</p>
                )}
                {example && (
                  <div className="w-full flex justify-center pt-1">
                    <p className="text-sm italic text-muted-foreground text-center max-w-sm px-4 py-2 rounded-xl bg-emerald-500/5 ring-1 ring-inset ring-emerald-500/15">
                      "{example}"
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        </button>

        {/* Quick-add control — small pill in top-right of the card.
            Only renders on the back face so it doesn't distract from
            the prompt. Uses absolute positioning so popover clicks
            don't bubble into the flip <button>. */}
        {flipped && onQuickSaveAndAddToFolder && (() => {
          const lc = currentWord.word.toLowerCase();
          const savedId = savedWordIdsByText?.get(lc);
          const isSaved = !!savedId;
          const memberFolderIds = savedId
            ? folderIdsByUserWordId?.get(savedId) ?? new Set<string>()
            : new Set<string>();

          const runQuickSave = async (folderId: string | null) => {
            if (quickSaving) return;
            setQuickSaving(true);
            try {
              await onQuickSaveAndAddToFolder(currentWord, folderId);
            } finally {
              setQuickSaving(false);
            }
          };

          return (
            <Popover open={savePopoverOpen} onOpenChange={setSavePopoverOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "absolute top-3 right-3 z-10 h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-semibold backdrop-blur-md ring-1 ring-inset transition-colors",
                    isSaved
                      ? "bg-emerald-500/15 ring-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25"
                      : "bg-background/70 ring-border/60 text-muted-foreground hover:text-emerald-500 hover:bg-emerald-500/10"
                  )}
                  title={isSaved ? "Saqlangan — jildga qo'shish" : "Mening so'zlarimga saqlash"}
                  aria-label={isSaved ? "Jildga qo'shish" : "So'zni saqlash"}
                >
                  {quickSaving ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : isSaved ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Plus className="h-3 w-3" />
                  )}
                  <span className="hidden xs:inline sm:inline">
                    {isSaved ? "Jild" : "Saqlash"}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-60 p-2 rounded-2xl bg-popover/95 backdrop-blur-xl border-border/60"
              >
                <button
                  type="button"
                  onClick={async (e) => {
                    e.stopPropagation();
                    await runQuickSave(null);
                    setSavePopoverOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-sm text-left transition-colors",
                    isSaved
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "hover:bg-accent/60 text-foreground"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <BookMarked className="h-3.5 w-3.5" />
                    Mening so'zlarim
                  </span>
                  {isSaved && <CheckCircle2 className="h-3.5 w-3.5" />}
                </button>

                {folders && folders.length > 0 && (
                  <>
                    <div className="my-1 h-px bg-border/60" />
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Jildlar
                    </div>
                    <div className="max-h-48 overflow-y-auto flex flex-col gap-0.5">
                      {folders.map((f) => {
                        const inFolder = memberFolderIds.has(f.id);
                        return (
                          <button
                            type="button"
                            key={f.id}
                            onClick={async (e) => {
                              e.stopPropagation();
                              await runQuickSave(f.id);
                              setSavePopoverOpen(false);
                            }}
                            className={cn(
                              "w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-sm text-left transition-colors",
                              inFolder
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                : "hover:bg-accent/60 text-foreground"
                            )}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              {inFolder ? (
                                <FolderOpen className="h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <Folder className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                              )}
                              <span className="truncate">{f.name}</span>
                            </span>
                            {inFolder && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </PopoverContent>
            </Popover>
          );
        })()}
      </div>

      <AnimatePresence>
        {flipped && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-2 gap-3"
          >
            <Button
              onClick={() => handleAnswer(false)}
              className="h-12 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 ring-1 ring-inset ring-rose-500/30 text-rose-500 font-semibold"
            >
              <RotateCcw className="h-4 w-4 mr-2" /> Bilmadim
            </Button>
            <Button
              onClick={() => handleAnswer(true)}
              className="h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-500/90 text-white font-semibold shadow-sm"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" /> Bildim
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ===================== Word Card ===================== */
function WordCard({
  word,
  isUserWord,
  onDelete,
  onToggleLearned,
  folders,
  folderIdsForWord,
  onToggleFolder,
  onCreateFolder,
}: {
  word: UserVocabWord | VocabWord;
  isUserWord?: boolean;
  onDelete?: () => void;
  onToggleLearned?: () => void;
  /** All folders owned by the current user. */
  folders?: VocabFolder[];
  /** Folder ids that this word currently belongs to (only meaningful for user words). */
  folderIdsForWord?: Set<string>;
  /** Toggle a word's membership in a folder. For admin-set words, the implementation
   *  must first save the word to "Mening so'zlarim" before linking. */
  onToggleFolder?: (folderId: string) => void | Promise<void>;
  /** Open the "create folder" dialog (called from inside the popover). */
  onCreateFolder?: () => void;
}) {
  const [folderPopoverOpen, setFolderPopoverOpen] = useState(false);

  const playAudio = (url: string) => {
    const a = new Audio(url);
    a.play().catch(() => {});
  };

  const audioUrl = "audio_url" in word ? word.audio_url : null;
  const isLearned = "is_learned" in word ? word.is_learned : false;
  const uzbek = "uzbek_translation" in word ? word.uzbek_translation : null;
  const example = "example_sentence" in word ? word.example_sentence : null;

  const folderChips = isUserWord && folders && folderIdsForWord
    ? folders.filter((f) => folderIdsForWord.has(f.id))
    : [];

  const canShowFolderButton = !!folders && !!onToggleFolder;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "group relative rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 hover:border-border hover:shadow-md p-4 transition-all",
        isLearned && "opacity-70"
      )}
    >
      {isLearned && (
        <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/30 flex items-center gap-1">
          <CheckCircle2 className="h-2.5 w-2.5 text-emerald-500" />
          <span className="text-[9px] font-semibold uppercase tracking-wider text-emerald-500">O'rganildi</span>
        </div>
      )}

      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="text-lg font-bold text-foreground">{word.word}</span>
          {word.pronunciation && (
            <span className="text-xs text-muted-foreground">{word.pronunciation}</span>
          )}
          {audioUrl && (
            <button
              onClick={() => playAudio(audioUrl)}
              className="h-6 w-6 rounded-lg bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/20 flex items-center justify-center hover:bg-emerald-500/20 transition-colors"
            >
              <Volume2 className="h-3 w-3 text-emerald-500" />
            </button>
          )}
          {word.part_of_speech && (
            <span className="px-2 py-0.5 rounded-full bg-muted text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
              {word.part_of_speech}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          {/* Add-to-folder button (always visible on hover when folders are available) */}
          {canShowFolderButton && (
            <Popover open={folderPopoverOpen} onOpenChange={setFolderPopoverOpen}>
              <PopoverTrigger asChild>
                <button
                  className="h-7 px-2 rounded-lg flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-emerald-500 hover:bg-emerald-500/10 transition-colors"
                  title="Jildga qo'shish"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  {folders!.length === 0 ? "Jild" : "+ Jild"}
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-60 p-2 rounded-2xl bg-popover/95 backdrop-blur-xl border-border/60"
              >
                <div className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Jildlar
                </div>
                {folders!.length === 0 ? (
                  <div className="px-2 py-3 text-xs text-muted-foreground">
                    Hali jild yo'q. Birinchi jildni yarating.
                  </div>
                ) : (
                  <div className="max-h-60 overflow-y-auto flex flex-col gap-0.5">
                    {folders!.map((f) => {
                      const inFolder = isUserWord && folderIdsForWord?.has(f.id);
                      return (
                        <button
                          key={f.id}
                          onClick={async () => {
                            await onToggleFolder!(f.id);
                            setFolderPopoverOpen(false);
                          }}
                          className={cn(
                            "w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-sm text-left transition-colors",
                            inFolder
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : "hover:bg-accent/60 text-foreground"
                          )}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {inFolder ? (
                              <FolderOpen className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <Folder className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            )}
                            <span className="truncate">{f.name}</span>
                          </span>
                          {inFolder && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
                {onCreateFolder && (
                  <>
                    <div className="my-1 h-px bg-border/60" />
                    <button
                      onClick={() => {
                        setFolderPopoverOpen(false);
                        onCreateFolder();
                      }}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm text-emerald-500 hover:bg-emerald-500/10 transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Yangi jild yaratish
                    </button>
                  </>
                )}
              </PopoverContent>
            </Popover>
          )}

          {!isLearned && isUserWord && onToggleLearned && (
            <button
              onClick={onToggleLearned}
              className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-emerald-500 hover:bg-emerald-500/10 transition-colors"
              title="O'rganildi deb belgilash"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
            </button>
          )}
          {!isLearned && isUserWord && onDelete && (
            <button
              onClick={onDelete}
              className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          {isLearned && isUserWord && onToggleLearned && (
            <button
              onClick={onToggleLearned}
              className="h-7 px-2 rounded-lg text-[10px] font-semibold text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors"
            >
              Qaytar
            </button>
          )}
        </div>
      </div>

      {uzbek && <p className="text-base font-semibold text-emerald-500 mb-1">{uzbek}</p>}
      {word.definition && <p className="text-sm text-foreground/90 leading-relaxed">{word.definition}</p>}
      {example && (
        <p className="text-xs italic text-muted-foreground mt-2 pl-3 border-l-2 border-emerald-500/30">
          "{example}"
        </p>
      )}

      {folderChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-3 border-t border-border/40">
          {folderChips.map((f) => (
            <span
              key={f.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/20 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400"
            >
              <Folder className="h-2.5 w-2.5" />
              {f.name}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
}

/* ===================== Create Folder Modal ===================== */
function CreateFolderModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const create = useCreateVocabFolder();

  useEffect(() => {
    if (!open) setName("");
  }, [open]);

  const handleSave = () => {
    if (!name.trim()) return;
    create.mutate(
      { name: name.trim() },
      {
        onSuccess: () => onClose(),
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm p-0 rounded-3xl overflow-hidden border-border/60 bg-background/95 backdrop-blur-2xl">
        <DialogHeader className="px-6 pt-6 pb-2">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <FolderPlus className="h-5 w-5 text-emerald-500" />
            Yangi jild yaratish
          </DialogTitle>
        </DialogHeader>
        <div className="px-6 pb-6 pt-3 space-y-4">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Masalan: SAT so'zlari"
            autoFocus
            maxLength={60}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
            }}
            className="h-11 rounded-xl bg-card/60 border-border/60 focus-visible:ring-emerald-500/30"
          />
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              onClick={onClose}
              className="h-10 px-4 rounded-xl"
            >
              Bekor qilish
            </Button>
            <Button
              onClick={handleSave}
              disabled={!name.trim() || create.isPending}
              className="h-10 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-500/90 text-white font-semibold"
            >
              {create.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-1.5" /> Yaratish
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ===================== Folder Bar ===================== */
function FolderBar({
  folders,
  countsByFolder,
  totalCount,
  activeFolderId,
  onSelect,
  onRename,
  onDelete,
}: {
  folders: VocabFolder[];
  countsByFolder: Map<string, number>;
  totalCount: number;
  activeFolderId: string | null;
  onSelect: (id: string | null) => void;
  onRename: (folder: VocabFolder) => void;
  onDelete: (folder: VocabFolder) => void;
}) {
  if (folders.length === 0) return null;
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
      <button
        onClick={() => onSelect(null)}
        className={cn(
          "shrink-0 h-8 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors",
          activeFolderId === null
            ? "bg-emerald-500/10 text-emerald-500 ring-1 ring-inset ring-emerald-500/30"
            : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
        )}
      >
        <BookMarked className="h-3 w-3" />
        Barchasi
        <span className="ml-1 tabular-nums opacity-70">{totalCount}</span>
      </button>
      {folders.map((f) => {
        const active = activeFolderId === f.id;
        const count = countsByFolder.get(f.id) ?? 0;
        return (
          <div key={f.id} className="shrink-0 group/folder relative">
            <button
              onClick={() => onSelect(f.id)}
              className={cn(
                "h-8 pl-3 pr-7 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors",
                active
                  ? "bg-emerald-500/10 text-emerald-500 ring-1 ring-inset ring-emerald-500/30"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
              )}
            >
              {active ? <FolderOpen className="h-3 w-3" /> : <Folder className="h-3 w-3" />}
              <span className="truncate max-w-[140px]">{f.name}</span>
              <span className="ml-1 tabular-nums opacity-70">{count}</span>
            </button>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 rounded-md inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-background/60 opacity-0 group-hover/folder:opacity-100 focus:opacity-100 transition-opacity"
                  aria-label="Jild sozlamalari"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-44 p-1 rounded-xl">
                <button
                  onClick={() => onRename(f)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm hover:bg-accent/60 text-foreground"
                >
                  <Pencil className="h-3.5 w-3.5" /> Nomini o'zgartirish
                </button>
                <button
                  onClick={() => onDelete(f)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm hover:bg-destructive/10 text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" /> O'chirish
                </button>
              </PopoverContent>
            </Popover>
          </div>
        );
      })}
    </div>
  );
}

/* ===================== Tab pill ===================== */
function TabPill({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "h-9 px-4 rounded-xl text-sm font-semibold transition-all flex items-center gap-2",
        active
          ? "bg-emerald-500/10 text-emerald-500 ring-1 ring-inset ring-emerald-500/30"
          : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
      )}
    >
      {children}
      {typeof count === "number" && (
        <span className={cn(
          "min-w-5 h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums",
          active ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400" : "bg-muted text-muted-foreground"
        )}>{count}</span>
      )}
    </button>
  );
}

/* ===================== Main Page ===================== */
export default function VocabularyPage() {
  useSEO({
    title: "Lug'at — So'z o'rganish | EduPath",
    description:
      "SAT va IELTS so'zlarini kartochkalar, hikoyalar va shaxsiy to'plamlar orqali o'rganing. Bir bosishda mashqni boshlang.",
  });

  const { user } = useAuth();
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [renameFolder, setRenameFolder] = useState<VocabFolder | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [reviewMode, setReviewMode] = useState(false);
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null);
  const [reviewWords, setReviewWords] = useState<(UserVocabWord | VocabWord)[]>([]);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [showAllMyWords, setShowAllMyWords] = useState(false);

  const { data: userWords = [], isLoading: userWordsLoading } = useUserVocabWords();
  const { data: vocabSets = [] } = useVocabSets();
  const { data: setWords = [] } = useVocabWords(selectedSetId || undefined);
  const { data: folders = [] } = useVocabFolders();
  const { data: folderLinks = [] } = useVocabFolderLinks();
  const { data: setProgress = [] } = useSetWordProgress();
  const upsertSetProgress = useUpsertSetWordProgress();
  const deleteWord = useDeleteVocabWord();
  const toggleLearned = useToggleLearnedWord();
  const saveWord = useSaveVocabWord();
  const addToFolder = useAddWordToFolder();
  const removeFromFolder = useRemoveWordFromFolder();
  const renameFolderMut = useRenameVocabFolder();
  const deleteFolderMut = useDeleteVocabFolder();

  /* Map: user_vocab_word_id -> Set<folder_id> */
  const folderIdsByWordId = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const link of folderLinks) {
      let s = m.get(link.user_vocab_word_id);
      if (!s) {
        s = new Set();
        m.set(link.user_vocab_word_id, s);
      }
      s.add(link.folder_id);
    }
    return m;
  }, [folderLinks]);

  /* Counts per folder (based on user_vocab_words actually saved) */
  const countsByFolder = useMemo(() => {
    const c = new Map<string, number>();
    const validUserWordIds = new Set(userWords.map((w) => w.id));
    for (const link of folderLinks) {
      if (!validUserWordIds.has(link.user_vocab_word_id)) continue;
      c.set(link.folder_id, (c.get(link.folder_id) ?? 0) + 1);
    }
    return c;
  }, [folderLinks, userWords]);

  /* Resolve a user-saved word id by lowercased word text — used to map
     admin-set words to their saved counterpart in `user_vocab_words`. */
  const userWordIdByWord = useMemo(() => {
    const m = new Map<string, string>();
    for (const w of userWords) {
      m.set(w.word.toLowerCase(), w.id);
    }
    return m;
  }, [userWords]);

  /* Filter user words by active folder + search */
  const filteredUserWords = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return userWords.filter((w) => {
      const matchSearch =
        !q ||
        w.word.toLowerCase().includes(q) ||
        (w.definition || "").toLowerCase().includes(q) ||
        (w.uzbek_translation || "").toLowerCase().includes(q);
      if (!matchSearch) return false;
      if (activeFolderId === null) return true;
      return folderIdsByWordId.get(w.id)?.has(activeFolderId) ?? false;
    });
  }, [userWords, searchQuery, activeFolderId, folderIdsByWordId]);

  const learnedCount = userWords.filter((w) => w.is_learned).length;
  const notLearnedWords = userWords.filter((w) => !w.is_learned);
  const totalCount = userWords.length;
  const masteryPct = totalCount > 0 ? Math.round((learnedCount / totalCount) * 100) : 0;

  /* Toggle a word's membership in a folder.
     For admin-set words (have `set_id` but no row in user_vocab_words yet),
     we first save them to "Mening so'zlarim" and then link. */
  const handleToggleFolder = async (
    word: UserVocabWord | VocabWord,
    folderId: string
  ) => {
    if (!user) {
      toast.error("Tizimga kiring");
      return;
    }

    // 1. Resolve the user_vocab_word_id (saving the word first if needed).
    let userWordId: string | undefined;
    if ("user_id" in word) {
      userWordId = word.id;
    } else {
      // Admin-set word — check if already in user list, else save it.
      const existingId = userWordIdByWord.get(word.word.toLowerCase());
      if (existingId) {
        userWordId = existingId;
      } else {
        try {
          const saved = await saveWord.mutateAsync({
            word: word.word,
            definition: word.definition ?? undefined,
            uzbek_translation:
              "uzbek_translation" in word ? (word.uzbek_translation ?? undefined) : undefined,
            example_sentence:
              "example_sentence" in word ? (word.example_sentence ?? undefined) : undefined,
            part_of_speech: word.part_of_speech ?? undefined,
            pronunciation: word.pronunciation ?? undefined,
            audio_url:
              "audio_url" in word
                ? ((word as { audio_url: string | null }).audio_url ?? undefined)
                : undefined,
            source: "set",
          });
          userWordId = (saved as { id: string }).id;
        } catch (e: unknown) {
          // Duplicate — look up the existing id directly.
          const msg = e instanceof Error ? e.message : "";
          if (msg.includes("allaqachon saqlangan")) {
            const { data: existing } = await supabase
              .from("user_vocab_words")
              .select("id")
              .eq("user_id", user.id)
              .eq("word", word.word.toLowerCase().trim())
              .maybeSingle();
            if (existing?.id) {
              userWordId = existing.id;
            } else {
              toast.error("So'zni saqlab bo'lmadi");
              return;
            }
          } else {
            toast.error(msg || "So'zni saqlab bo'lmadi");
            return;
          }
        }
      }
    }

    if (!userWordId) return;

    // 2. Toggle the folder link.
    const inFolder = folderIdsByWordId.get(userWordId)?.has(folderId) ?? false;
    if (inFolder) {
      removeFromFolder.mutate({ folderId, userVocabWordId: userWordId });
    } else {
      addToFolder.mutate({ folderId, userVocabWordId: userWordId });
    }
  };

  const handleRenameFolder = (f: VocabFolder) => {
    setRenameFolder(f);
    setRenameValue(f.name);
  };

  /* Custom delete confirmation — replaces native confirm() so users get
     a clear explanation of what stays vs. what is removed. */
  const [deleteFolder, setDeleteFolder] = useState<VocabFolder | null>(null);
  const handleDeleteFolder = (f: VocabFolder) => setDeleteFolder(f);
  const confirmDeleteFolder = () => {
    if (!deleteFolder) return;
    const folderId = deleteFolder.id;
    deleteFolderMut.mutate(folderId, {
      onSuccess: () => {
        if (activeFolderId === folderId) setActiveFolderId(null);
        setDeleteFolder(null);
      },
    });
  };

  /* Quick-save handler used inside the flashcard back button.
     - folderId === null → just save the word to "Mening so'zlarim".
     - folderId !== null → save (if needed), then toggle membership. */
  const handleQuickSaveAndAddToFolder = async (
    word: UserVocabWord | VocabWord,
    folderId: string | null
  ) => {
    if (folderId !== null) {
      await handleToggleFolder(word, folderId);
      return;
    }
    if ("user_id" in word) {
      toast.message("Bu so'z lug'atingizda allaqachon bor");
      return;
    }
    if (!user) {
      toast.error("Tizimga kiring");
      return;
    }
    const existingId = userWordIdByWord.get(word.word.toLowerCase());
    if (existingId) {
      toast.message("Bu so'z lug'atingizda allaqachon bor");
      return;
    }
    try {
      await saveWord.mutateAsync({
        word: word.word,
        definition: word.definition ?? undefined,
        uzbek_translation:
          "uzbek_translation" in word ? (word.uzbek_translation ?? undefined) : undefined,
        example_sentence:
          "example_sentence" in word ? (word.example_sentence ?? undefined) : undefined,
        part_of_speech: word.part_of_speech ?? undefined,
        pronunciation: word.pronunciation ?? undefined,
        audio_url:
          "audio_url" in word
            ? ((word as { audio_url: string | null }).audio_url ?? undefined)
            : undefined,
        source: "set",
      });
      toast.success("Mening so'zlarimga saqlandi");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Saqlab bo'lmadi";
      if (msg.includes("allaqachon saqlangan")) {
        toast.message("Bu so'z lug'atingizda allaqachon bor");
      } else {
        toast.error(msg);
      }
    }
  };

  const startReview = (words: (UserVocabWord | VocabWord)[]) => {
    // Unlimited: full shuffled deck, no .slice cap. User can stop anytime.
    const shuffled = [...words].sort(() => Math.random() - 0.5);
    setReviewWords(shuffled);
    setReviewMode(true);
  };

  // Practice an entire admin set (SAT / IELTS) directly — fetches ALL words
  // for the set and feeds them into the unlimited flashcard runner.
  const [practiceSetId, setPracticeSetId] = useState<string | null>(null);
  const { data: practiceSetWords = [], isLoading: practiceSetLoading } = useVocabWords(
    practiceSetId || undefined
  );
  // Trigger review once words load for the chosen set.
  useEffect(() => {
    if (practiceSetId && practiceSetWords.length > 0 && !reviewMode) {
      // Prioritize words user has NOT yet marked correct.
      const learnedSetIds = new Set(
        setProgress.filter((p) => p.times_correct > 0).map((p) => p.vocab_word_id)
      );
      const notLearned = practiceSetWords.filter((w) => !learnedSetIds.has(w.id));
      const ordered = notLearned.length > 0 ? notLearned : practiceSetWords;
      startReview(ordered);
      setPracticeSetId(null);
    }
  }, [practiceSetId, practiceSetWords, setProgress, reviewMode]);


  /* Build a folder → user words index for the per-folder flashcard CTAs. */
  const wordsByFolderId = useMemo(() => {
    const m = new Map<string, UserVocabWord[]>();
    const wordsById = new Map(userWords.map((w) => [w.id, w] as const));
    for (const link of folderLinks) {
      const w = wordsById.get(link.user_vocab_word_id);
      if (!w) continue;
      const arr = m.get(link.folder_id) ?? [];
      arr.push(w);
      m.set(link.folder_id, arr);
    }
    return m;
  }, [folderLinks, userWords]);

  if (reviewMode) {
    return (
      <SidebarLayout>
        <div className="max-w-2xl mx-auto p-4 md:p-8">
          <FlashcardReview
            words={reviewWords}
            onClose={() => setReviewMode(false)}
            folders={folders}
            savedWordIdsByText={userWordIdByWord}
            folderIdsByUserWordId={folderIdsByWordId}
            onQuickSaveAndAddToFolder={handleQuickSaveAndAddToFolder}
            title={`${reviewWords.length} ta so'z · Cheksiz mashq`}
            onAnswer={(word, correct) => {
              // Only persist progress for admin-set words (have set_id).
              if ("set_id" in word) {
                upsertSetProgress.mutate({ vocabWordId: word.id, correct });
              }
            }}
          />
        </div>
      </SidebarLayout>
    );
  }


  /* ---------- Sub-views (kept inside Main so we don't reshape its API) ---------- */

  // SET DETAIL — when a Toplam is opened
  if (selectedSetId) {
    const setMeta = vocabSets.find((s) => s.id === selectedSetId);
    return (
      <SidebarLayout>
        <div className="relative min-h-screen">
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -top-40 left-1/4 h-[460px] w-[460px] rounded-full bg-emerald-500/10 blur-3xl" />
          </div>
          <div className="max-w-5xl mx-auto p-4 md:p-8 pb-24 md:pb-12">
            <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
              <Button
                variant="ghost"
                onClick={() => setSelectedSetId(null)}
                className="h-9 px-3 rounded-full text-muted-foreground hover:text-foreground hover:bg-accent/60"
              >
                ← Lug'at
              </Button>
              <Button
                onClick={() => startReview(setWords)}
                disabled={setWords.length === 0}
                className="h-11 px-5 rounded-full bg-emerald-500 hover:bg-emerald-500/90 text-white font-semibold shadow-sm"
              >
                <Play className="h-4 w-4 mr-2 fill-white" /> Mashqni boshlash
              </Button>
            </div>

            {setMeta && (
              <div className="mb-6">
                <div className="inline-flex items-center gap-1.5 mb-2">
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-[10px] font-semibold uppercase tracking-wider text-emerald-500">
                    {setMeta.exam_type}
                  </span>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {setMeta.word_count} so'z
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-foreground">
                  {setMeta.name}
                </h1>
                {setMeta.description && (
                  <p className="text-sm text-muted-foreground mt-1.5 max-w-2xl">{setMeta.description}</p>
                )}
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              {setWords.map((w) => {
                const userId = userWordIdByWord.get(w.word.toLowerCase());
                return (
                  <WordCard
                    key={w.id}
                    word={w}
                    isUserWord={!!userId}
                    folders={folders}
                    folderIdsForWord={userId ? folderIdsByWordId.get(userId) ?? new Set() : new Set()}
                    onToggleFolder={(folderId) => handleToggleFolder(w, folderId)}
                    onCreateFolder={() => setCreateFolderOpen(true)}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  // MAIN DASHBOARD
  // Smart "continue learning" priority: not-learned > all
  const primaryReviewWords = notLearnedWords.length > 0 ? notLearnedWords : userWords;
  const hasAnyWords = userWords.length > 0;
  const visibleMyWords = showAllMyWords ? filteredUserWords : filteredUserWords.slice(0, 6);

  return (
    <SidebarLayout>
      <div className="relative min-h-screen">
        {/* Ambient wash — single quiet emerald glow, Apple restraint */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -top-32 left-1/3 h-[520px] w-[520px] rounded-full bg-emerald-500/8 blur-3xl" />
        </div>

        <div className="max-w-6xl mx-auto p-4 md:p-8 pb-24 md:pb-12 space-y-10 md:space-y-12">
          {/* ===== HERO ===== */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="pt-2"
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
                Lug'at
              </span>
              <span className="h-1 w-1 rounded-full bg-muted-foreground/40" />
              <span className="text-[10.5px] font-medium text-muted-foreground">
                So'z o'rganish
              </span>
            </div>
            <h1 className="text-[2rem] sm:text-5xl font-semibold tracking-[-0.04em] leading-[1.05] text-foreground max-w-3xl">
              Bir kunda{" "}
              <span className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
                10 ta yangi so'z
              </span>
              .
            </h1>
            <p className="mt-3 text-base sm:text-lg text-muted-foreground max-w-2xl">
              Kartochkalar bilan mashq qiling, hikoyalardan kontekstda o'rganing va
              o'z to'plamlaringizni tuzing — hammasi bir joyda.
            </p>

            {/* Primary CTA card — the "high ROI" entry point */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mt-7 grid gap-4 lg:grid-cols-[1.4fr_1fr]"
            >
              {/* Big "Continue learning" card */}
              <button
                onClick={() => hasAnyWords ? startReview(primaryReviewWords) : setAddModalOpen(true)}
                className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white p-7 sm:p-8 text-left shadow-[0_20px_60px_-20px_hsl(160_84%_39%/0.55)] hover:shadow-[0_30px_80px_-20px_hsl(160_84%_39%/0.65)] transition-all duration-300 hover:-translate-y-0.5"
              >
                <div className="absolute -top-12 -right-12 h-48 w-48 rounded-full bg-white/15 blur-3xl" />
                <div className="absolute top-6 right-6 h-12 w-12 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                  <Play className="h-5 w-5 fill-white" />
                </div>
                <div className="relative">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 mb-2">
                    {hasAnyWords ? "Davom ettirish" : "Boshlash"}
                  </div>
                  <div className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] mb-1.5">
                    {hasAnyWords ? "Hoziroq mashq qilish" : "Birinchi so'zni qo'shing"}
                  </div>
                  <p className="text-sm sm:text-[15px] text-white/85 max-w-md">
                    {hasAnyWords
                      ? `${primaryReviewWords.length} ta so'z kartochkalarda — bir bosishda boshlanadi.`
                      : "Inglizcha so'z yozing — biz tarjima, ta'rif va talaffuzni topib beramiz."}
                  </p>
                  <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold">
                    {hasAnyWords ? "Kartochkalarni ochish" : "So'z qo'shish"}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </button>

              {/* Stats column */}
              <div className="grid grid-cols-2 gap-3">
                <StatTile icon={BookMarked} tone="emerald" value={totalCount} label="Jami so'zlar" />
                <StatTile icon={CheckCircle2} tone="teal" value={learnedCount} label="O'rganilgan" />
                <StatTile icon={Target} tone="amber" value={notLearnedWords.length} label="Takror kerak" />
                <StatTile icon={Zap} tone="violet" value={`${masteryPct}%`} label="Mahorat" />
              </div>
            </motion.div>
          </motion.section>

          {/* ===== TOPLAMLAR (high-ROI, prominent) ===== */}
          {vocabSets.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
            >
              <SectionHeader
                eyebrow="Tayyor to'plamlar"
                title="Imtihonga maxsus"
                desc="SAT va IELTS uchun tanlangan so'zlar — kartochkalarda mashq qiling"
              />
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {vocabSets.map((s, i) => {
                  const tone = TONES[i % TONES.length];
                  return (
                    <motion.button
                      key={s.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      onClick={() => setSelectedSetId(s.id)}
                      className="group relative rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 hover:border-emerald-500/40 hover:shadow-[0_20px_50px_-25px_hsl(var(--foreground)/0.25)] p-5 text-left overflow-hidden transition-all duration-300 hover:-translate-y-1"
                    >
                      <div className={`absolute -top-12 -right-12 h-32 w-32 rounded-full ${tone.bg} blur-2xl opacity-50 group-hover:opacity-100 transition-opacity`} />
                      <div className="relative flex items-start justify-between mb-4">
                        <div className={`h-11 w-11 rounded-2xl ${tone.bg} ring-1 ring-inset ${tone.ring} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                          <BookMarked className={`h-5 w-5 ${tone.icon}`} strokeWidth={2.2} />
                        </div>
                        <span className={`px-2.5 py-1 rounded-full ${tone.bg} text-[10px] font-bold uppercase tracking-wider ${tone.icon}`}>
                          {s.exam_type}
                        </span>
                      </div>
                      <h3 className="relative text-[17px] font-semibold tracking-tight text-foreground mb-1.5">{s.name}</h3>
                      {s.description && (
                        <p className="relative text-[13px] text-muted-foreground leading-relaxed line-clamp-2 mb-4">
                          {s.description}
                        </p>
                      )}
                      <div className="relative flex items-center justify-between pt-3 border-t border-border/40">
                        <span className="text-xs text-muted-foreground">
                          <span className="font-bold text-foreground tabular-nums">{s.word_count}</span> ta so'z
                        </span>
                        <span className={`text-[13px] font-semibold ${tone.icon} flex items-center gap-1 transition-transform group-hover:translate-x-0.5`}>
                          Boshlash <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </motion.section>
          )}

          {/* ===== HIKOYALAR (was Eksperimentlar — now integrated) ===== */}
          {(storiesLoading || stories.length > 0) && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <SectionHeader
                eyebrow="Hikoyalar"
                title="Kontekstda o'rganing"
                desc="So'zlar tagiga chiziq tortilgan — ustiga bosing va ta'rifni, talaffuzni, tarjimani ko'ring"
              />

              {storiesLoading ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-64 rounded-3xl bg-muted/40 animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {stories.slice(0, 6).map((story, i) => (
                    <StoryCardMini key={story.id} story={story} index={i} />
                  ))}
                </div>
              )}
            </motion.section>
          )}

          {/* ===== MENING SO'ZLARIM ===== */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
          >
            <div className="flex items-end justify-between gap-3 mb-5 flex-wrap">
              <div>
                <SectionHeader
                  eyebrow="Mening so'zlarim"
                  title="Shaxsiy lug'atingiz"
                  desc="Saqlagan so'zlar, jildlar va o'rganish holati"
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  onClick={() => setCreateFolderOpen(true)}
                  variant="outline"
                  className="h-10 px-3.5 rounded-full border-border/60 bg-card/60 hover:bg-accent/60 text-foreground font-medium"
                >
                  <FolderPlus className="h-4 w-4 mr-1.5 text-emerald-500" /> Jild
                </Button>
                <Button
                  onClick={() => setAddModalOpen(true)}
                  className="h-10 px-4 rounded-full bg-foreground text-background hover:bg-foreground/90 font-semibold shadow-sm"
                >
                  <Plus className="h-4 w-4 mr-1.5" /> So'z qo'shish
                </Button>
              </div>
            </div>

            {/* Folder bar */}
            {folders.length > 0 && (
              <div className="mb-4">
                <FolderBar
                  folders={folders}
                  countsByFolder={countsByFolder}
                  totalCount={userWords.length}
                  activeFolderId={activeFolderId}
                  onSelect={setActiveFolderId}
                  onRename={handleRenameFolder}
                  onDelete={handleDeleteFolder}
                />
              </div>
            )}

            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="So'z, ta'rif yoki tarjima bo'yicha qidiring..."
                className="h-11 pl-11 rounded-2xl bg-card/60 backdrop-blur-xl border-border/60 focus-visible:ring-emerald-500/30"
              />
            </div>

            {userWordsLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
              </div>
            ) : filteredUserWords.length === 0 ? (
              <div className="rounded-3xl bg-card/40 backdrop-blur-xl border border-dashed border-border/70 px-6 py-14 text-center">
                <div className="h-14 w-14 mx-auto mb-4 rounded-2xl bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/20 flex items-center justify-center">
                  <BookOpen className="h-6 w-6 text-emerald-500" strokeWidth={2} />
                </div>
                <h3 className="text-base font-semibold text-foreground mb-1.5">
                  {searchQuery ? "Hech narsa topilmadi" : "Hali so'z qo'shilmagan"}
                </h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-5">
                  {searchQuery
                    ? "Boshqa so'z bilan urinib ko'ring"
                    : "Yuqoridagi to'plamlardan birini oching yoki o'z so'zingizni qo'shing"}
                </p>
                {!searchQuery && (
                  <Button
                    onClick={() => setAddModalOpen(true)}
                    className="h-10 px-5 rounded-full bg-emerald-500 hover:bg-emerald-500/90 text-white font-semibold"
                  >
                    <Plus className="h-4 w-4 mr-1.5" /> Birinchi so'z
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="grid gap-3 md:grid-cols-2">
                  {visibleMyWords.map((w) => (
                    <WordCard
                      key={w.id}
                      word={w}
                      isUserWord
                      onDelete={() => deleteWord.mutate(w.id)}
                      onToggleLearned={() => toggleLearned.mutate({ wordId: w.id, isLearned: !w.is_learned })}
                      folders={folders}
                      folderIdsForWord={folderIdsByWordId.get(w.id) ?? new Set()}
                      onToggleFolder={(folderId) => handleToggleFolder(w, folderId)}
                      onCreateFolder={() => setCreateFolderOpen(true)}
                    />
                  ))}
                </div>
                {filteredUserWords.length > 6 && (
                  <div className="mt-5 flex justify-center">
                    <Button
                      onClick={() => setShowAllMyWords((v) => !v)}
                      variant="outline"
                      className="h-10 px-5 rounded-full border-border/60 bg-card/60 hover:bg-accent/60 font-medium"
                    >
                      {showAllMyWords ? "Kamroq ko'rsatish" : `Hammasini ko'rsatish (${filteredUserWords.length})`}
                      <ChevronRight className={cn("h-4 w-4 ml-1.5 transition-transform", showAllMyWords && "rotate-90")} />
                    </Button>
                  </div>
                )}
              </>
            )}
          </motion.section>

          {/* ===== Per-folder mashq (compact) ===== */}
          {folders.length > 0 && hasAnyWords && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <SectionHeader
                eyebrow="Jildlar bo'yicha mashq"
                title="Maqsadli takrorlash"
                desc="Har bir jildni alohida kartochkalarda mashq qiling"
              />
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {folders.map((f, i) => {
                  const tone = TONES[i % TONES.length];
                  const folderWords = wordsByFolderId.get(f.id) ?? [];
                  return (
                    <FlashcardCTA
                      key={f.id}
                      tone={tone.key}
                      icon={Folder}
                      title={f.name}
                      desc={folderWords.length === 0 ? "Bu jildda hali so'z yo'q" : "Random tartibda mashq"}
                      count={folderWords.length}
                      onClick={() => startReview(folderWords)}
                      disabled={folderWords.length === 0}
                    />
                  );
                })}
              </div>
            </motion.section>
          )}
        </div>
      </div>

      <AddWordModal open={addModalOpen} onClose={() => setAddModalOpen(false)} />
      <CreateFolderModal open={createFolderOpen} onClose={() => setCreateFolderOpen(false)} />

      {/* Rename folder dialog */}
      <Dialog
        open={!!renameFolder}
        onOpenChange={(v) => !v && setRenameFolder(null)}
      >
        <DialogContent className="max-w-sm p-0 rounded-3xl overflow-hidden border-border/60 bg-background/95 backdrop-blur-2xl">
          <DialogHeader className="px-6 pt-6 pb-2">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Pencil className="h-4 w-4 text-emerald-500" />
              Jild nomini o'zgartirish
            </DialogTitle>
          </DialogHeader>
          <div className="px-6 pb-6 pt-3 space-y-4">
            <Input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              autoFocus
              maxLength={60}
              onKeyDown={(e) => {
                if (e.key === "Enter" && renameFolder && renameValue.trim()) {
                  renameFolderMut.mutate(
                    { id: renameFolder.id, name: renameValue.trim() },
                    { onSuccess: () => setRenameFolder(null) }
                  );
                }
              }}
              className="h-11 rounded-xl bg-card/60 border-border/60 focus-visible:ring-emerald-500/30"
            />
            <div className="flex items-center justify-end gap-2">
              <Button variant="ghost" onClick={() => setRenameFolder(null)} className="h-10 px-4 rounded-xl">
                Bekor qilish
              </Button>
              <Button
                onClick={() => {
                  if (!renameFolder || !renameValue.trim()) return;
                  renameFolderMut.mutate(
                    { id: renameFolder.id, name: renameValue.trim() },
                    { onSuccess: () => setRenameFolder(null) }
                  );
                }}
                disabled={!renameValue.trim() || renameFolderMut.isPending}
                className="h-10 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-500/90 text-white font-semibold"
              >
                Saqlash
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete folder confirmation */}
      <AlertDialog open={!!deleteFolder} onOpenChange={(v) => !v && setDeleteFolder(null)}>
        <AlertDialogContent className="rounded-3xl border-border/60 bg-background/95 backdrop-blur-2xl">
          <AlertDialogHeader>
            <div className="h-11 w-11 rounded-2xl bg-rose-500/10 ring-1 ring-inset ring-rose-500/20 flex items-center justify-center mb-2">
              <Trash2 className="h-5 w-5 text-rose-500" />
            </div>
            <AlertDialogTitle className="text-lg">
              "{deleteFolder?.name}" jildini o'chirishni tasdiqlang
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>Quyidagilar amalga oshiriladi:</p>
                <ul className="space-y-1.5">
                  <li className="flex items-start gap-2">
                    <X className="h-3.5 w-3.5 mt-0.5 text-rose-500 shrink-0" />
                    <span>
                      <span className="font-semibold text-foreground">Jild</span> ro'yxatdan o'chiriladi
                      {deleteFolder && (countsByFolder.get(deleteFolder.id) ?? 0) > 0 && (
                        <>
                          {" "}
                          <span className="font-semibold text-foreground">
                            ({countsByFolder.get(deleteFolder.id)} ta so'z bilan bog'langan)
                          </span>
                        </>
                      )}
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 text-emerald-500 shrink-0" />
                    <span>
                      So'zlarning o'zi{" "}
                      <span className="font-semibold text-foreground">"Mening so'zlarim"</span>
                      da saqlanib qoladi — faqat jildga bog'lanish uziladi.
                    </span>
                  </li>
                </ul>
                <p className="text-[11px] text-muted-foreground/80 pt-1">Bu amalni qaytarib bo'lmaydi.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteFolder}
              disabled={deleteFolderMut.isPending}
              className="rounded-xl bg-rose-500 hover:bg-rose-500/90 text-white"
            >
              {deleteFolderMut.isPending ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> O'chirilmoqda</>
              ) : (
                <><Trash2 className="h-4 w-4 mr-2" /> O'chirish</>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarLayout>
  );
}

/* ===================== Section Header ===================== */
function SectionHeader({ eyebrow, title, desc }: { eyebrow: string; title: string; desc?: string }) {
  return (
    <div>
      <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400 mb-1.5">
        {eyebrow}
      </div>
      <h2 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.03em] text-foreground leading-tight">
        {title}
      </h2>
      {desc && <p className="text-sm text-muted-foreground mt-1.5 max-w-2xl">{desc}</p>}
    </div>
  );
}

/* ===================== Story Card (compact, integrated into Lug'at) ===================== */
function StoryCardMini({ story, index }: { story: AiStory; index: number }) {
  const minutes = Math.max(1, Math.round(story.reading_time_seconds / 60));
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.06, 0.4), duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link to={`/learning/vocabulary/story/${story.id}`} className="group block">
        <div className="overflow-hidden h-full rounded-3xl border border-border/60 bg-card/60 backdrop-blur-xl shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-1 hover:border-emerald-500/40">
          <div className="relative aspect-[16/10] overflow-hidden bg-muted">
            {story.cover_image_url ? (
              <img
                src={story.cover_image_url}
                alt={story.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-emerald-500/20 via-teal-500/15 to-sky-500/15 flex items-center justify-center">
                <BookOpen className="h-10 w-10 text-foreground/30" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
            <div className="absolute top-3 left-3 flex items-center gap-1.5">
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase bg-background/90 text-foreground backdrop-blur">
                {story.exam_type === "sat" ? "SAT" : story.exam_type === "ielts" ? "IELTS" : "Umumiy"}
              </span>
            </div>
          </div>
          <div className="p-5 space-y-2.5">
            <h3 className="text-[15px] sm:text-base font-semibold tracking-tight line-clamp-2 leading-snug text-foreground group-hover:text-emerald-500 transition-colors">
              {story.title}
            </h3>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {minutes} daqiqa
              </span>
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                {(story.glosses ?? []).length} so'z
              </span>
              <span className="ml-auto inline-flex items-center gap-1 text-foreground/70 group-hover:text-emerald-500 transition-colors">
                O'qish
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}


/* ===================== Helpers ===================== */
const TONES = [
  { key: "emerald" as const, bg: "bg-emerald-500/10", ring: "ring-emerald-500/20", icon: "text-emerald-500", solid: "bg-emerald-500" },
  { key: "sky" as const, bg: "bg-sky-500/10", ring: "ring-sky-500/20", icon: "text-sky-500", solid: "bg-sky-500" },
  { key: "violet" as const, bg: "bg-violet-500/10", ring: "ring-violet-500/20", icon: "text-violet-500", solid: "bg-violet-500" },
  { key: "amber" as const, bg: "bg-amber-500/10", ring: "ring-amber-500/20", icon: "text-amber-500", solid: "bg-amber-500" },
  { key: "rose" as const, bg: "bg-rose-500/10", ring: "ring-rose-500/20", icon: "text-rose-500", solid: "bg-rose-500" },
  { key: "teal" as const, bg: "bg-teal-500/10", ring: "ring-teal-500/20", icon: "text-teal-500", solid: "bg-teal-500" },
];

const TONE_MAP: Record<string, typeof TONES[number]> = TONES.reduce((acc, t) => ({ ...acc, [t.key]: t }), {});

function StatTile({
  icon: Icon,
  tone,
  value,
  label,
}: {
  icon: typeof BookOpen;
  tone: string;
  value: number | string;
  label: string;
}) {
  const t = TONE_MAP[tone] ?? TONES[0];
  return (
    <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 p-4 flex items-center gap-3">
      <div className={`h-10 w-10 shrink-0 rounded-xl ${t.bg} ring-1 ring-inset ${t.ring} flex items-center justify-center`}>
        <Icon className={`h-4 w-4 ${t.icon}`} strokeWidth={2.2} />
      </div>
      <div className="min-w-0">
        <div className={`text-xl font-bold ${t.icon} tabular-nums leading-none`}>{value}</div>
        <p className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wider mt-1.5">
          {label}
        </p>
      </div>
    </div>
  );
}

function FlashcardCTA({
  icon: Icon,
  tone,
  title,
  desc,
  count,
  onClick,
  disabled,
  primary,
}: {
  icon: typeof BookOpen;
  tone: string;
  title: string;
  desc: string;
  count: number;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  const t = TONE_MAP[tone] ?? TONES[0];
  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      whileHover={disabled ? undefined : { y: -2 }}
      className={cn(
        "group relative rounded-2xl backdrop-blur-xl border p-5 text-left overflow-hidden transition-all",
        primary
          ? `bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/40`
          : "bg-card/60 border-border/60 hover:border-border hover:shadow-lg",
        disabled && "opacity-40 cursor-not-allowed"
      )}
    >
      <div className={`absolute -top-12 -right-12 h-32 w-32 rounded-full ${t.bg} blur-2xl opacity-0 group-hover:opacity-100 transition-opacity`} />
      <div className="relative flex items-start gap-3 mb-3">
        <div className={`h-11 w-11 rounded-xl ${t.bg} ring-1 ring-inset ${t.ring} flex items-center justify-center`}>
          <Icon className={`h-5 w-5 ${t.icon}`} strokeWidth={2.2} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground leading-snug mt-0.5">{desc}</p>
        </div>
      </div>
      <div className="relative flex items-center justify-between pt-3 border-t border-border/40">
        <span className="text-xs text-muted-foreground">
          <span className="font-bold text-foreground tabular-nums">{count}</span> ta so'z
        </span>
        <span className={`text-xs font-semibold ${t.icon} flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity`}>
          Boshlash <ArrowRight className="h-3 w-3" />
        </span>
      </div>
    </motion.button>
  );
}

// Suppress ScrollArea unused (we may add back later)
void ScrollArea;
