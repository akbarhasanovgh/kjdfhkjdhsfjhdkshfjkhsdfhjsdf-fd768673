import { useEffect, useRef, useState } from "react";

/**
 * Renders streaming text with a fast Grok-style word-by-word fade reveal.
 *
 * Strategy:
 * - Split incoming text on whitespace, preserving spaces.
 * - Track the count of "stable" words seen on the previous render. Words
 *   whose index is >= that count are newly-arrived and get animated in.
 * - Keys include the token content so a partial word that grows on the
 *   next chunk (e.g. "hel" -> "hello") remounts and re-animates.
 */
export function StreamedText({ text, className }: { text: string; className?: string }) {
  // Number of "complete" words we'd already rendered on the previous pass.
  // A word is treated as complete once a NEW word starts after it, i.e. the
  // last token in the array is still potentially in-flight, the rest are stable.
  const stableCountRef = useRef(0);

  const tokens = text.split(/(\s+)/);
  // Index positions of word tokens (non-whitespace) in the tokens array
  const wordIndexes: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (!/^\s*$/.test(tokens[i])) wordIndexes.push(i);
  }

  const prevStable = stableCountRef.current;
  // Treat all-but-last word as stable for next render. The last word may
  // still be growing across chunks; we re-animate it when content changes
  // because the key includes the token text.
  stableCountRef.current = Math.max(0, wordIndexes.length - 1);

  return (
    <span className={className}>
      {tokens.map((tok, i) => {
        if (/^\s+$/.test(tok)) return <span key={`s-${i}`}>{tok}</span>;
        const wordOrdinal = wordIndexes.indexOf(i);
        const isNew = wordOrdinal >= prevStable;
        if (!isNew) {
          return <span key={`w-${i}`}>{tok}</span>;
        }
        return (
          <span key={`w-${i}-${tok}`} className="streamed-word">
            {tok}
          </span>
        );
      })}
    </span>
  );
}

/**
 * Compact "Thinking…" indicator that updates in real time.
 * Shows elapsed seconds + streamed character count if provided.
 */
export function ThinkingTicker({
  active,
  charCount,
  label = "Thinking",
}: {
  active: boolean;
  charCount?: number;
  label?: string;
}) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) {
      startRef.current = null;
      setElapsed(0);
      return;
    }
    startRef.current = performance.now();
    setElapsed(0);
    const id = window.setInterval(() => {
      if (startRef.current != null) {
        setElapsed((performance.now() - startRef.current) / 1000);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [active]);

  if (!active) return null;

  return (
    <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-card/80 backdrop-blur border border-border/60 text-xs font-medium tracking-tight text-foreground shadow-sm animate-fade-in">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full rounded-full bg-violet-500 opacity-70 animate-ping" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-violet-500" />
      </span>
      <span className="tabular-nums text-muted-foreground">
        {label}… <span className="text-foreground">{elapsed.toFixed(1)}s</span>
        {typeof charCount === "number" && charCount > 0 && (
          <>
            <span className="mx-1.5 text-border">·</span>
            <span className="text-foreground">{charCount}</span> chars
          </>
        )}
      </span>
    </div>
  );
}
