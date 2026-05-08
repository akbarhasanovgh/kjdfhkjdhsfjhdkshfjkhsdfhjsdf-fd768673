/**
 * stripMarkdown — defensive removal of markdown syntax so the AI tutor
 * (and any other AI surface) shows clean plain text even if the model
 * accidentally emits ##, **, *, `, bullets, etc.
 *
 * IMPORTANT: preserves LaTeX delimiters \( \), \[ \] and their content.
 */
export function stripMarkdown(input: string): string {
  if (!input) return "";
  let s = input;

  // Protect LaTeX blocks/inline so we don't mangle math.
  const latexTokens: string[] = [];
  s = s.replace(/\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)/g, (m) => {
    latexTokens.push(m);
    return `\u0000LATEX${latexTokens.length - 1}\u0000`;
  });

  // Headings: "## Title" → "Title"
  s = s.replace(/^\s{0,3}#{1,6}\s+/gm, "");
  // Bold/italic markers: **x**, __x__, *x*, _x_
  s = s.replace(/\*\*([^*]+)\*\*/g, "$1");
  s = s.replace(/__([^_]+)__/g, "$1");
  s = s.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "$1");
  s = s.replace(/(?<!_)_([^_\n]+)_(?!_)/g, "$1");
  // Inline code `x` and fenced code blocks ```...```
  s = s.replace(/```[\s\S]*?```/g, (m) => m.replace(/```/g, "").trim());
  s = s.replace(/`([^`]+)`/g, "$1");
  // Bullet markers at line start: -, *, + (but keep numbers like "1.")
  s = s.replace(/^\s{0,3}[-*+]\s+/gm, "");
  // Blockquote markers
  s = s.replace(/^\s{0,3}>\s?/gm, "");
  // Markdown links [text](url) → text
  s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  // Horizontal rules
  s = s.replace(/^\s{0,3}([-*_])\s*\1\s*\1[\s\S]*?$/gm, "");

  // Restore LaTeX
  s = s.replace(/\u0000LATEX(\d+)\u0000/g, (_, i) => latexTokens[Number(i)] ?? "");

  // Collapse 3+ blank lines
  s = s.replace(/\n{3,}/g, "\n\n");
  return s.trim();
}
