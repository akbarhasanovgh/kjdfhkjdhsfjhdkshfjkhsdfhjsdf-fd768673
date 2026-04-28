import { useState, useEffect, useCallback, useRef } from "react";
import { BookPlus, Loader2, Check, Sparkles, Highlighter } from "lucide-react";
import { useSaveVocabWord, lookupWord, translateToUzbek } from "@/hooks/useVocabulary";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { triggerSeasonalBurst, bounceElement } from "@/lib/seasonalBurst";

interface Props {
  /** The container element to listen for selections inside */
  containerRef: React.RefObject<HTMLElement>;
  /** Called when user clicks "Ask Bot" with the selected text */
  onAskBot: (text: string) => void;
  /** Called when user clicks "Highlight" with the selected range */
  onHighlight: (text: string, range: Range) => void;
  /** Source label for vocab word */
  sourceContext?: string;
}

const SINGLE_WORD_RE = /^[a-zA-Z'-]+$/;

/**
 * Selection-aware popup for the book reader.
 *  - 1 word  → "Lug'atga qo'shish"
 *  - >1 word → "Botdan so'rash" + "Belgilash"
 */
export function BookSelectionPopup({ containerRef, onAskBot, onHighlight, sourceContext }: Props) {
  const [text, setText] = useState("");
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const lastRangeRef = useRef<Range | null>(null);
  const { user } = useAuth();
  const saveWord = useSaveVocabWord();

  const isSingleWord = SINGLE_WORD_RE.test(text);

  const handleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !containerRef.current) return;

    const raw = selection.toString().trim();
    if (!raw || raw.length < 2 || raw.length > 1500) return;

    const range = selection.getRangeAt(0);
    if (!containerRef.current.contains(range.commonAncestorContainer)) return;

    const rect = range.getBoundingClientRect();
    const containerRect = containerRef.current.getBoundingClientRect();

    lastRangeRef.current = range.cloneRange();
    setText(raw);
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
    container.addEventListener("touchend", handleMouseUp);
    document.addEventListener("mousedown", handleMouseDown);
    return () => {
      container.removeEventListener("mouseup", handleMouseUp);
      container.removeEventListener("touchend", handleMouseUp);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [containerRef, handleMouseUp, handleMouseDown]);

  const handleSaveWord = async () => {
    if (!user) {
      toast.error("Avval tizimga kiring");
      return;
    }
    const w = text.toLowerCase();
    setSaving(true);
    try {
      const [dict, uz] = await Promise.all([lookupWord(w), translateToUzbek(w)]);
      await saveWord.mutateAsync({
        word: w,
        definition: dict?.definition || undefined,
        uzbek_translation: uz || undefined,
        example_sentence: dict?.example || undefined,
        part_of_speech: dict?.part_of_speech || undefined,
        pronunciation: dict?.pronunciation || undefined,
        audio_url: dict?.audio_url || undefined,
        source: "book",
        source_context: sourceContext,
        exam_type: "general",
      });
      setSaved(true);
      const popupEl = popupRef.current;
      const vocabIcon = document.querySelector<HTMLElement>('[data-vocab-icon="true"]');
      if (popupEl) triggerSeasonalBurst({ from: popupEl, to: vocabIcon, count: 1, ttl: 1100 });
      if (vocabIcon) bounceElement(vocabIcon, 850);
      setTimeout(() => setVisible(false), 1100);
    } catch {
      /* mutation hook toasts errors */
    } finally {
      setSaving(false);
    }
  };

  const handleAsk = () => {
    onAskBot(text);
    setVisible(false);
  };

  const handleHl = () => {
    if (lastRangeRef.current) onHighlight(text, lastRangeRef.current);
    setVisible(false);
    window.getSelection()?.removeAllRanges();
  };

  if (!visible || !text) return null;

  return (
    <div
      ref={popupRef}
      className={cn("absolute z-50 -translate-x-1/2 -translate-y-full", "animate-in fade-in-0 zoom-in-95 duration-150")}
      style={{ left: position.x, top: position.y }}
    >
      <div
        className={cn(
          "rounded-2xl shadow-xl backdrop-blur-2xl border flex items-center gap-0.5 p-1 transition-colors",
          saved ? "bg-emerald-500/95 border-emerald-400/40" : "bg-foreground/95 border-foreground/20",
        )}
      >
        {isSingleWord ? (
          <button
            onClick={handleSaveWord}
            disabled={saving || saved}
            className={cn(
              "h-8 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors",
              saved ? "text-white" : "text-background hover:bg-background/15",
            )}
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : saved ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <BookPlus className="h-3.5 w-3.5" />}
            {saved ? "Saqlandi" : "Lug'atga qo'shish"}
          </button>
        ) : (
          <>
            <button
              onClick={handleAsk}
              className="h-8 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 text-background hover:bg-background/15 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Botdan so'rash
            </button>
            <button
              onClick={handleHl}
              className="h-8 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 text-background hover:bg-background/15 transition-colors"
            >
              <Highlighter className="h-3.5 w-3.5" />
              Belgilash
            </button>
          </>
        )}
      </div>
      <div
        className={cn(
          "w-0 h-0 mx-auto border-l-[6px] border-r-[6px] border-t-[6px] border-l-transparent border-r-transparent transition-colors",
          saved ? "border-t-emerald-500/95" : "border-t-foreground/95",
        )}
      />
    </div>
  );
}
