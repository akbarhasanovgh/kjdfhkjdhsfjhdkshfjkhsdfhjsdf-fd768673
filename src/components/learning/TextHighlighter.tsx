import { useState, useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface HighlightRange {
  id: string;
  startOffset: number;
  endOffset: number;
  text: string;
}

interface TextHighlighterProps {
  text: string;
  enabled: boolean;
  className?: string;
  passageRef?: React.RefObject<HTMLDivElement>;
}

export function TextHighlighter({ text, enabled, className, passageRef }: TextHighlighterProps) {
  const [highlights, setHighlights] = useState<HighlightRange[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseUp = useCallback(() => {
    if (!enabled) return;

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !containerRef.current) return;

    const range = selection.getRangeAt(0);
    if (!containerRef.current.contains(range.commonAncestorContainer)) return;

    const selectedText = selection.toString().trim();
    if (!selectedText || selectedText.length < 1) return;

    // Get text node offset relative to our container's full text
    const walker = document.createTreeWalker(containerRef.current, NodeFilter.SHOW_TEXT);
    let charCount = 0;
    let startOffset = -1;
    let endOffset = -1;

    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node === range.startContainer) {
        startOffset = charCount + range.startOffset;
      }
      if (node === range.endContainer) {
        endOffset = charCount + range.endOffset;
        break;
      }
      charCount += (node.textContent?.length || 0);
    }

    if (startOffset >= 0 && endOffset > startOffset) {
      const newHighlight: HighlightRange = {
        id: `hl-${Date.now()}`,
        startOffset,
        endOffset,
        text: selectedText,
      };
      setHighlights(prev => [...prev, newHighlight]);
    }

    selection.removeAllRanges();
  }, [enabled]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("mouseup", handleMouseUp);
    return () => el.removeEventListener("mouseup", handleMouseUp);
  }, [handleMouseUp]);

  // Assign ref for parent usage
  useEffect(() => {
    if (passageRef && containerRef.current) {
      (passageRef as any).current = containerRef.current;
    }
  }, [passageRef]);

  // Render text with highlights
  const renderHighlightedText = () => {
    if (highlights.length === 0) {
      return text;
    }

    // Sort highlights by start offset
    const sorted = [...highlights].sort((a, b) => a.startOffset - b.startOffset);

    const parts: React.ReactNode[] = [];
    let lastEnd = 0;

    sorted.forEach((hl) => {
      if (hl.startOffset > lastEnd) {
        parts.push(text.slice(lastEnd, hl.startOffset));
      }
      parts.push(
        <mark
          key={hl.id}
          className="bg-yellow-300/60 dark:bg-yellow-500/40 rounded-sm px-0.5 cursor-pointer"
          onClick={() => {
            if (enabled) {
              setHighlights(prev => prev.filter(h => h.id !== hl.id));
            }
          }}
          title={enabled ? "Click to remove highlight" : undefined}
        >
          {text.slice(hl.startOffset, hl.endOffset)}
        </mark>
      );
      lastEnd = hl.endOffset;
    });

    if (lastEnd < text.length) {
      parts.push(text.slice(lastEnd));
    }

    return parts;
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "whitespace-pre-wrap",
        enabled && "cursor-text select-text",
        className
      )}
    >
      {renderHighlightedText()}
    </div>
  );
}
