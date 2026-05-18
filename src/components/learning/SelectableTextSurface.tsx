import { useState, useEffect, useCallback, useRef, type ReactNode } from "react";
import { BookPlus, Loader2, Check, Trash2, Highlighter } from "lucide-react";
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

// Saved highlights sit behind the text so the marker color does not tint the glyphs.
const COLOR_STYLES: Record<HighlightColor, { fill: string; ring: string; chip: string; label: string }> = {
  yellow: {
    fill: "bg-yellow-300 dark:bg-yellow-300",
    ring: "ring-yellow-500/50",
    chip: "bg-yellow-300",
    label: "Sariq",
  },
  pink: {
    fill: "bg-pink-300 dark:bg-pink-300",
    ring: "ring-pink-500/50",
    chip: "bg-pink-300",
    label: "Pushti",
  },
  green: {
    fill: "bg-emerald-300 dark:bg-emerald-300",
    ring: "ring-emerald-500/50",
    chip: "bg-emerald-300",
    label: "Yashil",
  },
  blue: {
    fill: "bg-sky-300 dark:bg-sky-300",
    ring: "ring-sky-500/50",
    chip: "bg-sky-300",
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

  // Floating toolbar anchored to a highlight (just-created OR existing on click).
  // Carries the highlight id so color picker + delete operate on a real item.
  const [toolbar, setToolbar] = useState<{ id: string; x: number; y: number; word: string | null } | null>(null);

  // Vocabulary save popup state (also lives inside the toolbar, but kept separate for non-highlight mode)
  const [selectedWord, setSelectedWord] = useState("");
  const [vocabPos, setVocabPos] = useState({ x: 0, y: 0 });
  const [vocabVisible, setVocabVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const { user } = useAuth();
  const saveWord = useSaveVocabWord();

  useEffect(() => {
    setHighlights([]);
    setSelectedWord("");
    setVocabVisible(false);
    setSaved(false);
    setToolbar(null);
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
    if (!selectedText) return;

    const containerRect = container.getBoundingClientRect();
    const selectionRect = range.getBoundingClientRect();
    const rects = buildHighlightRects(range, container);
    if (rects.length === 0) return;

    const isWord = /^[a-zA-Z'-]{2,30}$/.test(selectedText);

    if (highlightEnabled) {
      // Apply yellow immediately (paper-marker behaviour). Keep toolbar pinned to it
      // so the user can recolor, save to vocab, or delete — all from one place.
      const id = `hl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setHighlights((prev) => [
        ...prev,
        { id, rects, color: "yellow", text: selectedText },
      ]);
      setToolbar({
        id,
        x: selectionRect.left + selectionRect.width / 2 - containerRect.left,
        y: selectionRect.top - containerRect.top - 8,
        word: !disableVocab && isWord ? selectedText.toLowerCase() : null,
      });
      setVocabVisible(false);
      setSaved(false);
      window.getSelection()?.removeAllRanges();
      return;
    }

    // Highlight mode OFF → vocab-only popup for single words
    if (!disableVocab && isWord) {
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
    setVocabVisible(false);
    setToolbar(null);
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

  const recolor = (color: HighlightColor) => {
    if (!toolbar) return;
    setHighlights((prev) =>
      prev.map((h) => (h.id === toolbar.id ? { ...h, color } : h))
    );
  };

  const removeCurrent = () => {
    if (!toolbar) return;
    setHighlights((prev) => prev.filter((h) => h.id !== toolbar.id));
    setToolbar(null);
  };

  const saveWordFromToolbar = async () => {
    if (!toolbar?.word) return;
    if (!user) {
      toast.error("Avval tizimga kiring");
      return;
    }
    setSaving(true);
    try {
      const word = toolbar.word;
      const [dictResult, uzbekTranslation] = await Promise.all([
        lookupWord(word),
        translateToUzbek(word).catch((e) => {
          toast.error((e as Error).message || "Tarjima muvaffaqiyatsiz");
          return "";
        }),
      ]);
      await saveWord.mutateAsync({
        word,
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
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStandalone = async () => {
    if (!selectedWord) return;
    if (!user) {
      toast.error("Avval tizimga kiring");
      return;
    }
    setSaving(true);
    try {
      const [dictResult, uzbekTranslation] = await Promise.all([
        lookupWord(selectedWord),
        translateToUzbek(selectedWord).catch((e) => {
          toast.error((e as Error).message || "Tarjima muvaffaqiyatsiz");
          return "";
        }),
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

  const currentHighlight = toolbar ? highlights.find((h) => h.id === toolbar.id) : null;

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative isolate",
        highlightEnabled && "cursor-text [&_*]:!cursor-text selection:bg-yellow-300/70",
        className
      )}
    >
      {children}

      {/* Highlight overlay rects */}
      {highlights.length > 0 && (
        <div className="absolute inset-0 z-[-1] pointer-events-none">
          {highlights.map((h) =>
            h.rects.map((rect, index) => (
              <button
                key={`${h.id}-${index}`}
                type="button"
                aria-label="Highlightni boshqarish"
                className={cn(
                  "absolute rounded-[2px] transition-all pointer-events-auto opacity-70",
                  COLOR_STYLES[h.color].fill,
                  "hover:ring-2",
                  COLOR_STYLES[h.color].ring,
                  toolbar?.id === h.id && "ring-2",
                  toolbar?.id === h.id && COLOR_STYLES[h.color].ring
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
                  const isWord = /^[a-zA-Z'-]{2,30}$/.test(h.text);
                  setToolbar({
                    id: h.id,
                    x: r.left + r.width / 2 - containerRect.left,
                    y: r.top - containerRect.top - 6,
                    word: !disableVocab && isWord ? h.text.toLowerCase() : null,
                  });
                  setVocabVisible(false);
                  setSaved(false);
                }}
              />
            ))
          )}
        </div>
      )}

      {/* Unified floating toolbar: color picker + save-to-vocab + delete */}
      {toolbar && currentHighlight && (
        <div
          ref={toolbarRef}
          className="absolute z-30 -translate-x-1/2 -translate-y-full animate-in fade-in-0 zoom-in-95 duration-150"
          style={{ left: toolbar.x, top: toolbar.y }}
        >
          <div className="bg-foreground text-background rounded-xl shadow-2xl flex items-center gap-0.5 p-1 border border-border/20">
            {/* Highlighter icon */}
            <Highlighter className="h-3.5 w-3.5 mx-1.5 opacity-60" />

            {/* Color picker */}
            <div className="flex items-center gap-1 pr-1.5 mr-0.5 border-r border-background/20">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => recolor(c)}
                  title={COLOR_STYLES[c].label}
                  aria-label={COLOR_STYLES[c].label}
                  className={cn(
                    "h-5 w-5 rounded-full border border-background/30 transition-transform hover:scale-110",
                    COLOR_STYLES[c].chip,
                    currentHighlight.color === c && "ring-2 ring-background"
                  )}
                />
              ))}
            </div>

            <TooltipProvider delayDuration={150}>
              {/* Save to vocab (only if selection looks like a word) */}
              {toolbar.word && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={saved ? "Lug'atga saqlandi" : "Lug'atga saqlash"}
                      className={cn(
                        "h-7 w-7 rounded-md text-background hover:text-background hover:bg-background/20",
                        saved && "text-emerald-300 hover:text-emerald-300"
                      )}
                      onClick={saveWordFromToolbar}
                      disabled={saving || saved}
                    >
                      {saving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : saved ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <BookPlus className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top" sideOffset={6}>
                    {saved ? "Lug'atga saqlandi" : "Lug'atga saqlash"}
                  </TooltipContent>
                </Tooltip>
              )}

              {/* Delete highlight */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="O'chirish"
                    className="h-7 w-7 rounded-md text-background hover:text-rose-300 hover:bg-background/20"
                    onClick={removeCurrent}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={6}>
                  O'chirish
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="w-0 h-0 mx-auto border-l-[6px] border-r-[6px] border-t-[6px] border-l-transparent border-r-transparent border-t-foreground" />
        </div>
      )}

      {/* Vocabulary save popup (used only when highlight mode is OFF) */}
      {vocabVisible && selectedWord && (
        <div
          ref={popupRef}
          className="absolute z-20 -translate-x-1/2 -translate-y-full animate-in fade-in-0 zoom-in-95 duration-150"
          style={{ left: vocabPos.x, top: vocabPos.y }}
        >
          <div className="bg-foreground text-background rounded-lg shadow-lg flex items-center p-1 border border-border/20">
            <TooltipProvider delayDuration={150}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={saved ? "Lug'atga saqlandi" : "Lug'atga saqlash"}
                    className={cn(
                      "h-7 w-7 rounded-md text-background hover:text-background hover:bg-background/20",
                      saved && "text-emerald-300 hover:text-emerald-300"
                    )}
                    onClick={handleSaveStandalone}
                    disabled={saving || saved}
                  >
                    {saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : saved ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <BookPlus className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={6}>
                  {saved ? "Lug'atga saqlandi" : "Lug'atga saqlash"}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="w-0 h-0 mx-auto border-l-[6px] border-r-[6px] border-t-[6px] border-l-transparent border-r-transparent border-t-foreground" />
        </div>
      )}
    </div>
  );
}
