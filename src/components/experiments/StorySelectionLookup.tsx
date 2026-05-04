// StorySelectionLookup — selection-aware lookup popover for the StoryReader.
//
// When the user selects a single word inside the story body:
//   1. A small "Search" pill appears above the selection.
//   2. Clicking it fetches the dictionary definition + Uzbek translation
//      (cached via dictionary_cache) and expands into a card showing
//      definition, translation, example, IPA, with two actions:
//         • "Lug'atga qo'shish" → saves to user_vocab_words
//         • "Eshitish" → speaks the word (free Web Speech API)
//   3. After the popup closes, the word stays *underlined* for the rest of
//      the session via the onSessionMark callback (StoryReader paints it).
//
// Cost: one dictionary lookup + one translation per unique word per session
// (both cached at the Supabase + in-memory layers from useVocabulary.ts).

import { useCallback, useEffect, useRef, useState } from "react";
import { Search, Loader2, BookPlus, Check, Volume2, X } from "lucide-react";

import { useSaveVocabWord, lookupWord, translateToUzbek, type DictLookupResult } from "@/hooks/useVocabulary";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { triggerSeasonalBurst, bounceElement } from "@/lib/seasonalBurst";

interface Props {
  containerRef: React.RefObject<HTMLElement>;
  examType?: string;
  sourceContext?: string;
  /** Called after a successful lookup so the parent can keep the word underlined. */
  onSessionMark?: (word: string) => void;
  /** Words this user has already saved — skips Save button if present. */
  alreadySavedSet?: Set<string>;
}

function speak(text: string) {
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  } catch { /* ignore */ }
}

