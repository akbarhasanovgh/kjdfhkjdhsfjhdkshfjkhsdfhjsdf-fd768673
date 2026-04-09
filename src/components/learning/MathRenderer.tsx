import { useMemo, CSSProperties } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

/**
 * Production-grade math rendering engine for CollegeBoard SAT questions.
 * Pipeline: Raw Input → Sanitize → Normalize → Parse Blocks → Render
 */

// ─── Public Components ────────────────────────────────────────────

export function MathRenderer({ text, className }: { text: string; className?: string }) {
  const result = useMemo(() => {
    if (!text) return { table: null, html: "" };
    const tableMatch = extractTable(text);
    if (tableMatch && isValidTable(tableMatch)) {
      const tableData = parseXYTable(tableMatch);
      const cleanText = text.replace(tableMatch, "").trim();
      const html = cleanText ? renderPipeline(cleanText) : "";
      return { table: tableData, html };
    }
    return { table: null, html: renderPipeline(text) };
  }, [text]);

  return (
    <span className={className}>
      {result.html && <span dangerouslySetInnerHTML={{ __html: result.html }} />}
      {result.table && <TableRenderer data={result.table} />}
    </span>
  );
}

// ─── Table Detection & Rendering ──────────────────────────────────

function extractTable(text: string): string | null {
  // Only match lines that start with "x y" header followed by numeric data
  const lines = text.split("\n");
  const tableLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    // Header line: "x y" or "x  y"
    if (/^x\s+y\s*$/i.test(trimmed) && tableLines.length === 0) {
      tableLines.push(trimmed);
      continue;
    }
    // Numeric row after header: "-2 5" or "3 -10"
    if (tableLines.length > 0 && /^-?\d+(?:\.\d+)?\s+-?\d+(?:\.\d+)?$/.test(trimmed)) {
      tableLines.push(trimmed);
      continue;
    }
    // If we started collecting but hit a non-matching line, stop
    if (tableLines.length > 0) break;
  }

  // Need header + at least 2 data rows
  if (tableLines.length < 3) return null;
  return tableLines.join("\n");
}

function isValidTable(text: string): boolean {
  const lines = text.trim().split("\n");
  if (lines.length < 3) return false;
  // First line must be header
  if (!/^x\s+y$/i.test(lines[0].trim())) return false;
  // Rest must be numeric pairs
  return lines.slice(1).every(l => /^-?\d+(?:\.\d+)?\s+-?\d+(?:\.\d+)?$/.test(l.trim()));
}

function parseXYTable(text: string): { headers: string[]; rows: string[][] } | null {
  const lines = text.trim().split("\n");
  if (lines.length < 3) return null;
  const headers = lines[0].trim().split(/\s+/);
  const rows: string[][] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].trim().split(/\s+/);
    if (cells.length === 2) {
      rows.push([cleanCell(cells[0]), cleanCell(cells[1])]);
    }
  }
  if (rows.length === 0) return null;
  return { headers, rows };
}

