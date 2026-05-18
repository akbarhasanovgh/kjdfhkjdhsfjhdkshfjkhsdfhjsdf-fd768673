// StorySelectionLookup — selection-aware lookup popover for the StoryReader.
//
// Flow when the user selects a word in the body:
//   1. A compact pill appears above the selection with TWO actions:
//        • "Lug'atga saqlash" (BookPlus icon + label) — saves directly
//        • Search icon — expands the card with definition/translation/example
//   2. Expanded card shows IPA, Uzbek translation, EN definition, example,
//      vocab image (if the word is part of the admin must-know set),
//      Listen, and Save (if not already saved).
//   3. After lookup or save, the word stays underlined for the rest of the
//      session via the onSessionMark callback (StoryReader paints it +
//      persists in localStorage).
//
// Caching strategy:
//   - lookupWord / translateToUzbek already use a session in-memory cache
//     plus the shared `dictionary_cache` table in Supabase, so the same
//     word never hits the public APIs twice across users.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Search, Loader2, BookPlus, Check, Volume2, X, ImageIcon } from "lucide-react";

import { useSaveVocabWord, lookupWord, translateToUzbek, type DictLookupResult } from "@/hooks/useVocabulary";
import { useFlashcardImage } from "@/hooks/useFlashcardImage";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { triggerSeasonalBurst, bounceElement } from "@/lib/seasonalBurst";
import type { StoryGloss } from "@/hooks/useAiStories";

