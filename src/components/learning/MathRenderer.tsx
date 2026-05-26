import { useMemo, CSSProperties, memo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

/**
 * Production-grade math rendering engine for CollegeBoard SAT questions.
 * Pipeline: Raw Input → Sanitize → Hard Normalize → Split Inline Tables → Detect Blocks → Render
 *
 * Performance: results of the expensive sanitize+normalize+KaTeX pipeline are
 * cached in module-level LRU maps keyed by the raw text input, so repeated
 * fragments (options, explanations, identical passages) across questions reuse
 * the same parsed blocks and KaTeX HTML instead of recomputing. Components are
 * wrapped in React.memo so unchanged text props skip re-renders.
 */

// ─── Public Components ────────────────────────────────────────────

type ContentBlock =
  | { type: "text"; value: string }
  | { type: "table"; value: string };

// ─── Module-level LRU cache for parsed blocks ─────────────────────
const BLOCK_CACHE_MAX = 600;
const blockCache = new Map<string, ContentBlock[]>();

function getCachedBlocks(text: string): ContentBlock[] {
  const cached = blockCache.get(text);
  if (cached) {
    blockCache.delete(text);
    blockCache.set(text, cached);
    return cached;
  }
  const sanitized = sanitize(text);
  const hardNorm = hardNormalize(sanitized);
  const parts = splitInlineTable(hardNorm);
  const blocks = detectBlocks(parts);
  blockCache.set(text, blocks);
  if (blockCache.size > BLOCK_CACHE_MAX) {
    const firstKey = blockCache.keys().next().value;
    if (firstKey !== undefined) blockCache.delete(firstKey);
  }
  return blocks;
}

function MathRendererImpl({ text, className }: { text: string; className?: string }) {
  const blocks = useMemo(() => (text ? getCachedBlocks(text) : []), [text]);

  if (blocks.length === 0) return null;

  return (
    <span className={className}>
      {blocks.map((block, i) => {
        if (block.type === "table") {
          const tableData = parseXYTable(block.value);
          return tableData ? <TableRenderer key={i} data={tableData} /> : null;
        }
        const html = renderMathPipeline(block.value);
        return html ? <span key={i} dangerouslySetInnerHTML={{ __html: html }} /> : null;
      })}
    </span>
  );
}

export const MathRenderer = memo(MathRendererImpl);

function MathBlockImpl({ text, className }: { text: string; className?: string }) {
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

export const MathBlock = memo(MathBlockImpl);

// ─── Block Detection ──────────────────────────────────────────────

function isInlineTableData(text: string): boolean {
  return /\bx\s+y(?:\s+-?\d+(?:\.\d+)?){4,}/i.test(text);
}

function isMultiLineTableStart(line: string): boolean {
  return /^x\s+y\s*$/i.test(line.trim());
}

function isNumericPairLine(line: string): boolean {
  return /^-?\d+(?:\.\d+)?\s+-?\d+(?:\.\d+)?$/.test(line.trim());
}

/** Split text that contains inline table data like "x y 18 130 23 160 26 178 For line h..." */
function splitInlineTable(text: string): string[] {
  const match = text.match(/\bx\s+y(?:\s+-?\d+(?:\.\d+)?){4,}/i);
  if (!match || match.index === undefined) return [text];

  const parts: string[] = [];
  const before = text.slice(0, match.index).trim();
  const after = text.slice(match.index + match[0].length).trim();

  if (before) parts.push(before);
  parts.push(match[0]);
  if (after) parts.push(after);

  return parts;
}

/** Detect blocks from split parts, handling multi-line table format too */
function detectBlocks(parts: string[]): ContentBlock[] {
  const blocks: ContentBlock[] = [];

  for (const part of parts) {
    if (isInlineTableData(part) && /^\s*x\s+y/i.test(part)) {
      blocks.push({ type: "table", value: part });
      continue;
    }

    // Check for multi-line table (x y header + numeric rows)
    const lines = part.split("\n");
    let tableLines: string[] = [];
    let textBefore: string[] = [];
    let textAfter: string[] = [];
    let inTable = false;
    let tableEnded = false;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      if (!inTable && !tableEnded && isMultiLineTableStart(trimmed) && tableLines.length === 0) {
        inTable = true;
        tableLines.push(trimmed);
      } else if (inTable && isNumericPairLine(trimmed)) {
        tableLines.push(trimmed);
      } else if (inTable) {
        inTable = false;
        tableEnded = true;
        textAfter.push(trimmed);
      } else if (tableEnded) {
        textAfter.push(trimmed);
      } else {
        textBefore.push(trimmed);
      }
    }

    // Need header + at least 2 data rows for valid table
    const hasValidTable = tableLines.length >= 3;

    if (textBefore.length > 0) {
      blocks.push({ type: "text", value: textBefore.join(" ") });
    }
    if (hasValidTable) {
      blocks.push({ type: "table", value: tableLines.join("\n") });
    } else if (tableLines.length > 0) {
      // Not enough rows, treat as text
      blocks.push({ type: "text", value: tableLines.join(" ") });
    }
    if (textAfter.length > 0) {
      blocks.push({ type: "text", value: textAfter.join(" ") });
    }

    // If no table found and no lines split, push as text
    if (!hasValidTable && tableLines.length === 0 && textBefore.length === 0 && textAfter.length === 0) {
      blocks.push({ type: "text", value: part });
    }
  }

  return blocks;
}

// ─── Table Parsing & Rendering ────────────────────────────────────

function parseXYTable(text: string): { headers: string[]; rows: string[][] } | null {
  // Handle inline format: "x y 18 130 23 160"
  const tokens = text.trim().split(/\s+/);
  if (tokens.length < 6) return null;

  if (!/^x$/i.test(tokens[0]) || !/^y$/i.test(tokens[1])) return null;

  const headers = [tokens[0], tokens[1]];
  const values = tokens.slice(2);
  const rows: string[][] = [];

  for (let i = 0; i < values.length - 1; i += 2) {
    if (/^-?\d+(?:\.\d+)?$/.test(values[i]) && /^-?\d+(?:\.\d+)?$/.test(values[i + 1])) {
      rows.push([values[i], values[i + 1]]);
    }
  }

  if (rows.length < 2) return null;
  return { headers, rows };
}

const cellStyle: CSSProperties = {
  border: "1px solid hsl(var(--border))",
  padding: "8px 16px",
  textAlign: "center" as const,
};

function TableRenderer({ data, className }: { data: { headers: string[]; rows: string[][] }; className?: string }) {
  return (
    <table className={className} style={{ borderCollapse: "collapse", margin: "8px 0" }}>
      <thead>
        <tr>
          {data.headers.map((h, i) => (
            <th key={i} style={{ ...cellStyle, fontWeight: 700, background: "hsl(var(--muted))" }}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.rows.map((row, i) => (
          <tr key={i}>
            {row.map((cell, j) => (
              <td key={j} style={cellStyle}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ─── Math Rendering Pipeline ──────────────────────────────────────

const PIPELINE_CACHE_MAX = 1000;
const pipelineCache = new Map<string, string>();

function renderMathPipeline(input: string): string {
  if (!input) return "";
  const cached = pipelineCache.get(input);
  if (cached !== undefined) {
    pipelineCache.delete(input);
    pipelineCache.set(input, cached);
    return cached;
  }
  const blocks = parseMathBlocks(input);
  const html = blocks.map(renderMathBlock).join("");
  pipelineCache.set(input, html);
  if (pipelineCache.size > PIPELINE_CACHE_MAX) {
    const firstKey = pipelineCache.keys().next().value;
    if (firstKey !== undefined) pipelineCache.delete(firstKey);
  }
  return html;
}

// ─── Sanitize ─────────────────────────────────────────────────────

function sanitize(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&rsquo;/g, "\u2019")
    .replace(/&lsquo;/g, "\u2018")
    .replace(/&rdquo;/g, "\u201D")
    .replace(/&ldquo;/g, "\u201C")
    .replace(/&ndash;/g, "\u2013")
    .replace(/&mdash;/g, "\u2014")
    .replace(/&times;/g, "\u00D7")
    .replace(/&divide;/g, "\u00F7")
    .replace(/&plusmn;/g, "\u00B1")
    .replace(/&deg;/g, "\u00B0")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/[ \t]+/g, " ")
    .trim();
}

// ─── Hard Normalization ───────────────────────────────────────────

function hardNormalize(text: string): string {
  return text
    .replace(/\\\\\(/g, "\\(")
    .replace(/\\\\\)/g, "\\)")
    .replace(/\\\(\s*\\\$\s*(\d[\d,.]*)\s*\\\)/g, (_, num) => `$${num}`)
    .replace(/>\s*or\s*=/gi, "\\ge")
    .replace(/<\s*or\s*=/gi, "\\le")
    .replace(/(\d+)\s*degrees?/gi, "$1^\\circ");
}

// ─── Normalize math patterns (applied to text blocks only) ────────

function normalizeMath(text: string): string {
  let t = text;

  t = t.replace(/\\[(\[]\s*(\d+)\s*\^\{\\circ\}s?\s*\\[)\]]/g, (_, num) => `\\(${num}^{\\circ}\\)`);
  t = t.replace(/(°\s*F)\s*°\s*F/g, "$1");
  t = t.replace(/\(\s*circ\s*\)/gi, "");
  t = t.replace(/(\d+)\.\s*\\[(\[]\s*(\d+)\s*\^\{\\circ\}\s*(?:s\s*)?\\[)\]]/g, (_, whole, dec) => {
    return `\\(${whole}.${dec}^{\\circ}\\)`;
  });
  t = t.replace(/\(\s*°\s*F\s*\)/g, "°F");

  // Ordinals
  t = t.replace(/(?<!\$)(?<!\\[(\[])\b(\d+)(st|nd|rd|th)\b/gi, (_, num, suffix) => {
    return `\\(${num}^{\\text{${suffix.toLowerCase()}}}\\)`;
  });

  // Degree symbol
  t = t.replace(/(\d+)\s*°/g, (_, num) => `\\(${num}^{\\circ}\\)`);

  // Coordinates: "(3 comma 2)" → "(3, 2)"
  t = t.replace(/\((-?\d+)\s*comma\s*(-?\d+)\)/gi, "($1, $2)");

  // Verbal negatives
  t = t.replace(/negative\s+(\d+)/gi, "-$1");

  // y = f(x) style
  t = t.replace(/(?<!\$)(?<!\\[(\[])(?<![a-zA-Z])\b([a-zA-Z]\s*=\s*[a-zA-Z]\([a-zA-Z]\))/g, (_, expr) => {
    return `\\(${expr}\\)`;
  });

  // f(x) notation
  t = t.replace(/(?<!\$)(?<!\\[(\[])(?<![a-zA-Z])(f|g|h|p|q)\(([^)]{1,30})\)(?![^$]*\$)/g, (match, fn, arg) => {
    if (/[a-z0-9+\-*/^=\\]/.test(arg) && !/^[A-Z][a-z]+/.test(arg)) {
      return `\\(${fn}(${arg})\\)`;
    }
    return match;
  });

  // Implicit equations: "8x + 4y = 32"
  t = t.replace(/(?<!\$)(?<!\\[(\[])(?:^|(?<=\n)|(?<=:\s)|(?<=\.\s)|(?<=,\s)|(?<=\)\s))(-?\d*[a-zA-Z](?:\s*[+\-]\s*\d*[a-zA-Z])*\s*=\s*-?\d+(?:\.\d+)?)(?!\$)(?!\\[)\]])/gm, (match) => {
    if (/^[A-Z][a-z]{2,}/.test(match.trim())) return match;
    return `\\(${match.trim()}\\)`;
  });

  return t;
}

// ─── Parse math delimiters into blocks ────────────────────────────

type MathBlock =
  | { type: "text"; value: string }
  | { type: "math"; value: string; display: boolean };

function parseMathBlocks(text: string): MathBlock[] {
  const blocks: MathBlock[] = [];
  let remaining = text;

  const patterns: { regex: RegExp; display: boolean }[] = [
    { regex: /\\\[([\s\S]*?)\\\]/, display: true },
    { regex: /\$\$([\s\S]*?)\$\$/, display: true },
    { regex: /\\\(([^]*?)\\\)/, display: false },
    { regex: /(?<![\\$\d])\$(?!\d)(?![\d\s]*(?:[.,]\d|\b(?:dollar|USD|per|each|every|total|price|cost|worth|deposit|pay|earn|spend|save|budget|income|salary|wage|fee|tax|rent|bill|loan|debt|credit|cash|money|cent|penny|dime|nickel|quarter)\b))((?:[^$\\]|\\.)+?)\$/, display: false },
  ];

  while (remaining.length > 0) {
    let earliestMatch: { index: number; length: number; math: string; display: boolean } | null = null;

    for (const { regex, display } of patterns) {
      const m = remaining.match(regex);
      if (m && m.index !== undefined) {
        if (!earliestMatch || m.index < earliestMatch.index) {
          earliestMatch = { index: m.index, length: m[0].length, math: m[1], display };
        }
      }
    }

    if (!earliestMatch) {
      if (remaining) blocks.push({ type: "text", value: remaining });
      break;
    }

    if (earliestMatch.index > 0) {
      blocks.push({ type: "text", value: remaining.slice(0, earliestMatch.index) });
    }

    blocks.push({ type: "math", value: earliestMatch.math, display: earliestMatch.display });
    remaining = remaining.slice(earliestMatch.index + earliestMatch.length);
  }

  return blocks;
}

// ─── Render math blocks ───────────────────────────────────────────

function renderMathBlock(block: MathBlock): string {
  if (block.type === "text") {
    // Normalize text → may create new math delimiters
    const normalized = normalizeMath(block.value);
    const subBlocks = parseMathBlocks(normalized);
    if (subBlocks.length === 1 && subBlocks[0].type === "text") {
      return renderTextBlock(subBlocks[0].value);
    }
    return subBlocks.map(sb => {
      if (sb.type === "text") return renderTextBlock(sb.value);
      return renderKatex(sb.value.trim(), sb.display);
    }).join("");
  }
  // Math: minor fixes
  const normalizedMath = block.value.replace(/\^\\circ/g, "^{\\circ}").trim();
  return renderKatex(normalizedMath, block.display);
}

function renderTextBlock(text: string): string {
  let t = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  t = t.replace(
    /(?<!\\)\[([^\[\]]*(?:\\[a-zA-Z]+|[_^{}\\])[^\[\]]*)\]/g,
    (match, math) => {
      if (/\\[a-zA-Z]|[_^{}]/.test(math)) return renderKatex(math, true);
      return match;
    }
  );

  t = t.replace(
    /(?:^|\s)(-?\d*[a-zA-Z]\s*[+\-*/^=]\s*(?:\d*[a-zA-Z]|\d+)(?:\s*[+\-*/^=]\s*(?:\d*[a-zA-Z]|\d+))*)(?:\s|$|[.,;])/g,
    (match, expr) => {
      const trimmed = expr.trim();
      if (/^[A-Z][a-z]{2,}/.test(trimmed)) return match;
      if (trimmed.length < 3) return match;
      if (/[=+\-^]/.test(trimmed) && /[a-zA-Z]/.test(trimmed)) {
        return " " + renderKatex(trimmed, false) + " ";
      }
      return match;
    }
  );

  return t;
}

function renderKatex(math: string, displayMode: boolean): string {
  const cleaned = math.trim();
  if (!cleaned) return "";

  try {
    return katex.renderToString(cleaned, {
      displayMode,
      throwOnError: false,
      trust: (context: { command: string; url?: string }) =>
        context.command === "\\href" &&
        typeof context.url === "string" &&
        (context.url.startsWith("https://") || context.url.startsWith("http://")),
      strict: "ignore",
      macros: { "\\degree": "^{\\circ}" },
    });
  } catch {
    const escaped = cleaned.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return `<code style="font-family:KaTeX_Main,serif;color:inherit;background:transparent;padding:0 2px">${escaped}</code>`;
  }
}
