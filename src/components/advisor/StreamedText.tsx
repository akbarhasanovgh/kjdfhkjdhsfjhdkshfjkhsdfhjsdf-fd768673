import { useEffect, useRef, useState } from "react";

/**
 * Renders text with a Grok-style word-by-word fade reveal.
 *
 * Decouples reveal cadence from network chunk size: incoming `text` is
 * tokenised into words, but we only DISPLAY up to `revealedCount` words at
 * a time, advancing on a fast interval (~25ms/word). New words always fade
 * in one by one, even when the backend ships a 200-word chunk in one go.
 */
export function StreamedText({
  text,
  className,
  wordIntervalMs = 25,
}: {
  text: string;
  className?: string;
  wordIntervalMs?: number;
}) {
  // Tokens preserve whitespace so layout (newlines, indents) survives.
  const tokens = text.split(/(\s+)/);
  const wordCount = tokens.reduce((n, t) => n + (/^\s+$/.test(t) ? 0 : 1), 0);

  const [revealed, setRevealed] = useState(0);
  const targetRef = useRef(0);
  targetRef.current = wordCount;

  useEffect(() => {
    if (revealed >= targetRef.current) return;
    const id = window.setInterval(() => {
      setRevealed((r) => {
        // If we're far behind (big chunk just landed), accelerate so we
        // never fall more than ~40 words behind the truth.
        const gap = targetRef.current - r;
        if (gap <= 0) return r;
        const step = gap > 40 ? Math.ceil(gap / 20) : 1;
        return Math.min(targetRef.current, r + step);
      });
    }, wordIntervalMs);
    return () => window.clearInterval(id);
  }, [wordCount, revealed, wordIntervalMs]);

  // Walk tokens, only emitting up to `revealed` non-whitespace tokens.
  let wordsEmitted = 0;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (/^\s+$/.test(tok)) {
      // Only emit whitespace if the next word is going to render too,
      // otherwise we leave a trailing gap with nothing after it.
      if (wordsEmitted < revealed) out.push(<span key={`s-${i}`}>{tok}</span>);
      continue;
    }
    if (wordsEmitted >= revealed) break;
    // Each newly-revealed word animates in via CSS.
    out.push(
      <span key={`w-${i}`} className="streamed-word">
        {tok}
      </span>
    );
    wordsEmitted++;
  }

  return <span className={className}>{out}</span>;
}
