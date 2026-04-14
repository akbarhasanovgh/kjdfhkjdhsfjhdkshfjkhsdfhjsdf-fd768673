import { useState, useEffect, useCallback, useRef, type ReactNode } from "react";
import { BookPlus, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSaveVocabWord, lookupWord, translateToUzbek } from "@/hooks/useVocabulary";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface HighlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface HighlightItem {
  id: string;
  rects: HighlightRect[];
}

interface SelectableTextSurfaceProps {
  children: ReactNode;
  highlightEnabled?: boolean;
  className?: string;
  source?: string;
  sourceContext?: string;
  examType?: string;
  resetKey?: string | number;
}

export function SelectableTextSurface({
  children,
  highlightEnabled = false,
  className,
  source = "sat_test",
  sourceContext,
  examType,
  resetKey,
}: SelectableTextSurfaceProps) {
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [selectedWord, setSelectedWord] = useState("");
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const saveWord = useSaveVocabWord();

  useEffect(() => {
    setHighlights([]);
    setSelectedWord("");
    setVisible(false);
    setSaved(false);
  }, [resetKey]);

  const buildHighlightRects = useCallback((range: Range, container: HTMLDivElement) => {
    const containerRect = container.getBoundingClientRect();

    return Array.from(range.getClientRects())
      .filter((rect) => rect.width > 0 && rect.height > 0)
      .map((rect) => ({
        left: rect.left - containerRect.left,
        top: rect.top - containerRect.top,
        width: rect.width,
        height: rect.height,
      }));
  }, []);

  const handleMouseUp = useCallback(() => {
    const container = containerRef.current;
    const selection = window.getSelection();

    if (!container || !selection || selection.isCollapsed || selection.rangeCount === 0) {
      return;
    }

    const range = selection.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) {
      return;
    }

    const selectedText = selection.toString().replace(/\s+/g, " ").trim();
    if (!selectedText) {
      return;
    }

    const selectionRect = range.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    if (/^[a-zA-Z'-]{2,30}$/.test(selectedText)) {
      setSelectedWord(selectedText.toLowerCase());
      setPosition({
        x: selectionRect.left + selectionRect.width / 2 - containerRect.left,
        y: selectionRect.top - containerRect.top - 8,
      });
      setVisible(true);
      setSaved(false);
    } else {
      setVisible(false);
      setSelectedWord("");
    }

    if (highlightEnabled) {
      const rects = buildHighlightRects(range, container);
      if (rects.length > 0) {
        setHighlights((prev) => [
          ...prev,
          {
            id: `hl-${Date.now()}-${prev.length}`,
            rects,
          },
        ]);
      }
      selection.removeAllRanges();
    }
  }, [buildHighlightRects, highlightEnabled]);

  const handleMouseDown = useCallback((event: MouseEvent) => {
    if (popupRef.current?.contains(event.target as Node)) return;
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
  }, [handleMouseDown, handleMouseUp]);

  const handleSave = async () => {
    if (!selectedWord) return;

    if (!user) {
      toast.error("Avval tizimga kiring");
      return;
    }

    setSaving(true);
    try {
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
      window.setTimeout(() => setVisible(false), 1200);
    } catch {
    } finally {
      setSaving(false);
    }
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {children}

      {highlights.length > 0 && (
        <div className="absolute inset-0 z-10 pointer-events-none">
          {highlights.map((highlight) =>
            highlight.rects.map((rect, index) => (
              <button
                key={`${highlight.id}-${index}`}
                type="button"
                className="absolute rounded-sm bg-accent/30 border border-accent/30 hover:bg-accent/40 pointer-events-auto"
                style={{
                  left: rect.left,
                  top: rect.top,
                  width: rect.width,
                  height: rect.height,
                }}
                onClick={() => setHighlights((prev) => prev.filter((item) => item.id !== highlight.id))}
                title={highlightEnabled ? "Highlightni olib tashlash" : undefined}
              />
            ))
          )}
        </div>
      )}

      {visible && selectedWord && (
        <div
          ref={popupRef}
          className="absolute z-20 -translate-x-1/2 -translate-y-full animate-in fade-in-0 zoom-in-95 duration-150"
          style={{ left: position.x, top: position.y }}
        >
          <div className="bg-foreground text-background rounded-lg shadow-lg flex items-center gap-1 p-1 border border-border/20">
            <Button
              size="sm"
              variant="ghost"
              className={cn(
                "h-7 px-2.5 text-xs font-bold gap-1.5",
                "text-background hover:text-background hover:bg-background/20",
                saved && "text-success hover:text-success"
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
          <div className="w-0 h-0 mx-auto border-l-[6px] border-r-[6px] border-t-[6px] border-l-transparent border-r-transparent border-t-foreground" />
        </div>
      )}
    </div>
  );
}
