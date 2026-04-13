import { useState, useEffect, useCallback, useRef } from "react";
import { BookPlus, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSaveVocabWord, lookupWord, translateToUzbek } from "@/hooks/useVocabulary";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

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

    setSaving(true);
    try {
      // Lookup definition and translate in parallel
      const [dictResult, uzbekTranslation] = await Promise.all([
        lookupWord(selectedWord),
        translateToUzbek(selectedWord),
      ]);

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
      <div className="bg-foreground text-background rounded-lg shadow-lg flex items-center gap-1 p-1">
        <Button
          size="sm"
          variant="ghost"
          className={cn(
            "h-7 px-2.5 text-xs font-bold gap-1.5",
            "text-background hover:text-background hover:bg-background/20",
            saved && "text-green-400 hover:text-green-400"
          )}
          onClick={handleSave}
          disabled={saving || saved}
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : saved ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <BookPlus className="h-3.5 w-3.5" />
          )}
          {saved ? "Saqlandi" : "Lug'atga"}
        </Button>
      </div>
      {/* Arrow */}
      <div className="w-0 h-0 mx-auto border-l-[6px] border-r-[6px] border-t-[6px] border-l-transparent border-r-transparent border-t-foreground" />
    </div>
  );
}
