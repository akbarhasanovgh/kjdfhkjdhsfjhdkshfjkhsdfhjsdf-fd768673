import { useMemo, useRef } from "react";

/**
 * Renders text with a Grok-style word-by-word fade+blur reveal.
 *
 * As `text` grows (during streaming), each new word is wrapped in a span
 * that animates in. We track the previously-seen length so already-revealed
 * words stay static (no flicker, no re-animation on re-render).
 */
export function StreamedText({ text, className }: { text: string; className?: string }) {
  const seenLenRef = useRef(0);

  // Compute tokens: split on whitespace BUT preserve the whitespace so
  // line breaks and spaces render correctly inside whitespace-pre-wrap.
  const tokens = useMemo(() => text.split(/(\s+)/), [text]);

  const prevLen = seenLenRef.current;
  // Update the seen marker for next render
  seenLenRef.current = text.length;

  let consumed = 0;
  return (
    <span className={className}>
      {tokens.map((tok, i) => {
        const start = consumed;
        consumed += tok.length;
        // Whitespace: render as-is, no animation
        if (/^\s+$/.test(tok)) return <span key={i}>{tok}</span>;
        // Already-revealed word
        if (start < prevLen) return <span key={i}>{tok}</span>;
        // Newly streamed word — animate in
        return (
          <span key={i} className="streamed-word">
            {tok}
          </span>
        );
      })}
    </span>
  );
}