function cleanCell(cell: string): string {
  return cell.replace(/\\\(/g, "").replace(/\\\)/g, "").trim();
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

// ─── Pipeline ─────────────────────────────────────────────────────

function renderPipeline(input: string): string {
  if (!input) return "";
  const sanitized = sanitize(input);
  const hardNorm = hardNormalize(sanitized);
  // Parse blocks FIRST, then normalize only inside math blocks
  const blocks = parseBlocks(hardNorm);
  return blocks.map(renderBlock).join("");
}

// ─── Step 0: Hard Normalization ───────────────────────────────────

function hardNormalize(text: string): string {
  return text
    .replace(/\\\\\(/g, "\\(")
    .replace(/\\\\\)/g, "\\)")
    // Convert currency in LaTeX to plain text: \(\$35\) → $35, \(\$600\) → $600
    .replace(/\\\(\s*\\\$\s*(\d[\d,.]*)\s*\\\)/g, (_, num) => `$${num}`)
    .replace(/>\s*or\s*=/gi, "\\ge")
    .replace(/<\s*or\s*=/gi, "\\le")
    .replace(/(\d+)\s*degrees?/gi, "$1^\\circ");
}

// ─── Step 1: Sanitize ─────────────────────────────────────────────

function sanitize(text: string): string {
  return text
    // Decode all HTML entities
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
    // Strip ALL HTML tags, keep text content
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    // Normalize whitespace (but keep newlines)
    .replace(/[ \t]+/g, " ")
    .trim();
}

// ─── Step 2: Normalize math patterns ──────────────────────────────

function normalizeMath(text: string): string {
  let t = text;

  // ── Pre-cleanup: fix common CollegeBoard formatting artifacts ──

  // Fix broken degree patterns: \(0^{\circ}s → proper degree, strip stray 's'
  t = t.replace(/\\[(\[]\s*(\d+)\s*\^\{\\circ\}s?\s*\\[)\]]/g, (_, num) => `\\(${num}^{\\circ}\\)`);

  // Fix "°F°F" or "° F° F" duplication → single °F
  t = t.replace(/(°\s*F)\s*°\s*F/g, "$1");

  // Remove stray "(circ)" or "( circ )" text artifacts
  t = t.replace(/\(\s*circ\s*\)/gi, "");

  // Fix "55.\(0^{\circ}..." → merge number with degree: "55.0°..."
  // Pattern: number followed by .\( digit ^{\circ} \)
  t = t.replace(/(\d+)\.\s*\\[(\[]\s*(\d+)\s*\^\{\\circ\}\s*(?:s\s*)?\\[)\]]/g, (_, whole, dec) => {
    return `\\(${whole}.${dec}^{\\circ}\\)`;
  });

  // Fix "( ° F )" → °F
  t = t.replace(/\(\s*°\s*F\s*\)/g, "°F");

  // ── Ordinals ──
  t = t.replace(/(?<!\$)(?<!\\[(\[])\b(\d+)(st|nd|rd|th)\b/gi, (_, num, suffix) => {
    return `\\(${num}^{\\text{${suffix.toLowerCase()}}}\\)`;
  });

  // ── Degree symbol: 90° → rendered ──
  t = t.replace(/(\d+)\s*°/g, (_, num) => `\\(${num}^{\\circ}\\)`);

  // Normalize coordinate text: "(3 comma 2)" → "(3, 2)" including negatives
  t = t.replace(/\((-?\d+)\s*comma\s*(-?\d+)\)/gi, "($1, $2)");

  // Convert verbal negatives: "negative 5" → "-5"
  t = t.replace(/negative\s+(\d+)/gi, "-$1");

  // Wrap "y = f(x)" style implicit equations
  t = t.replace(/(?<!\$)(?<!\\[(\[])(?<![a-zA-Z])\b([a-zA-Z]\s*=\s*[a-zA-Z]\([a-zA-Z]\))/g, (_, expr) => {
    return `\\(${expr}\\)`;
  });

  // Fix "f(x)" style function notation that isn't in math mode
  t = t.replace(/(?<!\$)(?<!\\[(\[])(?<![a-zA-Z])(f|g|h|p|q)\(([^)]{1,30})\)(?![^$]*\$)/g, (match, fn, arg) => {
    if (/[a-z0-9+\-*/^=\\]/.test(arg) && !/^[A-Z][a-z]+/.test(arg)) {
      return `\\(${fn}(${arg})\\)`;
    }
    return match;
  });

  // Detect implicit math expressions (equations like "8x + 4y = 32")
  t = t.replace(/(?<!\$)(?<!\\[(\[])(?:^|(?<=\n)|(?<=:\s)|(?<=\.\s)|(?<=,\s)|(?<=\)\s))(-?\d*[a-zA-Z](?:\s*[+\-]\s*\d*[a-zA-Z])*\s*=\s*-?\d+(?:\.\d+)?)(?!\$)(?!\\[)\]])/gm, (match) => {
    if (/^[A-Z][a-z]{2,}/.test(match.trim())) return match;
    return `\\(${match.trim()}\\)`;
  });

  return t;
}

// ─── Step 3: Parse into structured blocks ─────────────────────────

type Block =
  | { type: "text"; value: string }
  | { type: "math"; value: string; display: boolean };

function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let remaining = text;

  // Order matters: process display math first, then inline
  const patterns: { regex: RegExp; display: boolean }[] = [
    // Display: \[...\]
    { regex: /\\\[([\s\S]*?)\\\]/, display: true },
    // Display: $$...$$
    { regex: /\$\$([\s\S]*?)\$\$/, display: true },
    // Inline: \(...\)
    { regex: /\\\(([^]*?)\\\)/, display: false },
    // Inline: $...$ (careful with currency)
    { regex: /(?<![\\$\d])\$(?!\d)(?![\d\s]*(?:[.,]\d|\b(?:dollar|USD|per|each|every|total|price|cost|worth|deposit|pay|earn|spend|save|budget|income|salary|wage|fee|tax|rent|bill|loan|debt|credit|cash|money|cent|penny|dime|nickel|quarter)\b))((?:[^$\\]|\\.)+?)\$/, display: false },
  ];

  while (remaining.length > 0) {
    let earliestMatch: { index: number; length: number; math: string; display: boolean } | null = null;

    for (const { regex, display } of patterns) {
      const m = remaining.match(regex);
      if (m && m.index !== undefined) {
        if (!earliestMatch || m.index < earliestMatch.index) {
          earliestMatch = {
            index: m.index,
            length: m[0].length,
            math: m[1],
            display,
          };
        }
      }
    }

    if (!earliestMatch) {
      // No more math — rest is text
      if (remaining) blocks.push({ type: "text", value: remaining });
      break;
    }

    // Text before the math
    if (earliestMatch.index > 0) {
      blocks.push({ type: "text", value: remaining.slice(0, earliestMatch.index) });
    }

    blocks.push({ type: "math", value: earliestMatch.math, display: earliestMatch.display });
    remaining = remaining.slice(earliestMatch.index + earliestMatch.length);
  }

  return blocks;
}

// ─── Step 4: Render blocks ────────────────────────────────────────

function renderBlock(block: Block): string {
  if (block.type === "text") {
    // Apply smart normalization only to text blocks (implicit math detection)
    const normalized = normalizeMath(block.value);
    // Re-parse in case normalization created new math delimiters
    const subBlocks = parseBlocks(normalized);
    if (subBlocks.length === 1 && subBlocks[0].type === "text") {
      return renderTextBlock(subBlocks[0].value);
    }
    return subBlocks.map(sb => {
      if (sb.type === "text") return renderTextBlock(sb.value);
      return renderKatex(sb.value.trim(), sb.display);
    }).join("");
  }
  // Math blocks: normalize only the math content (fix ^\\circ etc.)
  const normalizedMath = block.value
    .replace(/\^\\circ/g, "^{\\circ}")
    .trim();
  return renderKatex(normalizedMath, block.display);
}

function renderTextBlock(text: string): string {
  // Markdown bold
  let t = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  // Markdown italic
  t = t.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  // Handle bare [ math ] blocks that look like LaTeX
  t = t.replace(
    /(?<!\\)\[([^\[\]]*(?:\\[a-zA-Z]+|[_^{}\\])[^\[\]]*)\]/g,
    (match, math) => {
      if (/\\[a-zA-Z]|[_^{}]/.test(math)) {
        return renderKatex(math, true);
      }
      return match;
    }
  );

  // Smart implicit math: if a text segment contains variables with operators/equals, render as math
  t = t.replace(
    /(?:^|\s)(-?\d*[a-zA-Z]\s*[+\-*/^=]\s*(?:\d*[a-zA-Z]|\d+)(?:\s*[+\-*/^=]\s*(?:\d*[a-zA-Z]|\d+))*)(?:\s|$|[.,;])/g,
    (match, expr) => {
      const trimmed = expr.trim();
      // Skip if looks like English words
      if (/^[A-Z][a-z]{2,}/.test(trimmed)) return match;
      // Skip very short or ambiguous
      if (trimmed.length < 3) return match;
      // Must have at least one operator and one letter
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
      trust: true,
      strict: "ignore",
      // Enable more commands
      macros: {
        "\\degree": "^{\\circ}",
      },
    });
  } catch {
    // Fallback: show math in a styled code-like span, never broken HTML
    const escaped = cleaned
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return `<code style="font-family:KaTeX_Main,serif;color:inherit;background:transparent;padding:0 2px">${escaped}</code>`;
  }
}
