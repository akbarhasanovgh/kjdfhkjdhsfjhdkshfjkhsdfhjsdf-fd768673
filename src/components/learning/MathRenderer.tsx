import { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

/**
 * Renders a string that may contain LaTeX expressions.
 * Supports both \(...\) inline and \[...\] display math, plus $...$ and $$...$$ .
 * Also handles *italic* markdown syntax common in PineSAT questions.
 */
export function MathRenderer({ text, className }: { text: string; className?: string }) {
  const html = useMemo(() => renderMathInText(text), [text]);
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Renders multi-line text (e.g. systems of equations) with each line on its own row */
export function MathBlock({ text, className }: { text: string; className?: string }) {
  if (!text) return null;
  const lines = text.split("\n").filter(l => l.trim());
  if (lines.length <= 1) {
    return <MathRenderer text={text} className={className} />;
  }
  return (
    <span className={className}>
      {lines.map((line, i) => (
        <span key={i}>
          <MathRenderer text={line} />
          {i < lines.length - 1 && <br />}
        </span>
      ))}
    </span>
  );
}

function sanitizeInput(text: string): string {
  // Decode HTML entities
  return text
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    // Remove HTML tags (spans, divs, etc.) but keep their text content
    .replace(/<[^>]+>/g, "");
}

function renderMathInText(input: string): string {
  if (!input) return "";

  // Sanitize first: remove HTML tags and decode entities
  let text = sanitizeInput(input);

  // Replace *text* with <em>text</em> (markdown italic)
  text = text.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  // Fix bare [ math ] blocks (no backslash before [) containing LaTeX commands
  text = text.replace(
    /(?<!\\)\[([^\[\]]*(?:\\[a-zA-Z]+|[_^{}\\])[^\[\]]*)\]/g,
    (match, math) => {
      if (/\\[a-zA-Z]|[_^{}]/.test(math)) {
        return renderKatex(math, true);
      }
      return match;
    }
  );

  // Process display math: \[...\] and $$...$$
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => renderKatex(math, true));
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, math) => renderKatex(math, true));

  // Process inline math: \(...\) and $...$
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, (_, math) => renderKatex(math, false));
  // Single $ - be careful not to match currency like "$5" or escaped \$
  text = text.replace(/(?<![\\$\d])\$(?![\d\s]*(?:[.,]\d|\b(?:dollar|USD|per)\b))((?:[^$\\]|\\.)+?)\$/g, (_, math) => renderKatex(math, false));

  return text;
}

function renderKatex(math: string, displayMode: boolean): string {
  try {
    return katex.renderToString(math.trim(), {
      displayMode,
      throwOnError: false,
      trust: true,
      strict: false,
    });
  } catch {
    return math;
  }
}
