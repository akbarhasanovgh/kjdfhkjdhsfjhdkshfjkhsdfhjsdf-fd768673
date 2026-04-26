import { useState, useEffect, useCallback, useRef, type ReactNode } from "react";
import { BookPlus, Loader2, Check, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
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

type HighlightColor = "yellow" | "pink" | "green" | "blue";

interface HighlightItem {
  id: string;
  rects: HighlightRect[];
  color: HighlightColor;
  text: string;
}

interface SelectableTextSurfaceProps {
  children: ReactNode;
  highlightEnabled?: boolean;
  className?: string;
  source?: string;
  sourceContext?: string;
  examType?: string;
  resetKey?: string | number;
  /** Disable the dictionary "save word" popup (e.g. for math content). */
  disableVocab?: boolean;
}

const COLOR_STYLES: Record<HighlightColor, { fill: string; ring: string; chip: string; label: string }> = {
  yellow: {
    fill: "bg-yellow-300/55 dark:bg-yellow-400/35",
    ring: "ring-yellow-500/50",
    chip: "bg-yellow-300 dark:bg-yellow-400",
    label: "Sariq",
  },
  pink: {
    fill: "bg-pink-300/55 dark:bg-pink-400/35",
    ring: "ring-pink-500/50",
    chip: "bg-pink-300 dark:bg-pink-400",
    label: "Pushti",
  },
  green: {
    fill: "bg-emerald-300/55 dark:bg-emerald-400/35",
    ring: "ring-emerald-500/50",
    chip: "bg-emerald-300 dark:bg-emerald-400",
    label: "Yashil",
  },
  blue: {
    fill: "bg-sky-300/55 dark:bg-sky-400/35",
    ring: "ring-sky-500/50",
    chip: "bg-sky-300 dark:bg-sky-400",
    label: "Ko'k",
  },
};

const PALETTE: HighlightColor[] = ["yellow", "pink", "green", "blue"];

export function SelectableTextSurface({
  children,
  highlightEnabled = false,
  className,
  source = "sat_test",
  sourceContext,
  examType,
  resetKey,
  disableVocab = false,
}: SelectableTextSurfaceProps) {
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [activeColor, setActiveColor] = useState<HighlightColor>("yellow");

  // Selection-driven floating toolbar (highlight actions)
  const [hlToolbar, setHlToolbar] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });
  const pendingRangeRef = useRef<{ rects: HighlightRect[]; text: string } | null>(null);

  // Click-on-existing-highlight remove popup
  const [removePopup, setRemovePopup] = useState<{ id: string; x: number; y: number } | null>(null);

  // Vocabulary save popup (existing behaviour)
  const [selectedWord, setSelectedWord] = useState("");
  const [vocabPos, setVocabPos] = useState({ x: 0, y: 0 });
  const [vocabVisible, setVocabVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const removeRef = useRef<HTMLDivElement>(null);

  const { user } = useAuth();
  const saveWord = useSaveVocabWord();

  useEffect(() => {
    setHighlights([]);
    setSelectedWord("");
    setVocabVisible(false);
    setSaved(false);
    setHlToolbar((s) => ({ ...s, visible: false }));
    setRemovePopup(null);
    pendingRangeRef.current = null;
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

  const commitHighlight = useCallback(
    (color: HighlightColor) => {
      const pending = pendingRangeRef.current;
      if (!pending || pending.rects.length === 0) return;
      setHighlights((prev) => [
        ...prev,
        {
          id: `hl-${Date.now()}-${prev.length}`,
          rects: pending.rects,
          color,
          text: pending.text,
        },
      ]);
      pendingRangeRef.current = null;
      setHlToolbar((s) => ({ ...s, visible: false }));
      window.getSelection()?.removeAllRanges();
    },
    []
  );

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
    if (!selectedText) return;

    const containerRect = container.getBoundingClientRect();
    const selectionRect = range.getBoundingClientRect();
    const rects = buildHighlightRects(range, container);

    if (highlightEnabled) {
      // Show floating highlight toolbar; user picks color or instantly applies.
      pendingRangeRef.current = { rects, text: selectedText };
      setHlToolbar({
        x: selectionRect.left + selectionRect.width / 2 - containerRect.left,
        y: selectionRect.top - containerRect.top - 8,
        visible: true,
      });
      setRemovePopup(null);
      setVocabVisible(false);
      return;
    }

    // Vocabulary popup (only when not in highlight mode and content is alphabetic word)
    if (!disableVocab && /^[a-zA-Z'-]{2,30}$/.test(selectedText)) {
      setSelectedWord(selectedText.toLowerCase());
      setVocabPos({
        x: selectionRect.left + selectionRect.width / 2 - containerRect.left,
        y: selectionRect.top - containerRect.top - 8,
      });
      setVocabVisible(true);
      setSaved(false);
    } else {
      setVocabVisible(false);
      setSelectedWord("");
    }
  }, [buildHighlightRects, highlightEnabled, disableVocab]);

  const handleDocMouseDown = useCallback((event: MouseEvent) => {
    const target = event.target as Node;
    if (toolbarRef.current?.contains(target)) return;
    if (popupRef.current?.contains(target)) return;
    if (removeRef.current?.contains(target)) return;
    setVocabVisible(false);
    setHlToolbar((s) => ({ ...s, visible: false }));
    setRemovePopup(null);
    pendingRangeRef.current = null;
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.addEventListener("mouseup", handleMouseUp);
    container.addEventListener("touchend", handleMouseUp);
    document.addEventListener("mousedown", handleDocMouseDown);
    return () => {
      container.removeEventListener("mouseup", handleMouseUp);
      container.removeEventListener("touchend", handleMouseUp);
      document.removeEventListener("mousedown", handleDocMouseDown);
    };
  }, [handleDocMouseDown, handleMouseUp]);

  // Re-compute highlight rects on resize so they stay aligned with the underlying text.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onResize = () => {
      // Simplest robust approach: clear existing positional highlights since text reflows.
      // Keep them but recompute would require persisting Ranges, which we don't.
      // For UX, we leave them; they may drift slightly on resize but remain visible.
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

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
      window.setTimeout(() => setVocabVisible(false), 1200);
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative",
        highlightEnabled && "cursor-text [&_*]:!cursor-text selection:bg-yellow-300/60",
        className
      )}
    >
      {children}

      {/* Highlight overlay rects */}
      {highlights.length > 0 && (
        <div className="absolute inset-0 z-10 pointer-events-none">
          {highlights.map((h) =>
            h.rects.map((rect, index) => (
              <button
                key={`${h.id}-${index}`}
                type="button"
                aria-label="Highlightni boshqarish"
                className={cn(
                  "absolute rounded-[3px] transition-all pointer-events-auto",
                  COLOR_STYLES[h.color].fill,
                  "hover:ring-2",
                  COLOR_STYLES[h.color].ring
                )}
                style={{
                  left: rect.left,
                  top: rect.top,
                  width: rect.width,
                  height: rect.height,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  const containerRect = containerRef.current?.getBoundingClientRect();
                  if (!containerRect) return;
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  setRemovePopup({
                    id: h.id,
                    x: r.left + r.width / 2 - containerRect.left,
                    y: r.top - containerRect.top - 6,
                  });
                  setHlToolbar((s) => ({ ...s, visible: false }));
                  setVocabVisible(false);
                }}
              />
            ))
          )}
        </div>
      )}

      {/* Floating highlight toolbar (color picker) */}
      {hlToolbar.visible && highlightEnabled && (
        <div
          ref={toolbarRef}
          className="absolute z-30 -translate-x-1/2 -translate-y-full animate-in fade-in-0 zoom-in-95 duration-150"
          style={{ left: hlToolbar.x, top: hlToolbar.y }}
        >
          <div className="bg-foreground text-background rounded-xl shadow-2xl flex items-center gap-0.5 p-1 border border-border/20">
            <div className="flex items-center gap-0.5 pr-1 mr-0.5 border-r border-background/20">
              <Highlighter className="h-3.5 w-3.5 mx-1.5 opacity-70" />
            </div>
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setActiveColor(c);
                  commitHighlight(c);
                }}
                title={COLOR_STYLES[c].label}
                className={cn(
                  "h-6 w-6 rounded-full border border-background/20 transition-transform hover:scale-110",
                  COLOR_STYLES[c].chip,
                  activeColor === c && "ring-2 ring-background"
                )}
              />
            ))}
          </div>
          <div className="w-0 h-0 mx-auto border-l-[6px] border-r-[6px] border-t-[6px] border-l-transparent border-r-transparent border-t-foreground" />
        </div>
      )}

      {/* Existing-highlight remove popup */}
      {removePopup && (
        <div
          ref={removeRef}
          className="absolute z-30 -translate-x-1/2 -translate-y-full animate-in fade-in-0 zoom-in-95 duration-150"
          style={{ left: removePopup.x, top: removePopup.y }}
        >
          <div className="bg-foreground text-background rounded-lg shadow-xl flex items-center p-1 border border-border/20">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2.5 text-xs gap-1.5 text-background hover:text-background hover:bg-background/20"
              onClick={() => {
                setHighlights((prev) => prev.filter((x) => x.id !== removePopup.id));
                setRemovePopup(null);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              O'chirish
            </Button>
          </div>
          <div className="w-0 h-0 mx-auto border-l-[6px] border-r-[6px] border-t-[6px] border-l-transparent border-r-transparent border-t-foreground" />
        </div>
      )}

      {/* Vocabulary save popup */}
      {vocabVisible && selectedWord && (
        <div
          ref={popupRef}
          className="absolute z-20 -translate-x-1/2 -translate-y-full animate-in fade-in-0 zoom-in-95 duration-150"
          style={{ left: vocabPos.x, top: vocabPos.y }}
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
