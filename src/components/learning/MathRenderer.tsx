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

function renderMathInText(input: string): string {
  if (!input) return "";

  // Replace *text* with <em>text</em> (markdown italic)
  let text = input.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  // Process display math first: \[...\] and $$...$$
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => renderKatex(math, true));
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, math) => renderKatex(math, true));

  // Process inline math: \(...\) and $...$
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, (_, math) => renderKatex(math, false));
  // Single $ - be careful not to match currency like "$5"
  text = text.replace(/(?<![\\$\d])\$(?!\d)((?:[^$\\]|\\.)+?)\$/g, (_, math) => renderKatex(math, false));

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
