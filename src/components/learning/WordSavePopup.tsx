import { useState, useEffect, useCallback, useRef } from "react";
import { BookPlus, Loader2, Check, Lock } from "lucide-react";

import { useSaveVocabWord, lookupWord, translateToUzbek } from "@/hooks/useVocabulary";
import { useAuth } from "@/lib/auth";
import { useSubscription } from "@/hooks/useSubscription";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { triggerSeasonalBurst, bounceElement } from "@/lib/seasonalBurst";

interface WordSavePopupProps {
  /** The container element to listen for text selection */
  containerRef: React.RefObject<HTMLElement>;
  source?: string;
  sourceContext?: string;
  examType?: string;
}

export function WordSavePopup({ containerRef, source = "sat_test", sourceContext, examType }: WordSavePopupProps) {
  const [selectedWord, setSelectedWord] = useState("");
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const saveWord = useSaveVocabWord();
  const { getLimits } = useSubscription();
  const limits = user ? getLimits() : null;
  const saveLimit = limits?.vocab_word_save;
  const limitHit = !!saveLimit && saveLimit.used >= saveLimit.max;

  const handleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !containerRef.current) {
      return;
    }

    const text = selection.toString().trim();
    // Only single words (no spaces, 2-30 chars, letters only)
    if (!text || text.includes(" ") || text.length < 2 || text.length > 30 || !/^[a-zA-Z'-]+$/.test(text)) {
      return;
    }

    // Check selection is within our container
    const range = selection.getRangeAt(0);
    if (!containerRef.current.contains(range.commonAncestorContainer)) {
      return;
    }

    const rect = range.getBoundingClientRect();
    const containerRect = containerRef.current.getBoundingClientRect();

    setSelectedWord(text.toLowerCase());
    setPosition({
      x: rect.left + rect.width / 2 - containerRect.left,
      y: rect.top - containerRect.top - 8,
    });
    setVisible(true);
    setSaved(false);
  }, [containerRef]);

  const handleMouseDown = useCallback((e: MouseEvent) => {
    if (popupRef.current && popupRef.current.contains(e.target as Node)) return;
    setVisible(false);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener("mouseup", handleMouseUp);
    document.addEventListener("mousedown", handleMouseDown);

    return () => {
      container.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [containerRef, handleMouseUp, handleMouseDown]);

  const handleSave = async () => {
    if (!user) {
      toast.error("Avval tizimga kiring");
      return;
    }
    if (limitHit) {
      toast.error("Lug'atga so'z qo'shish limiti tugadi. Obunangizni yangilang.");
      return;
    }

    setSaving(true);
    try {
      // Lookup definition and translate in parallel (translate may throw if cap hit)
      const dictResult = await lookupWord(selectedWord);
      let uzbekTranslation = "";
      try {
        uzbekTranslation = await translateToUzbek(selectedWord);
      } catch (e) {
        toast.error((e as Error).message || "Tarjima muvaffaqiyatsiz");
        // Continue — save still proceeds without translation
      }

      await saveWord.mutateAsync({
        word: selectedWord,
        definition: dictResult?.definition || undefined,
        uzbek_translation: uzbekTranslation || undefined,
        example_sentence: dictResult?.example || undefined,
        part_of_speech: dictResult?.part_of_speech || undefined,
        pronunciation: dictResult?.pronunciation || undefined,
        audio_url: dictResult?.audio_url || undefined,
        source,
        source_context: sourceContext,
        exam_type: examType || "sat",
      });

      setSaved(true);

      const popupEl = popupRef.current;
      const vocabIcon = document.querySelector<HTMLElement>('[data-vocab-icon="true"]');
      if (popupEl) {
        triggerSeasonalBurst({ from: popupEl, to: vocabIcon, count: 1, ttl: 1100 });
      }
      if (vocabIcon) bounceElement(vocabIcon, 850);

      setTimeout(() => setVisible(false), 1200);
    } catch {
      // Error handled by the mutation hook
    } finally {
      setSaving(false);
    }
  };

  if (!visible || !selectedWord) return null;

  return (
    <div
      ref={popupRef}
      className={cn(
        "absolute z-50 -translate-x-1/2 -translate-y-full",
        "animate-in fade-in-0 zoom-in-95 duration-150"
      )}
      style={{ left: position.x, top: position.y }}
    >
      <div className={cn(
        "rounded-xl shadow-xl backdrop-blur-2xl border flex items-center p-1 transition-colors",
        saved
          ? "bg-emerald-500/95 border-emerald-400/40"
          : limitHit
            ? "bg-rose-500/95 border-rose-400/40"
            : "bg-foreground/95 border-foreground/20"
      )}>
        <button
          onClick={handleSave}
          disabled={saving || saved || limitHit}
          className={cn(
            "h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors",
            saved || limitHit
              ? "text-white"
              : "text-background hover:bg-background/15"
          )}
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : saved ? (
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
          ) : limitHit ? (
            <Lock className="h-3.5 w-3.5" strokeWidth={2.6} />
          ) : (
            <BookPlus className="h-3.5 w-3.5" />
          )}
          {saved
            ? "Saqlandi"
            : limitHit
              ? "Limit tugadi"
              : "Lug'atga qo'shish"}
        </button>
      </div>
      <div className={cn(
        "w-0 h-0 mx-auto border-l-[6px] border-r-[6px] border-t-[6px] border-l-transparent border-r-transparent transition-colors",
        saved
          ? "border-t-emerald-500/95"
          : limitHit
            ? "border-t-rose-500/95"
            : "border-t-foreground/95"
      )} />
    </div>
  );
}