export function StorySelectionLookup({
  containerRef,
  examType = "ielts",
  sourceContext,
  onSessionMark,
  alreadySavedSet,
}: Props) {
  const popupRef = useRef<HTMLDivElement>(null);
  const [selectedWord, setSelectedWord] = useState("");
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dict, setDict] = useState<DictLookupResult | null>(null);
  const [uz, setUz] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const { user } = useAuth();
  const saveWord = useSaveVocabWord();

  const reset = useCallback(() => {
    setVisible(false);
    setExpanded(false);
    setLoading(false);
    setDict(null);
    setUz("");
    setSaved(false);
  }, []);

  const handleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !containerRef.current) return;

    const text = selection.toString().trim();
    if (!text || text.includes(" ") || text.length < 2 || text.length > 30 || !/^[a-zA-Z'-]+$/.test(text)) {
      return;
    }

    const range = selection.getRangeAt(0);
    if (!containerRef.current.contains(range.commonAncestorContainer)) return;

    const rect = range.getBoundingClientRect();
    const containerRect = containerRef.current.getBoundingClientRect();

    setSelectedWord(text.toLowerCase());
    setPosition({
      x: rect.left + rect.width / 2 - containerRect.left,
      y: rect.top - containerRect.top - 8,
    });
    setVisible(true);
    setExpanded(false);
    setSaved(false);
    setDict(null);
    setUz("");
  }, [containerRef]);

  const handleMouseDown = useCallback((e: MouseEvent) => {
    if (popupRef.current && popupRef.current.contains(e.target as Node)) return;
    reset();
  }, [reset]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.addEventListener("mouseup", handleMouseUp);
    container.addEventListener("touchend", handleMouseUp);
    document.addEventListener("mousedown", handleMouseDown);
    return () => {
      container.removeEventListener("mouseup", handleMouseUp);
      container.removeEventListener("touchend", handleMouseUp);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [containerRef, handleMouseUp, handleMouseDown]);

  const isAlreadySaved = alreadySavedSet?.has(selectedWord) ?? false;

  const handleLookup = async () => {
    if (!selectedWord) return;
    setLoading(true);
    setExpanded(true);
    try {
      const [d, t] = await Promise.all([
        lookupWord(selectedWord),
        translateToUzbek(selectedWord),
      ]);
      setDict(d);
      setUz(t);
      // Persist the underline for the rest of the session as soon as the
      // user has actively looked the word up.
      onSessionMark?.(selectedWord);
    } catch {
      toast.error("Tarjima topilmadi");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) {
      toast.error("Avval tizimga kiring");
      return;
    }
    setSaving(true);
    try {
      await saveWord.mutateAsync({
        word: selectedWord,
        definition: dict?.definition || undefined,
        uzbek_translation: uz || undefined,
        example_sentence: dict?.example || undefined,
        part_of_speech: dict?.part_of_speech || undefined,
        pronunciation: dict?.pronunciation || undefined,
        audio_url: dict?.audio_url || undefined,
        source: "story",
        source_context: sourceContext,
        exam_type: examType,
      });
      setSaved(true);
      onSessionMark?.(selectedWord);

      // Seasonal burst toward the sidebar Vocabulary icon
      const popupEl = popupRef.current;
      const vocabIcon = document.querySelector<HTMLElement>('[data-vocab-icon="true"]');
      if (popupEl) {
        triggerSeasonalBurst({ from: popupEl, to: vocabIcon, count: 1, ttl: 1100 });
      }
      if (vocabIcon) bounceElement(vocabIcon, 850);

      setTimeout(reset, 1300);
    } catch {
      // toast handled in mutation
    } finally {
      setSaving(false);
    }
  };

  if (!visible || !selectedWord) return null;

  return (
    <div
      ref={popupRef}
      className="absolute z-50 -translate-x-1/2 -translate-y-full animate-in fade-in-0 zoom-in-95 duration-150"
      style={{ left: position.x, top: position.y }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {!expanded ? (
        // Compact: show search pill
        <div className="rounded-full shadow-xl backdrop-blur-2xl border bg-foreground/95 border-foreground/20 flex items-center p-1">
          <button
            onClick={handleLookup}
            className="h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 text-background hover:bg-background/15 transition-colors"
          >
            <Search className="h-3.5 w-3.5" />
            "{selectedWord}" — qidirish
          </button>
        </div>
      ) : (
        // Expanded: full lookup card
        <div className="w-72 rounded-2xl shadow-2xl border border-border/60 bg-card/95 backdrop-blur-xl p-4 space-y-3 text-left">
          <div className="flex items-baseline gap-2 flex-wrap">
            <h4 className="text-base font-semibold tracking-tight capitalize">{selectedWord}</h4>
            {dict?.pronunciation && (
              <span className="text-xs text-muted-foreground font-mono">{dict.pronunciation}</span>
            )}
            <button
              onClick={() => speak(selectedWord)}
              className="ml-auto h-6 w-6 rounded-full inline-flex items-center justify-center hover:bg-muted transition-colors"
              aria-label="Eshitish"
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={reset}
              className="h-6 w-6 rounded-full inline-flex items-center justify-center hover:bg-muted transition-colors"
              aria-label="Yopish"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="py-6 flex items-center justify-center text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              <span className="text-xs">Qidirilmoqda...</span>
            </div>
          ) : (
            <>
              {uz && <p className="text-sm text-primary font-medium">{uz}</p>}
              {dict?.definition ? (
                <p className="text-sm text-foreground/80 leading-snug">{dict.definition}</p>
              ) : !uz ? (
                <p className="text-xs text-muted-foreground">Ma'lumot topilmadi</p>
              ) : null}
              {dict?.example && (
                <div className="rounded-xl bg-muted/50 px-3 py-2">
                  <p className="text-xs italic text-muted-foreground leading-relaxed">"{dict.example}"</p>
                </div>
              )}

              {!isAlreadySaved && (
                <button
                  onClick={handleSave}
                  disabled={saving || saved}
                  className={cn(
                    "w-full h-8 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors",
                    saved
                      ? "bg-emerald-500 text-white"
                      : "bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                  )}
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : saved ? (
                    <><Check className="h-3.5 w-3.5" strokeWidth={3} /> Saqlandi</>
                  ) : (
                    <><BookPlus className="h-3.5 w-3.5" /> Lug'atga qo'shish</>
                  )}
                </button>
              )}
              {isAlreadySaved && (
                <div className="w-full h-8 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 bg-muted text-muted-foreground">
                  <Check className="h-3.5 w-3.5" /> Lug'atda mavjud
                </div>
              )}
            </>
          )}
        </div>
      )}
      {/* Arrow */}
      <div className="w-0 h-0 mx-auto border-l-[6px] border-r-[6px] border-t-[6px] border-l-transparent border-r-transparent border-t-card/95" />
    </div>
  );
}
