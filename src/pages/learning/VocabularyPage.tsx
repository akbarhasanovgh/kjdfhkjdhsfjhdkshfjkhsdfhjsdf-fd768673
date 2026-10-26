import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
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
  useSplitVocabFolder,
  SPLIT_THRESHOLD,
  SPLIT_CHUNK_SIZE,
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
import { CustomIcon } from "@/components/CustomIcon";
// (Exam wordmark logos intentionally removed from picker cards)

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
  const queryClient = useQueryClient();

  const handleLookup = async () => {
    if (!word.trim()) return;
    setLoading(true);
    try {
      // Enforce + count tarjima for every search (cache hits included)
      const uid = (await supabase.auth.getUser()).data.user?.id;
      if (uid) {
        const { data: canTranslate } = await supabase.rpc("check_usage_limit", {
          target_user_id: uid,
          limit_type: "translation",
        });
        if (canTranslate === false) {
          toast.error("Tarjima limiti tugadi. Obunangizni yangilang yoki keyingi oyda urinib ko'ring.");
          return;
        }
        // Count BEFORE translate so cache hits + failures still increment
        await supabase.rpc("increment_usage", {
          target_user_id: uid,
          limit_type: "translation",
        });
        await queryClient.invalidateQueries({ queryKey: ["usage", uid] });
        await queryClient.refetchQueries({ queryKey: ["usage", uid] });
      }

      const dictResult = await lookupWord(word);
      let uzbekTranslation = "";
      try {
        uzbekTranslation = await translateToUzbek(word);
      } catch (e: unknown) {
        toast.error(e instanceof Error ? e.message : "Tarjima limiti tugadi");
      }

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
      <DialogContent className="max-w-md p-0 rounded-2xl overflow-hidden border-border bg-background shadow-lg">
        <DialogHeader className="px-6 pt-6 pb-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-primary/10 ring-1 ring-inset ring-primary/20 flex items-center justify-center">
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
              className="h-11 rounded-xl bg-secondary border-border focus-visible:ring-primary/30"
            />
            <Button
              onClick={handleLookup}
              disabled={loading || !word.trim()}
              className="h-11 px-4 rounded-xl bg-secondary hover:bg-secondary/80 border border-border text-foreground shrink-0"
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
                className="rounded-2xl bg-card border border-border shadow-xs p-4 space-y-3"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xl font-bold text-foreground">{word}</span>
                  {looked.pronunciation && (
                    <span className="text-sm text-muted-foreground">{looked.pronunciation}</span>
                  )}
                  {looked.audio_url && (
                    <button
                      onClick={() => playAudio(looked.audio_url)}
                      className="h-7 w-7 rounded-lg bg-primary/10 ring-1 ring-inset ring-primary/20 flex items-center justify-center hover:bg-primary/20 transition-colors"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-primary" />
                    </button>
                  )}
                  {looked.part_of_speech && (
                    <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {looked.part_of_speech}
                    </span>
                  )}
                </div>

                {looked.uzbek && (
                  <div className="text-base font-semibold text-primary">{looked.uzbek}</div>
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
                    <p className="text-sm italic text-muted-foreground mt-0.5 pl-3 border-l-2 border-primary/30">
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
            className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold shadow-sm"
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
  return <BookMarked className="h-4 w-4 text-primary" strokeWidth={2.2} />;
}

function vocabMatchKey(word: string, definition?: string | null) {
  return `${word.toLowerCase().trim()}|${(definition ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()}`;
}

/* ===================== Flashcard Review ===================== */
function FlashcardReview({
  words,
  onClose,
  folders,
  savedWordIdsByText,
  adminVocabIdByText,
  folderIdsByUserWordId,
  onQuickSaveAndAddToFolder,
  onAnswer,
  title,
}: {
  words: (UserVocabWord | VocabWord)[];
  onClose: () => void;
  folders?: VocabFolder[];
  savedWordIdsByText?: Map<string, string>;
  /** Maps lowercased word text → admin `vocab_words.id`. Used to resolve
   *  the admin id for user-saved words so flashcard-image can serve the
   *  cached/AI-generated image instead of falling back to no-image. */
  adminVocabIdByText?: Map<string, string>;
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
  const normalizedWordText = wordText.toLowerCase().trim();
  const adminVocabWordId =
    currentWord && "set_id" in currentWord
      ? (currentWord.id as string)
      : (currentWord
          ? ("vocab_word_id" in currentWord ? currentWord.vocab_word_id : null) ??
            adminVocabIdByText?.get(vocabMatchKey(currentWord.word, currentWord.definition)) ??
            adminVocabIdByText?.get(normalizedWordText) ??
            null
          : null);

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
        vocabWordId:
          "set_id" in next
            ? (next.id as string)
            : ("vocab_word_id" in next ? next.vocab_word_id : null) ??
              adminVocabIdByText?.get(vocabMatchKey(next.word, next.definition)) ??
              adminVocabIdByText?.get(next.word.toLowerCase().trim()) ??
              null,
      });
    }
  }, [safeIndex, words, adminVocabIdByText]);

  // ---- Swipe-to-answer (motion values) ----
  const dragX = useMotionValue(0);
  const cardRotate = useTransform(dragX, [-220, 0, 220], [-12, 0, 12]);
  const yesOpacity = useTransform(dragX, [40, 140], [0, 1]);
  const noOpacity = useTransform(dragX, [-140, -40], [1, 0]);

  // ---- Early returns are safe below this line ----
  if (words.length === 0) {
    return (
      <div className="rounded-2xl bg-card border border-border shadow-xs p-12 text-center">
        <div className="h-14 w-14 mx-auto mb-4 rounded-2xl bg-primary/10 ring-1 ring-inset ring-primary/20 flex items-center justify-center">
          <BookOpen className="h-6 w-6 text-primary" />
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
        className="relative rounded-2xl bg-card border border-border shadow-xs p-10 text-center overflow-hidden"
      >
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
          <div className="rounded-2xl bg-primary/10 ring-1 ring-inset ring-primary/20 p-4">
            <span className="text-2xl font-bold text-primary tabular-nums">{results.correct}</span>
            <p className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wider mt-1">To'g'ri</p>
          </div>
          <div className="rounded-2xl bg-rose-500/10 ring-1 ring-inset ring-rose-500/20 p-4">
            <span className="text-2xl font-bold text-rose-500 tabular-nums">{results.wrong}</span>
            <p className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wider mt-1">Noto'g'ri</p>
          </div>
        </div>

        <Button
          onClick={onClose}
          className="h-11 px-6 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold"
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
              className="h-full bg-primary"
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
        <motion.div
          key={`card-${safeIndex}`}
          drag={flipped ? "x" : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.6}
          style={{ x: dragX, rotate: cardRotate }}
          onDragEnd={(_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
            const threshold = 120;
            if (info.offset.x > threshold || info.velocity.x > 600) {
              handleAnswer(true);
              dragX.set(0);
            } else if (info.offset.x < -threshold || info.velocity.x < -600) {
              handleAnswer(false);
              dragX.set(0);
            }
          }}
          onClick={() => { if (Math.abs(dragX.get()) < 6) setFlipped(!flipped); }}
          className={`w-full text-left ${flipped ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
        >
        <div className="relative rounded-2xl bg-card border border-border shadow-xs p-6 sm:p-10 md:p-12 lg:p-14 min-h-[300px] sm:min-h-[360px] md:min-h-[414px] lg:min-h-[486px] flex flex-col items-center justify-center text-center overflow-hidden">
          {/* Swipe hint overlays — only visible while dragging */}
          {flipped && (
            <>
              <motion.div
                style={{ opacity: yesOpacity }}
                className="pointer-events-none absolute top-4 left-4 rounded-xl border-2 border-emerald-500 px-3 py-1 rotate-[-12deg] text-emerald-500 font-bold text-sm tracking-wider"
              >
                BILDIM
              </motion.div>
              <motion.div
                style={{ opacity: noOpacity }}
                className="pointer-events-none absolute top-4 right-4 rounded-xl border-2 border-rose-500 px-3 py-1 rotate-[12deg] text-rose-500 font-bold text-sm tracking-wider"
              >
                BILMADIM
              </motion.div>
            </>
          )}

          <AnimatePresence mode="wait">
            {!flipped ? (
              <motion.div
                key="front"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                <div className="text-[2rem] sm:text-5xl md:text-[3.375rem] lg:text-[4rem] font-bold text-foreground tracking-tight mb-3 break-words max-w-full">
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
                className="space-y-3 md:space-y-5 max-w-md md:max-w-xl lg:max-w-2xl w-full flex flex-col items-center"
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
                    className="relative w-full max-w-[260px] md:max-w-[324px] lg:max-w-[378px] aspect-[16/10] rounded-2xl overflow-hidden bg-muted/40 ring-1 ring-inset ring-border/60 mb-1"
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
                    className="relative w-20 h-20 md:w-[6.3rem] md:h-[6.3rem] lg:w-[7.2rem] lg:h-[7.2rem] rounded-2xl bg-gradient-to-br from-primary/10 via-primary/10 to-primary/5 ring-1 ring-inset ring-primary/20 flex items-center justify-center mb-1"
                    aria-hidden="true"
                  >
                    <span className="text-4xl md:text-[3.375rem] lg:text-[4rem] leading-none select-none" role="img">
                      {fallbackEmoji}
                    </span>
                  </motion.div>
                ) : null}
                {uzbek && (
                  <div className="text-2xl md:text-[2rem] lg:text-[2.7rem] font-bold text-primary tracking-tight">{uzbek}</div>
                )}
                {definition && (
                  <p className="text-base md:text-lg lg:text-xl text-foreground leading-relaxed">{definition}</p>
                )}
                {example && (
                  <div className="w-full flex justify-center pt-1">
                    <p className="text-sm md:text-base lg:text-lg italic text-muted-foreground text-center max-w-sm md:max-w-lg px-4 md:px-5 py-2 md:py-2.5 rounded-xl bg-primary/5 ring-1 ring-inset ring-primary/15">
                      "{example}"
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        </motion.div>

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
                      ? "bg-primary/15 ring-primary/30 text-primary hover:bg-primary/25"
                      : "bg-background/70 ring-border/60 text-muted-foreground hover:text-primary hover:bg-primary/10"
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
                className="w-60 p-2 rounded-2xl bg-popover border-border shadow-md"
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
                      ? "bg-primary/10 text-primary"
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
                                ? "bg-primary/10 text-primary"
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
            <button
              onClick={() => handleAnswer(false)}
              className="group h-12 md:h-14 lg:h-16 rounded-2xl bg-secondary hover:bg-muted text-foreground/80 hover:text-foreground font-medium text-[14px] md:text-base lg:text-lg tracking-tight inline-flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98]"
            >
              <RotateCcw className="h-4 w-4 md:h-5 md:w-5 transition-transform duration-300 group-hover:-rotate-45" strokeWidth={2.2} />
              Bilmadim
            </button>
            <button
              onClick={() => handleAnswer(true)}
              className="group h-12 md:h-14 lg:h-16 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-[14px] md:text-base lg:text-lg tracking-tight inline-flex items-center justify-center gap-2 shadow-xs hover:shadow-md transition-all duration-200 active:scale-[0.98]"
            >
              <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5" strokeWidth={2.2} />
              Bildim
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ===================== Word Thumb (lazy image) ===================== */
function LazyThumbInner({ word, vocabWordId }: { word: UserVocabWord | VocabWord; vocabWordId: string | null }) {
  const { url, loading } = useFlashcardImage({
    term: word.word,
    partOfSpeech: word.part_of_speech ?? undefined,
    definition: word.definition ?? undefined,
    example: ("example_sentence" in word ? word.example_sentence : null) ?? undefined,
    vocabWordId,
  });
  if (loading) return <div className="h-36 w-full rounded-xl bg-secondary animate-pulse mb-3" />;
  if (!url) return null;
  return (
    <img
      src={url}
      alt={word.word}
      loading="lazy"
      className="h-36 w-full object-cover rounded-xl border border-border mb-3"
      onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")}
    />
  );
}

function WordThumb({ word, vocabWordId }: { word: UserVocabWord | VocabWord; vocabWordId: string | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);
  return <div ref={ref}>{visible && <LazyThumbInner word={word} vocabWordId={vocabWordId} />}</div>;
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
  showImage,
  imageVocabId,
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
  /** Show a lazily loaded picture at the top of the card. */
  showImage?: boolean;
  /** Curated admin word id used to resolve the picture. */
  imageVocabId?: string | null;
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
        "group relative rounded-2xl bg-card border border-border shadow-xs hover:shadow-md hover:-translate-y-[1px] transition-all duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] p-4 transition-all",
        isLearned && "opacity-70"
      )}
    >
      {showImage && <WordThumb word={word} vocabWordId={imageVocabId ?? null} />}

      {isLearned && (
        <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-primary/10 ring-1 ring-inset ring-primary/30 flex items-center gap-1">
          <CheckCircle2 className="h-2.5 w-2.5 text-primary" />
          <span className="text-[9px] font-semibold uppercase tracking-wider text-primary">O'rganildi</span>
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
              className="h-6 w-6 rounded-lg bg-primary/10 ring-1 ring-inset ring-primary/20 flex items-center justify-center hover:bg-primary/20 transition-colors"
            >
              <Volume2 className="h-3 w-3 text-primary" />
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
                  className="h-7 px-2 rounded-lg flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                  title="Jildga qo'shish"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  {folders!.length === 0 ? "Jild" : "+ Jild"}
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-60 p-2 rounded-2xl bg-popover border-border shadow-md"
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
                              ? "bg-primary/10 text-primary"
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
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm text-primary hover:bg-primary/10 transition-colors"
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
              className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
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

      {uzbek && <p className="text-base font-semibold text-primary mb-1">{uzbek}</p>}
      {word.definition && <p className="text-sm text-foreground/90 leading-relaxed">{word.definition}</p>}
      {example && (
        <p className="text-xs italic text-muted-foreground mt-2 pl-3 border-l-2 border-primary/30">
          "{example}"
        </p>
      )}

      {folderChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-3 border-t border-border/40">
          {folderChips.map((f) => (
            <span
              key={f.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 ring-1 ring-inset ring-primary/20 text-[10px] font-semibold text-primary"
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
      <DialogContent className="max-w-sm p-0 rounded-2xl overflow-hidden border-border bg-background shadow-lg">
        <DialogHeader className="px-6 pt-6 pb-2">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <FolderPlus className="h-5 w-5 text-primary" />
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
            className="h-11 rounded-xl bg-secondary border-border focus-visible:ring-primary/30"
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
              className="h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold"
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
            ? "bg-primary/10 text-primary ring-1 ring-inset ring-primary/30"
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
                  ? "bg-primary/10 text-primary ring-1 ring-inset ring-primary/30"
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
          ? "bg-primary/10 text-primary ring-1 ring-inset ring-primary/30"
          : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
      )}
    >
      {children}
      {typeof count === "number" && (
        <span className={cn(
          "min-w-5 h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums",
          active ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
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
  const [myWordsOpen, setMyWordsOpen] = useState(false);
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const splitFolder = useSplitVocabFolder();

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

  /* Resolve admin `vocab_words.id` for each saved word by text + definition.
     Lets the flashcard runner pass `vocabWordId` to the flashcard-image
     edge function — which is required for AI image generation. Without
     it, user-saved SAT/IELTS words would only hit Wikipedia (often empty
     for abstract terms) and never show the image already generated for
     the admin word. */
  const userWordTextsKey = useMemo(
    () =>
      userWords
        .map((w) => `${vocabMatchKey(w.word, w.definition)}|${w.source_context ?? ""}`)
        .sort()
        .join(","),
    [userWords]
  );
  const { data: adminVocabMatches } = useQuery({
    queryKey: ["admin-vocab-ids-by-word", userWordTextsKey],
    enabled: userWords.length > 0,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    queryFn: async () => {
      const idByWord = new Map<string, string>();
      const wordByUserWordId = new Map<string, VocabWord>();
      const savedByDirectAdminId = new Map<string, UserVocabWord[]>();
      const directAdminIds = Array.from(
        new Set(
          userWords
            .map((w) => w.vocab_word_id ?? w.source_context)
            .filter((id): id is string => !!id && /^[0-9a-f-]{32,36}$/i.test(id))
        )
      );
      for (const saved of userWords) {
        const curatedId = saved.vocab_word_id ?? saved.source_context;
        if (!curatedId || !/^[0-9a-f-]{32,36}$/i.test(curatedId)) continue;
        const arr = savedByDirectAdminId.get(curatedId) ?? [];
        arr.push(saved);
        savedByDirectAdminId.set(curatedId, arr);
      }
      for (let i = 0; i < directAdminIds.length; i += 200) {
        const slice = directAdminIds.slice(i, i + 200);
        const { data, error } = await supabase
          .from("vocab_words")
          .select("*")
          .in("id", slice);
        if (error) throw error;
        for (const row of data ?? []) {
          const lc = (row.word || "").toLowerCase().trim();
          if (lc) idByWord.set(lc, row.id);
          idByWord.set(vocabMatchKey(row.word || "", row.definition), row.id);
          for (const saved of savedByDirectAdminId.get(row.id) ?? []) {
            wordByUserWordId.set(saved.id, row as VocabWord);
          }
        }
      }

      const lcWords = Array.from(new Set(userWords.map((w) => w.word.toLowerCase().trim())));
      // Chunk to keep URL length safe (.in() with ~200 items each).
      for (let i = 0; i < lcWords.length; i += 200) {
        const slice = lcWords.slice(i, i + 200);
        const { data, error } = await supabase
          .from("vocab_words")
          .select("id, word, definition, set_id")
          .in("word", slice);
        if (error) throw error;
        const candidateRows = (data ?? []).map((row) => ({
          row: row as VocabWord,
          id: row.id,
          word: (row.word || "").toLowerCase().trim(),
          definition: row.definition || "",
        }));
        for (const row of data ?? []) {
          const lc = (row.word || "").toLowerCase().trim();
          if (lc && !idByWord.has(lc)) idByWord.set(lc, row.id);
        }
        for (const saved of userWords) {
          const savedWord = saved.word.toLowerCase().trim();
          if (!slice.includes(savedWord)) continue;
          const exact = candidateRows.find(
            (row) =>
              row.word === savedWord &&
              vocabMatchKey(row.word, row.definition) === vocabMatchKey(saved.word, saved.definition)
          );
          const fallback = candidateRows.filter((row) => row.word === savedWord).length === 1
            ? candidateRows.find((row) => row.word === savedWord)
            : null;
          const match = exact ?? fallback;
          if (match) {
            idByWord.set(vocabMatchKey(saved.word, saved.definition), match.id);
            wordByUserWordId.set(saved.id, match.row);
          }
        }
      }
      return { idByWord, wordByUserWordId };
    },
  });
  const adminIdByWord = adminVocabMatches?.idByWord;
  const adminWordByUserWordId = adminVocabMatches?.wordByUserWordId;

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
            source_context: word.id,
            vocab_word_id: word.id,
            difficulty: word.difficulty ?? undefined,
            skipLimit: true,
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
        source_context: word.id,
        vocab_word_id: word.id,
        difficulty: word.difficulty ?? undefined,
        skipLimit: true,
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

  const startReview = useCallback((words: (UserVocabWord | VocabWord)[]) => {
    // Unlimited: full shuffled deck, no .slice cap. User can stop anytime.
    const resolvedWords = words.map((word) =>
      "user_id" in word ? adminWordByUserWordId?.get(word.id) ?? word : word
    );
    const shuffled = [...resolvedWords].sort(() => Math.random() - 0.5);
    setReviewWords(shuffled);
    setReviewMode(true);
  }, [adminWordByUserWordId]);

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
  }, [practiceSetId, practiceSetWords, setProgress, reviewMode, startReview]);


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

  const imageIdFor = (w: UserVocabWord) =>
    w.vocab_word_id ??
    adminWordByUserWordId?.get(w.id)?.id ??
    adminIdByWord?.get(vocabMatchKey(w.word, w.definition)) ??
    adminIdByWord?.get(w.word.toLowerCase().trim()) ??
    null;

  if (!reviewMode && openFolderId) {
    const folder = folders.find((f) => f.id === openFolderId);
    const folderWords = wordsByFolderId.get(openFolderId) ?? [];
    const canSplit = folderWords.length > SPLIT_THRESHOLD;
    const partCount = Math.ceil(folderWords.length / SPLIT_CHUNK_SIZE);
    return (
      <SidebarLayout>
        <div className="max-w-5xl mx-auto p-4 md:p-8 pb-24 md:pb-12">
          <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
            <Button
              variant="ghost"
              onClick={() => setOpenFolderId(null)}
              className="h-9 px-3 rounded-full text-muted-foreground hover:text-foreground hover:bg-accent/60"
            >
              ← Lug'at
            </Button>
            <div className="flex items-center gap-2 flex-wrap">
              {canSplit && folder && (
                <Button
                  variant="outline"
                  className="h-11 px-4 rounded-full"
                  disabled={splitFolder.isPending}
                  onClick={() => {
                    if (!confirm(`"${folder.name}" jildi ${partCount} ta jildga (har biri ${SPLIT_CHUNK_SIZE} so'z) bo'linadi. Asl jild saqlanib qoladi. Davom etasizmi?`)) return;
                    splitFolder.mutate(
                      { folder, wordIds: folderWords.map((w) => w.id) },
                      { onSuccess: () => setOpenFolderId(null) }
                    );
                  }}
                >
                  {splitFolder.isPending ? (
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                  ) : (
                    <FolderPlus className="h-4 w-4 mr-1.5" />
                  )}
                  {partCount} ta jildga bo'lish
                </Button>
              )}
              <Button
                onClick={() => startReview(folderWords)}
                disabled={folderWords.length === 0}
                className="h-11 px-5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-sm"
              >
                <Play className="h-4 w-4 mr-2" /> Mashqni boshlash
              </Button>
            </div>
          </div>
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-foreground">
              {folder?.name ?? "Jild"}
            </h1>
            <p className="text-sm text-muted-foreground mt-1.5">{folderWords.length} ta so'z</p>
          </div>
          {folderWords.length === 0 ? (
            <div className="rounded-2xl bg-card border border-border p-12 text-center text-sm text-muted-foreground">
              Bu jildda hali so'z yo'q
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {folderWords.map((w) => {
                const curated = adminWordByUserWordId?.get(w.id);
                const display = curated
                  ? { ...w, uzbek_translation: curated.uzbek_translation || w.uzbek_translation }
                  : w;
                return (
                  <WordCard
                    key={w.id}
                    word={display}
                    isUserWord
                    showImage
                    imageVocabId={imageIdFor(w)}
                    onToggleLearned={() =>
                      toggleLearned.mutate({ wordId: w.id, isLearned: !w.is_learned })
                    }
                    folders={folders}
                    folderIdsForWord={folderIdsByWordId.get(w.id) ?? new Set()}
                    onToggleFolder={(folderId) => handleToggleFolder(w, folderId)}
                    onCreateFolder={() => setCreateFolderOpen(true)}
                  />
                );
              })}
            </div>
          )}
        </div>
      </SidebarLayout>
    );
  }

  if (reviewMode) {
    return (
      <SidebarLayout>
        <div className="max-w-2xl md:max-w-2xl lg:max-w-3xl mx-auto p-4 md:p-7">
          <FlashcardReview
            words={reviewWords}
            onClose={() => setReviewMode(false)}
            folders={folders}
            savedWordIdsByText={userWordIdByWord}
            adminVocabIdByText={adminIdByWord}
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
          <div className="pointer-events-none absolute inset-0 -z-10" />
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
                className="h-11 px-5 rounded-full bg-primary hover:bg-primary/90 text-white font-semibold shadow-sm"
              >
                <Play className="h-4 w-4 mr-2 fill-white" /> Mashqni boshlash
              </Button>
            </div>

            {setMeta && (
              <div className="mb-6">
                <div className="inline-flex items-center gap-1.5 mb-2">
                  <span className="px-2.5 py-1 rounded-full bg-primary/10 text-[10px] font-semibold uppercase tracking-wider text-primary">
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

  // MY WORDS LIST — when "Mening so'zlarim" Ro'yxat is opened
  if (myWordsOpen) {
    const primary = notLearnedWords.length > 0 ? notLearnedWords : userWords;
    return (
      <SidebarLayout>
        <div className="max-w-5xl mx-auto p-4 md:p-8 pb-24 md:pb-12">
          <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
            <Button
              variant="ghost"
              onClick={() => setMyWordsOpen(false)}
              className="h-9 px-3 rounded-full text-muted-foreground hover:text-foreground hover:bg-accent/60"
            >
              ← Lug'at
            </Button>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => setAddModalOpen(true)}
                variant="outline"
                className="h-11 px-4 rounded-full"
              >
                <Plus className="h-4 w-4 mr-1.5" /> So'z qo'shish
              </Button>
              <Button
                onClick={() => startReview(primary)}
                disabled={userWords.length === 0}
                className="h-11 px-5 rounded-full bg-primary hover:bg-primary/90 text-white font-semibold shadow-sm"
              >
                <Play className="h-4 w-4 mr-2 fill-white" /> Mashqni boshlash
              </Button>
            </div>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-foreground">
              Mening so'zlarim
            </h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              {userWords.length} ta so'z · {notLearnedWords.length} ta takror kerak
            </p>
          </div>

          {userWords.length === 0 ? (
            <div className="rounded-2xl bg-card border border-border shadow-xs p-12 text-center">
              <p className="text-sm text-muted-foreground mb-4">Hali so'z qo'shmagansiz</p>
              <Button
                onClick={() => setAddModalOpen(true)}
                className="rounded-xl bg-primary hover:bg-primary/90 text-white"
              >
                <Plus className="h-4 w-4 mr-1.5" /> So'z qo'shish
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredUserWords.map((w) => (
                <WordCard
                  key={w.id}
                  word={w}
                  isUserWord
                  showImage
                  imageVocabId={imageIdFor(w)}
                  onDelete={() => deleteWord.mutate(w.id)}
                  onToggleLearned={() =>
                    toggleLearned.mutate({ wordId: w.id, isLearned: !w.is_learned })
                  }
                  folders={folders}
                  folderIdsForWord={folderIdsByWordId.get(w.id) ?? new Set()}
                  onToggleFolder={(folderId) => handleToggleFolder(w, folderId)}
                  onCreateFolder={() => setCreateFolderOpen(true)}
                />
              ))}
            </div>
          )}
        </div>
      </SidebarLayout>
    );
  }

  // MAIN DASHBOARD
  // Smart "continue learning" priority: not-learned > all
  const primaryReviewWords = notLearnedWords.length > 0 ? notLearnedWords : userWords;
  const hasAnyWords = userWords.length > 0;
  const visibleMyWords = showAllMyWords ? filteredUserWords : filteredUserWords.slice(0, 6);

  // Total reviewed words across this user's set progress (no quota).
  const totalSetReviewed = setProgress.length;

  // Find SAT and IELTS sets explicitly so the hero cards have correct labels.
  const satSet = vocabSets.find((s) => s.exam_type === "SAT");
  const ieltsSet = vocabSets.find((s) => s.exam_type === "IELTS");
  const otherSets = vocabSets.filter(
    (s) => s.exam_type !== "SAT" && s.exam_type !== "IELTS"
  );

  return (
    <SidebarLayout>
      <div className="relative min-h-screen">

        <div className="max-w-6xl mx-auto p-4 md:p-8 pb-24 md:pb-12">
          {/* ===== Hero picker cards ===== */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="pt-2"
          >
            <div className="grid gap-4 md:grid-cols-3">
              {satSet && (
                <PracticePickerCard
                  variant="sat"
                  title="SAT Must-Know"
                  subtitle={`${satSet.word_count} ta tanlangan so'z`}
                  caption="Imtihonda eng ko'p uchraydigan akademik leksika"
                  icon={GraduationCap}
                  onPractice={() => setPracticeSetId(satSet.id)}
                  onBrowse={() => setSelectedSetId(satSet.id)}
                  loading={practiceSetId === satSet.id && practiceSetLoading}
                />
              )}
              {ieltsSet && (
                <PracticePickerCard
                  variant="ielts"
                  title="IELTS Must-Know"
                  subtitle={`${ieltsSet.word_count} ta tanlangan so'z`}
                  caption="Reading, Listening va Writing uchun zarur so'zlar"
                  icon={Languages}
                  onPractice={() => setPracticeSetId(ieltsSet.id)}
                  onBrowse={() => setSelectedSetId(ieltsSet.id)}
                  loading={practiceSetId === ieltsSet.id && practiceSetLoading}
                />
              )}
              <PracticePickerCard
                variant="mine"
                title="Mening so'zlarim"
                subtitle={
                  hasAnyWords
                    ? `${totalCount} ta saqlangan · ${notLearnedWords.length} ta takror kerak`
                    : "Hali so'z qo'shmagansiz"
                }
                caption="Siz qo'shgan va to'plamlardan tanlagan so'zlar"
                icon={BookMarked}
                onPractice={
                  hasAnyWords
                    ? () => startReview(primaryReviewWords)
                    : () => setAddModalOpen(true)
                }
                onBrowse={() => setMyWordsOpen(true)}
                onAdd={() => setAddModalOpen(true)}
                loading={false}
                primaryLabel={hasAnyWords ? "Mashqni boshlash" : "So'z qo'shish"}
              />
            </div>

            {/* Quick actions — add word + create folder, same card language */}
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <QuickActionCard
                variant="add"
                title="So'z qo'shish"
                caption="O'zingiz uchragan yangi so'zni lug'atga qo'shing"
                icon={Plus}
                primaryLabel="Qo'shish"
                onPrimary={() => setAddModalOpen(true)}
              />
              <QuickActionCard
                variant="folder"
                title="Yangi jild"
                caption="So'zlaringizni mavzular bo'yicha tartiblang"
                icon={FolderPlus}
                primaryLabel="Yaratish"
                onPrimary={() => setCreateFolderOpen(true)}
              />
            </div>

          </motion.section>



          {/* Other sets (rare, e.g. category-specific) — kept low-attention */}
          {otherSets.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="mt-10"
            >
              <SectionHeader
                eyebrow="Boshqa to'plamlar"
                title="Mavzular bo'yicha"
              />
              <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {otherSets.map((s, i) => {
                  const tone = TONES[i % TONES.length];
                  return (
                    <motion.button
                      key={s.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05, duration: 0.4 }}
                      onClick={() => setPracticeSetId(s.id)}
                      className="group relative rounded-2xl bg-card border border-border shadow-xs hover:shadow-md hover:-translate-y-[1px] transition-all duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] p-4 text-left transition-all hover:-translate-y-0.5"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className={`h-10 w-10 rounded-xl ${tone.bg} ring-1 ring-inset ${tone.ring} flex items-center justify-center`}>
                          <BookMarked className={`h-4 w-4 ${tone.icon}`} strokeWidth={2.2} />
                        </div>
                        <span className={`px-2 py-0.5 rounded-full ${tone.bg} text-[10px] font-bold uppercase tracking-wider ${tone.icon}`}>
                          {s.exam_type}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-foreground mb-1">{s.name}</h3>
                      <div className="flex items-center justify-between pt-2 border-t border-border/40 mt-2">
                        <span className="text-[11px] text-muted-foreground">
                          <span className="font-bold text-foreground tabular-nums">{s.word_count}</span> ta so'z
                        </span>
                        <Play className={`h-3.5 w-3.5 ${tone.icon}`} />
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </motion.section>
          )}




          {/* ===== Per-folder mashq (compact) ===== */}
          {folders.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
              className="mt-10"
            >


              <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {folders.map((f, i) => {
                  const tone = TONES[i % TONES.length];
                  const folderWords = wordsByFolderId.get(f.id) ?? [];
                  return (
                    <FlashcardCTA
                      key={f.id}
                      tone={tone.key}
                      icon={Folder}
                      title={f.name}
                      desc={folderWords.length === 0 ? "Bu jildda hali so'z yo'q" : "Ro'yxatni ochish"}
                      count={folderWords.length}
                      onClick={() => setOpenFolderId(f.id)}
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
        <DialogContent className="max-w-sm p-0 rounded-2xl overflow-hidden border-border bg-background shadow-lg">
          <DialogHeader className="px-6 pt-6 pb-2">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Pencil className="h-4 w-4 text-primary" />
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
              className="h-11 rounded-xl bg-secondary border-border focus-visible:ring-primary/30"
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
                className="h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold"
              >
                Saqlash
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete folder confirmation */}
      <AlertDialog open={!!deleteFolder} onOpenChange={(v) => !v && setDeleteFolder(null)}>
        <AlertDialogContent className="rounded-2xl border-border bg-background shadow-lg">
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
                    <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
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
      <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-primary mb-1.5">
        {eyebrow}
      </div>
      <h2 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.03em] text-foreground leading-tight">
        {title}
      </h2>
      {desc && <p className="text-sm text-muted-foreground mt-1.5 max-w-2xl">{desc}</p>}
    </div>
  );
}

/* ===================== Practice Picker Card (above-the-fold hero choices) ===================== */

function PracticePickerCard({
  variant,
  title,
  subtitle,
  caption,
  icon: Icon,
  onPractice,
  onBrowse,
  onAdd,
  loading,
  disabled,
  primaryLabel,
}: {
  variant: "sat" | "ielts" | "mine";
  title: string;
  subtitle: string;
  caption: string;
  icon: typeof BookOpen;
  onPractice: () => void;
  onBrowse: () => void;
  onAdd?: () => void;
  loading?: boolean;
  disabled?: boolean;
  primaryLabel?: string;
}) {
  const palette = {
    sat: {
      surface: "bg-rose-50 border-rose-100 dark:bg-rose-950/40 dark:border-rose-900/60",
      chip: "bg-rose-100 dark:bg-rose-900/60 hover:bg-rose-200 dark:hover:bg-rose-900/80",
      chipIcon: "text-rose-600 dark:text-rose-300",
      btn: "bg-rose-500 hover:bg-rose-600 text-white shadow-[0_8px_20px_-8px_rgba(244,63,94,0.55)]",
      outlineBtn:
        "border-rose-200 text-rose-700 hover:bg-rose-100/70 bg-white dark:bg-rose-950/30 dark:border-rose-800 dark:text-rose-200 dark:hover:bg-rose-900/40",
      add: "bg-rose-500/90 hover:bg-rose-600 text-white",
    },
    ielts: {
      surface: "bg-amber-50 border-amber-100 dark:bg-amber-950/40 dark:border-amber-900/60",
      chip: "bg-amber-100 dark:bg-amber-900/60 hover:bg-amber-200 dark:hover:bg-amber-900/80",
      chipIcon: "text-amber-600 dark:text-amber-300",
      btn: "bg-amber-500 hover:bg-amber-600 text-white shadow-[0_8px_20px_-8px_rgba(245,158,11,0.55)]",
      outlineBtn:
        "border-amber-200 text-amber-700 hover:bg-amber-100/70 bg-white dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200 dark:hover:bg-amber-900/40",
      add: "bg-amber-500/90 hover:bg-amber-600 text-white",
    },
    mine: {
      surface: "bg-emerald-50 border-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-900/60",
      chip: "bg-emerald-100 dark:bg-emerald-900/60 hover:bg-emerald-200 dark:hover:bg-emerald-900/80",
      chipIcon: "text-emerald-700 dark:text-emerald-300",
      btn: "bg-emerald-600 hover:bg-emerald-700 text-white shadow-[0_8px_20px_-8px_rgba(16,185,129,0.55)]",
      outlineBtn:
        "border-emerald-200 text-emerald-800 hover:bg-emerald-100/70 bg-white dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-900/40",
      add: "bg-emerald-600/90 hover:bg-emerald-700 text-white",
    },
  }[variant];

  return (
    <motion.div
      whileHover={disabled ? undefined : { y: -4 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "group relative overflow-hidden rounded-3xl border p-6 sm:p-7 transition-shadow duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_18px_44px_-22px_rgba(15,23,42,0.25)]",
        palette.surface,
        disabled && "opacity-60",
      )}
    >
      {/* + button in top-right (only for mine variant when onAdd present) */}
      {onAdd && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onAdd(); }}
          className={cn(
            "absolute top-4 right-4 z-10 h-9 w-9 rounded-full inline-flex items-center justify-center shadow-md transition-all active:scale-95",
            palette.add,
          )}
          title="So'z qo'shish"
          aria-label="So'z qo'shish"
        >
          <Plus className="h-4 w-4" strokeWidth={2.4} />
        </button>
      )}

      <div className="flex flex-col h-full min-h-[260px]">
        <button
          type="button"
          onClick={onPractice}
          disabled={disabled || loading}
          className={cn(
            "h-12 w-12 rounded-2xl flex items-center justify-center mb-6 transition-colors active:scale-95",
            palette.chip,
          )}
          title={primaryLabel ?? "Mashqni boshlash"}
          aria-label={primaryLabel ?? "Mashqni boshlash"}
        >
          <CustomIcon
            iconKey={variant === "sat" ? "vocab.sat" : variant === "ielts" ? "vocab.ielts" : "vocab.mine"}
            fallback={Icon}
            className={cn("h-6 w-6", palette.chipIcon)}
            strokeWidth={2.2}
          />
        </button>

        <h3 className="text-[22px] font-semibold tracking-[-0.03em] leading-[1.15] text-foreground">
          {title}
        </h3>
        <p className="text-[13px] text-muted-foreground mt-2">{subtitle}</p>
        <p className="text-xs text-muted-foreground/80 mt-2 leading-relaxed">{caption}</p>

        <div className="mt-auto pt-6 flex items-center gap-2">
          <button
            onClick={onPractice}
            disabled={disabled || loading}
            className={cn(
              "flex-1 inline-flex items-center justify-center gap-2 h-12 rounded-2xl text-[14px] font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] disabled:opacity-60",
              palette.btn,
            )}
          >
            {loading ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Yuklanmoqda</>
            ) : (
              <><Play className="h-4 w-4 fill-current" /> {primaryLabel ?? "Mashqni boshlash"}</>
            )}
          </button>
          <button
            onClick={onBrowse}
            className={cn(
              "inline-flex items-center justify-center h-12 px-4 rounded-2xl text-[13px] font-semibold border transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98]",
              palette.outlineBtn,
            )}
          >
            Ro'yxat
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* ===================== Quick Action Card (add word / new folder) ===================== */

function QuickActionCard({
  variant,
  title,
  caption,
  icon: Icon,
  primaryLabel,
  onPrimary,
}: {
  variant: "add" | "folder";
  title: string;
  caption: string;
  icon: typeof BookOpen;
  primaryLabel: string;
  onPrimary: () => void;
}) {
  const palette =
    variant === "add"
      ? {
          surface: "bg-sky-50 border-sky-100 dark:bg-sky-950/40 dark:border-sky-900/60",
          chip: "bg-sky-100 dark:bg-sky-900/60",
          chipIcon: "text-sky-600 dark:text-sky-300",
          btn: "bg-sky-500 hover:bg-sky-600 text-white shadow-[0_8px_20px_-8px_rgba(14,165,233,0.55)]",
        }
      : {
          surface: "bg-violet-50 border-violet-100 dark:bg-violet-950/40 dark:border-violet-900/60",
          chip: "bg-violet-100 dark:bg-violet-900/60",
          chipIcon: "text-violet-600 dark:text-violet-300",
          btn: "bg-violet-500 hover:bg-violet-600 text-white shadow-[0_8px_20px_-8px_rgba(139,92,246,0.55)]",
        };

  return (
    <motion.button
      type="button"
      onClick={onPrimary}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "group relative overflow-hidden rounded-3xl border p-5 sm:p-6 text-left w-full transition-shadow duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_18px_44px_-22px_rgba(15,23,42,0.25)] active:scale-[0.99]",
        palette.surface,
      )}
    >
      <div className="flex items-center gap-4">
        <div className={cn("h-12 w-12 shrink-0 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105", palette.chip)}>
          <Icon className={cn("h-6 w-6", palette.chipIcon)} strokeWidth={2.2} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground leading-tight">
            {title}
          </h3>
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{caption}</p>
        </div>
        <span
          className={cn(
            "inline-flex items-center justify-center gap-1.5 h-11 px-5 rounded-2xl text-[13px] font-semibold shrink-0",
            palette.btn,
          )}
        >
          <Plus className="h-4 w-4" /> {primaryLabel}
        </span>
      </div>
    </motion.button>
  );
}




/* ===================== Helpers ===================== */
const TONES = [
  { key: "emerald" as const, bg: "bg-primary/10", ring: "ring-primary/20", icon: "text-primary", solid: "bg-primary" },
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
    <div className="rounded-2xl bg-card border border-border shadow-xs p-4 flex items-center gap-3">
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
  void tone;
  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      whileHover={disabled ? undefined : { y: -4 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "group relative rounded-2xl border border-border bg-card p-6 text-left overflow-hidden transition-[border-color,box-shadow,transform] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-primary hover:shadow-md",
        primary && "ring-1 ring-primary/20",
        disabled && "opacity-40 cursor-not-allowed hover:border-border hover:shadow-none"
      )}
    >
      <div className="flex items-center justify-between mb-5">
        <div className="h-11 w-11 rounded-xl bg-secondary border border-border flex items-center justify-center">
          <Icon className="h-5 w-5 text-foreground" strokeWidth={2} />
        </div>
        <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">
          {count}
        </span>
      </div>
      <h3 className="text-base font-semibold tracking-[-0.02em] text-foreground">{title}</h3>
      <p className="text-xs text-muted-foreground leading-snug mt-1">{desc}</p>
      <div className="mt-5 pt-4 border-t border-border/60 flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground tabular-nums">{count} so'z</span>
        <span className="text-xs font-semibold text-primary inline-flex items-center gap-1 transition-transform group-hover:translate-x-0.5">
          Boshlash <ArrowRight className="h-3 w-3" />
        </span>
      </div>
    </motion.button>
  );
}


// Suppress ScrollArea unused (we may add back later)
void ScrollArea;