interface Props {
  containerRef: React.RefObject<HTMLElement>;
  examType?: string;
  sourceContext?: string;
  /** Called after a successful lookup/save so the parent can keep the word underlined. */
  onSessionMark?: (word: string) => void;
  /** Words this user has already saved — skips Save button if present. */
  alreadySavedSet?: Set<string>;
  /** If the selected word is part of the curated/admin must-know set, return its gloss
   *  so we can render the vocabulary image + richer metadata instantly. */
  getVocabGloss?: (word: string) => StoryGloss | undefined;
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

/** Renders the vocab image lazily — only mounts after the user expands the card. */
function VocabImage({ gloss }: { gloss: StoryGloss }) {
  const { url, loading } = useFlashcardImage({
    term: gloss.word,
    definition: gloss.definition_en,
    example: gloss.example,
    vocabWordId: gloss.vocab_word_id ?? null,
  });
  const finalUrl = gloss.image_url || url;
  if (finalUrl) {
    return (
      <div className="relative -mx-4 -mt-4 aspect-[16/9] overflow-hidden rounded-t-2xl bg-muted">
        <img src={finalUrl} alt={gloss.word} className="w-full h-full object-cover" loading="lazy" decoding="async" />
      </div>
    );
  }
  if (loading) {
    return (
      <div className="relative -mx-4 -mt-4 aspect-[16/9] overflow-hidden rounded-t-2xl bg-muted flex items-center justify-center">
        <ImageIcon className="h-6 w-6 text-muted-foreground/40 animate-pulse" />
      </div>
    );
  }
  return null;
}

export function StorySelectionLookup({
  containerRef,
  examType = "ielts",
  sourceContext,
  onSessionMark,
  alreadySavedSet,
  getVocabGloss,
}: Props) {
  const popupRef = useRef<HTMLDivElement>(null);
  const [selectedWord, setSelectedWord] = useState("");
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [placement, setPlacement] = useState<"top" | "bottom">("top");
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
    setSelectedWord("");
  }, []);

  const isInsidePopup = (target: EventTarget | null): boolean => {
    if (!target || !popupRef.current) return false;
    return popupRef.current.contains(target as Node);
  };

  const handleMouseUp = useCallback((e: MouseEvent | TouchEvent) => {
    // CRITICAL: ignore mouseup that came from inside our own popup.
    // Otherwise a click on the Save button re-triggers selection logic and
    // collapses the expanded card back to compact mode.
    if (isInsidePopup(e.target)) return;

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !containerRef.current) return;

    const text = selection.toString().trim();
    if (!text || text.includes(" ") || text.length < 2 || text.length > 30 || !/^[a-zA-Z'-]+$/.test(text)) {
      return;
    }

    const range = selection.getRangeAt(0);
    if (!containerRef.current.contains(range.commonAncestorContainer)) return;

    const rect = range.getBoundingClientRect();
    const container = containerRef.current;
    const containerRect = container.getBoundingClientRect();
    const scrollTop = (container as HTMLElement).scrollTop || 0;
    const scrollLeft = (container as HTMLElement).scrollLeft || 0;

    // Decide above vs below using the container's visible viewport
    // (so popup never lands outside scroll area). Estimated popup height ~52px.
    const POPUP_H = 60;
    const spaceAbove = rect.top - containerRect.top;
    const spaceBelow = containerRect.bottom - rect.bottom;
    const nextPlacement: "top" | "bottom" =
      spaceAbove >= POPUP_H ? "top" : spaceBelow > spaceAbove ? "bottom" : "top";

    setSelectedWord(text.toLowerCase());
    setPlacement(nextPlacement);
    setPosition({
      x: rect.left + rect.width / 2 - containerRect.left + scrollLeft,
      y: nextPlacement === "top"
        ? rect.top - containerRect.top + scrollTop - 8
        : rect.bottom - containerRect.top + scrollTop + 8,
    });
    setVisible(true);
    setExpanded(false);
    setSaved(false);
    setDict(null);
    setUz("");
  }, [containerRef]);


  // Re-clamp + flip the popup using its ACTUAL rendered size. Called on
  // every layout-affecting change: expand/collapse, font load, viewport
  // resize, container resize, popup content reflow.
  const reposition = useCallback(() => {
    if (!popupRef.current || !containerRef.current) return;
    setPosition((prevPos) => {
      const popupRect = popupRef.current!.getBoundingClientRect();
      const containerRect = containerRef.current!.getBoundingClientRect();
      const container = containerRef.current as HTMLElement;
      const scrollTop = container.scrollTop || 0;
      const pad = 8;

      // Horizontal clamp
      const halfW = popupRect.width / 2;
      const minX = halfW + pad;
      const maxX = containerRect.width - halfW - pad;
      let nextX = prevPos.x;
      if (maxX >= minX) {
        nextX = Math.min(Math.max(prevPos.x, minX), maxX);
      }

      // Vertical re-flip based on actual height
      const popupH = popupRect.height;
      const anchorInContainer = prevPos.y - scrollTop;
      const spaceAbove = placement === "top" ? anchorInContainer : anchorInContainer - 16;
      const spaceBelow = containerRect.height - anchorInContainer;

      let nextPlacement = placement;
      let nextY = prevPos.y;
      if (placement === "top" && spaceAbove < popupH + pad && spaceBelow > spaceAbove) {
        nextPlacement = "bottom";
        nextY = prevPos.y + 24;
      } else if (placement === "bottom" && spaceBelow < popupH + pad && spaceAbove > spaceBelow) {
        nextPlacement = "top";
        nextY = prevPos.y - 24;
      }

      // Vertical clamp — last-resort guarantee that the popup stays inside
      // the container, even when neither side has enough room (small
      // viewport, very tall expanded card). `nextY` is the anchor; the
      // popup occupies [nextY-popupH, nextY] when placement=top, and
      // [nextY, nextY+popupH] when placement=bottom (in container coords).
      const containerH = containerRect.height;
      const minTop = scrollTop + pad;
      const maxBottom = scrollTop + containerH - pad;
      if (nextPlacement === "top") {
        // popup bottom = nextY; top = nextY - popupH
        if (nextY - popupH < minTop) nextY = minTop + popupH;
        if (nextY > maxBottom) nextY = maxBottom;
      } else {
        // popup top = nextY; bottom = nextY + popupH
        if (nextY + popupH > maxBottom) nextY = maxBottom - popupH;
        if (nextY < minTop) nextY = minTop;
      }

      if (nextPlacement !== placement) setPlacement(nextPlacement);

      if (Math.abs(nextX - prevPos.x) > 0.5 || Math.abs(nextY - prevPos.y) > 0.5) {
        return { x: nextX, y: nextY };
      }
      return prevPos;
    });
  }, [containerRef, placement]);

  useLayoutEffect(() => {
    if (!visible) return;
    reposition();
  }, [visible, expanded, reposition]);

  // ResizeObserver: re-run reposition when the popup itself changes size
  // (font loading, image load, content swap) OR when the container resizes
  // (window resize, sidebar collapse, orientation change).
  useEffect(() => {
    if (!visible || typeof ResizeObserver === "undefined") return;
    const popupEl = popupRef.current;
    const containerEl = containerRef.current;
    if (!popupEl || !containerEl) return;

    const ro = new ResizeObserver(() => reposition());
    ro.observe(popupEl);
    ro.observe(containerEl);

    const onWinResize = () => reposition();
    window.addEventListener("resize", onWinResize);

    // Re-run after fonts finish loading (Inter, etc. shift popup height).
    let fontsCleanup: (() => void) | null = null;
    const fonts = (document as any).fonts;
    if (fonts?.ready) {
      fonts.ready.then(() => reposition()).catch(() => {});
    }

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onWinResize);
      fontsCleanup?.();
    };
  }, [visible, containerRef, reposition]);


  const handleDocumentMouseDown = useCallback((e: MouseEvent) => {
    if (isInsidePopup(e.target)) return;
    reset();
  }, [reset]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.addEventListener("mouseup", handleMouseUp);
    container.addEventListener("touchend", handleMouseUp as EventListener);
    document.addEventListener("mousedown", handleDocumentMouseDown);
    return () => {
      container.removeEventListener("mouseup", handleMouseUp);
      container.removeEventListener("touchend", handleMouseUp as EventListener);
      document.removeEventListener("mousedown", handleDocumentMouseDown);
    };
  }, [containerRef, handleMouseUp, handleDocumentMouseDown]);

  const isAlreadySaved = alreadySavedSet?.has(selectedWord) ?? false;
  const vocabGloss = selectedWord ? getVocabGloss?.(selectedWord) : undefined;

  const ensureLookup = async (): Promise<{ d: DictLookupResult | null; t: string }> => {
    // Prefer admin curated data when available — zero API calls.
    let d: DictLookupResult | null = dict;
    let t = uz;

    if (vocabGloss) {
      d = d ?? {
        definition: vocabGloss.definition_en || "",
        part_of_speech: "",
        example: vocabGloss.example || "",
        pronunciation: vocabGloss.ipa || "",
        audio_url: "",
      };
      t = t || vocabGloss.translation_uz || "";
    }

    if (!d?.definition || !t) {
      const [fetchedDict, fetchedUz] = await Promise.all([
        d?.definition ? Promise.resolve(d) : lookupWord(selectedWord),
        t ? Promise.resolve(t) : translateToUzbek(selectedWord).catch(() => ""),
      ]);
      d = fetchedDict ?? d;
      t = fetchedUz || t;
    }
    return { d, t };
  };

  const handleLookup = async () => {
    if (!selectedWord) return;
    setLoading(true);
    setExpanded(true);
    try {
      const { d, t } = await ensureLookup();
      setDict(d);
      setUz(t);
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
    if (isAlreadySaved) {
      toast.info("Bu so'z lug'atda mavjud");
      return;
    }
    setSaving(true);
    try {
      // Make sure we have definition + translation before saving (cached after first lookup).
      const { d, t } = await ensureLookup();

      await saveWord.mutateAsync({
        word: selectedWord,
        definition: d?.definition || undefined,
        uzbek_translation: t || undefined,
        example_sentence: d?.example || undefined,
        part_of_speech: d?.part_of_speech || undefined,
        pronunciation: d?.pronunciation || undefined,
        audio_url: d?.audio_url || undefined,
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
      // toast handled inside the mutation
    } finally {
      setSaving(false);
    }
  };

  if (!visible || !selectedWord) return null;

  const arrowColor = expanded ? "border-card/95" : "border-foreground/95";

  return (
    <div
      ref={popupRef}
      data-testid="selection-lookup-popup"
      className={cn(
        "absolute z-50 -translate-x-1/2 animate-in fade-in-0 zoom-in-95 duration-150",
        placement === "top" ? "-translate-y-full" : "translate-y-0"
      )}
      style={{ left: position.x, top: position.y }}
      // Stop selection-clearing when interacting with the popup
      onMouseDown={(e) => e.stopPropagation()}
      onMouseUp={(e) => e.stopPropagation()}
    >
      {/* Arrow above (when popup is below the selection) */}
      {placement === "bottom" && (
        <div
          className={cn(
            "w-0 h-0 mx-auto border-l-[6px] border-r-[6px] border-b-[6px] border-l-transparent border-r-transparent",
            arrowColor.replace("border-", "border-b-")
          )}
        />
      )}
      {!expanded ? (
        // Compact: Save (label) + Search (icon only)
        <div className="rounded-full shadow-xl backdrop-blur-2xl border bg-foreground/95 border-foreground/20 flex items-center p-1 gap-0.5">
          <button
            onClick={handleSave}
            disabled={saving || saved || isAlreadySaved}
            className={cn(
              "h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors",
              saved || isAlreadySaved
                ? "text-emerald-300"
                : "text-background hover:bg-background/15 disabled:opacity-50"
            )}
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : saved || isAlreadySaved ? (
              <><Check className="h-3.5 w-3.5" strokeWidth={3} /> {isAlreadySaved ? "Lug'atda" : "Saqlandi"}</>
            ) : (
              <><BookPlus className="h-3.5 w-3.5" /> Lug'atga saqlash</>
            )}
          </button>
          <div className="h-5 w-px bg-background/20" />
          <button
            onClick={handleLookup}
            className="h-8 w-8 rounded-full inline-flex items-center justify-center text-background hover:bg-background/15 transition-colors"
            aria-label={`"${selectedWord}" qidirish`}
            title={`"${selectedWord}" qidirish`}
          >
            <Search className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        // Expanded: full lookup card
        <div className="w-72 rounded-2xl shadow-2xl border border-border/60 bg-card/95 backdrop-blur-xl p-4 space-y-3 text-left">
          {vocabGloss && <VocabImage gloss={vocabGloss} />}

          <div className="flex items-baseline gap-2 flex-wrap">
            <h4 className="text-base font-semibold tracking-tight capitalize">{selectedWord}</h4>
            {(dict?.pronunciation || vocabGloss?.ipa) && (
              <span className="text-xs text-muted-foreground font-mono">
                {dict?.pronunciation || vocabGloss?.ipa}
              </span>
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
              {(dict?.example || vocabGloss?.example) && (
                <div className="rounded-xl bg-muted/50 px-3 py-2">
                  <p className="text-xs italic text-muted-foreground leading-relaxed">
                    "{dict?.example || vocabGloss?.example}"
                  </p>
                </div>
              )}

              {!isAlreadySaved ? (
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
              ) : (
                <div className="w-full h-8 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 bg-muted text-muted-foreground">
                  <Check className="h-3.5 w-3.5" /> Lug'atda mavjud
                </div>
              )}
            </>
          )}
        </div>
      )}
      {/* Arrow below (when popup is above the selection) */}
      {placement === "top" && (
        <div
          className={cn(
            "w-0 h-0 mx-auto border-l-[6px] border-r-[6px] border-t-[6px] border-l-transparent border-r-transparent",
            arrowColor.replace("border-", "border-t-")
          )}
        />
      )}
    </div>
  );
}
