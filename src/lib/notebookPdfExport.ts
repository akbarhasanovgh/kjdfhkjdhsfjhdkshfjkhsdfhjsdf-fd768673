// Notebook → polished PDF export.
//
// Parses the notebook HTML and renders it as REAL, selectable text with
// jsPDF (no html-to-image rasterization). This avoids blank-text issues
// from offscreen capture and keeps the file small. The header carries a
// clean wordmark only — no logo image.

import { jsPDF } from "jspdf";

/* ─── helpers ─── */

function sanitizeFilename(s: string) {
  return (s || "daftar")
    .replace(/[\\/:*?"<>|]+/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function todayUz() {
  try {
    return new Date().toLocaleDateString("uz-UZ", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return new Date().toLocaleDateString();
  }
}

export function notebookHasContent(html: string): boolean {
  if (!html) return false;
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  const text = (tmp.textContent || "").replace(/\s+/g, "").trim();
  return text.length > 0;
}

/* ─── inline run model ─── */

type RGB = [number, number, number];

type Style = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color?: RGB;
};

type Run = { text: string; style: Style };

function parseColor(s: string | null | undefined): RGB | undefined {
  if (!s) return undefined;
  const v = s.trim();
  // #rgb / #rrggbb
  const hex = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgb = v.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (rgb) return [+rgb[1], +rgb[2], +rgb[3]];
  return undefined;
}

function inheritStyle(node: Element, parent: Style): Style {
  const tag = node.tagName.toLowerCase();
  let color = parent.color;
  // <font color="...">
  const fontColor = (node as HTMLElement).getAttribute?.("color");
  if (fontColor) color = parseColor(fontColor) || color;
  // inline style color
  const styleAttr = (node as HTMLElement).getAttribute?.("style");
  if (styleAttr) {
    const m = styleAttr.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
    if (m) color = parseColor(m[1]) || color;
  }
  return {
    bold: parent.bold || tag === "b" || tag === "strong",
    italic: parent.italic || tag === "i" || tag === "em",
    underline: parent.underline || tag === "u",
    color,
  };
}

function collectRuns(node: Node, style: Style, runs: Run[]) {
  if (node.nodeType === Node.TEXT_NODE) {
    const t = (node.textContent || "").replace(/\u00a0/g, " ");
    if (t) runs.push({ text: t, style });
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  if (tag === "br") {
    runs.push({ text: "\n", style });
    return;
  }
  const next = inheritStyle(el, style);
  el.childNodes.forEach((c) => collectRuns(c, next, runs));
}

const BLOCK_TAGS = new Set([
  "h1","h2","h3","h4","h5","h6","p","ul","ol","li","blockquote","hr","pre","div","section","article","details","summary","table","tr","figure",
]);

function isBlockElement(node: Node): boolean {
  if (node.nodeType !== Node.ELEMENT_NODE) return false;
  return BLOCK_TAGS.has((node as Element).tagName.toLowerCase());
}

function hasBlockDescendant(el: Element): boolean {
  for (const c of Array.from(el.childNodes)) {
    if (isBlockElement(c)) return true;
    if (c.nodeType === Node.ELEMENT_NODE && hasBlockDescendant(c as Element)) return true;
  }
  return false;
}

/* ─── chrome (header / footer) — no logo ─── */

function drawChrome(
  pdf: jsPDF,
  opts: {
    pageW: number;
    pageH: number;
    margin: number;
    title: string;
    pageNum: number;
    totalPages: number;
  }
) {
  const { pageW, pageH, margin, title, pageNum, totalPages } = opts;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.setTextColor(140);
  pdf.text("EDUPATH · DAFTAR", margin, margin - 14);

  pdf.setDrawColor(225);
  pdf.setLineWidth(0.4);
  pdf.line(margin, margin - 8, pageW - margin, margin - 8);

  // Footer
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(150);
  const safeTitle = title.length > 80 ? title.slice(0, 77) + "…" : title;
  pdf.text(safeTitle, margin, pageH - margin / 2);
  pdf.text(`${pageNum} / ${totalPages}`, pageW - margin, pageH - margin / 2, { align: "right" });
}

/* ─── notebook export ─── */

type BlockKind = "h1" | "h2" | "h3" | "p" | "li" | "blockquote" | "hr" | "pre";

type Block = {
  kind: BlockKind;
  runs: Run[];
  /** indent depth for nested lists */
  depth?: number;
  /** bullet for list items */
  bullet?: string;
};

function flattenBlocks(root: Element): Block[] {
  const blocks: Block[] = [];

  const baseStyle: Style = { bold: false, italic: false, underline: false };

  const pushInlineBlock = (kind: BlockKind, runs: Run[], depth = 0, bullet?: string) => {
    if (kind === "h1" || kind === "h2" || kind === "h3") {
      runs.forEach((r) => (r.style = { ...r.style, bold: true }));
    }
    while (runs.length && /^\s*$/.test(runs[0].text)) runs.shift();
    while (runs.length && /^\s*$/.test(runs[runs.length - 1].text)) runs.pop();
    if (runs.length > 0) blocks.push({ kind, runs, depth, bullet });
  };

  const pushFromInline = (kind: BlockKind, el: Element, depth = 0, bullet?: string) => {
    const runs: Run[] = [];
    el.childNodes.forEach((c) => collectRuns(c, baseStyle, runs));
    pushInlineBlock(kind, runs, depth, bullet);
  };

  const walkList = (listEl: Element, depth: number, ordered: boolean) => {
    let i = 1;
    Array.from(listEl.children).forEach((child) => {
      const t = child.tagName.toLowerCase();
      if (t === "li") {
        const bullet = ordered ? `${i}.` : "•";
        const inlineRuns: Run[] = [];
        Array.from(child.childNodes).forEach((c) => {
          if (c.nodeType === Node.ELEMENT_NODE) {
            const ct = (c as Element).tagName.toLowerCase();
            if (ct === "ul" || ct === "ol") return;
          }
          collectRuns(c, baseStyle, inlineRuns);
        });
        pushInlineBlock("li", inlineRuns, depth, bullet);
        i++;
        Array.from(child.children).forEach((sub) => {
          const st = sub.tagName.toLowerCase();
          if (st === "ul") walkList(sub, depth + 1, false);
          else if (st === "ol") walkList(sub, depth + 1, true);
        });
      } else if (t === "ul") {
        walkList(child, depth + 1, false);
      } else if (t === "ol") {
        walkList(child, depth + 1, true);
      }
    });
  };

  // Walk all child nodes (text + element). Loose inline content forms an
  // implicit paragraph that flushes when we hit a real block element.
  const walk = (el: Element) => {
    let inlineBuf: Run[] = [];
    const flushInline = () => {
      if (inlineBuf.length === 0) return;
      pushInlineBlock("p", inlineBuf);
      inlineBuf = [];
    };

    Array.from(el.childNodes).forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const t = (child.textContent || "").replace(/\u00a0/g, " ");
        if (t) inlineBuf.push({ text: t, style: baseStyle });
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) return;
      const elc = child as Element;
      const tag = elc.tagName.toLowerCase();

      switch (tag) {
        case "h1":
          flushInline(); pushFromInline("h1", elc); break;
        case "h2":
          flushInline(); pushFromInline("h2", elc); break;
        case "h3": case "h4": case "h5": case "h6":
          flushInline(); pushFromInline("h3", elc); break;
        case "p":
          flushInline(); pushFromInline("p", elc); break;
        case "blockquote":
          flushInline(); pushFromInline("blockquote", elc); break;
        case "hr":
          flushInline(); blocks.push({ kind: "hr", runs: [] }); break;
        case "pre":
          flushInline(); pushFromInline("pre", elc); break;
        case "ul":
          flushInline(); walkList(elc, 0, false); break;
        case "ol":
          flushInline(); walkList(elc, 0, true); break;
        case "br":
          inlineBuf.push({ text: "\n", style: baseStyle });
          break;
        case "details": {
          flushInline();
          const summary = elc.querySelector(":scope > summary");
          if (summary) {
            const runs: Run[] = [];
            summary.childNodes.forEach((c) => collectRuns(c, { ...baseStyle, bold: true }, runs));
            pushInlineBlock("p", runs);
          }
          const synthetic = document.createElement("div");
          Array.from(elc.childNodes).forEach((c) => {
            if (c.nodeType === Node.ELEMENT_NODE && (c as Element).tagName.toLowerCase() === "summary") return;
            synthetic.appendChild(c.cloneNode(true));
          });
          walk(synthetic);
          break;
        }
        case "div":
        case "section":
        case "article":
        case "figure": {
          if (hasBlockDescendant(elc)) {
            flushInline();
            walk(elc);
          } else {
            flushInline();
            pushFromInline("p", elc);
          }
          break;
        }
        default: {
          // Inline element (span, font, b, i, u, a, strong, em, etc.)
          collectRuns(elc, baseStyle, inlineBuf);
        }
      }
    });

    flushInline();
  };

  walk(root);

  if (blocks.length === 0) {
    const runs: Run[] = [];
    collectRuns(root, baseStyle, runs);
    if (runs.length) blocks.push({ kind: "p", runs });
  }

  return blocks;
}

function styleToFontStyle(s: Style): "normal" | "bold" | "italic" | "bolditalic" {
  if (s.bold && s.italic) return "bolditalic";
  if (s.bold) return "bold";
  if (s.italic) return "italic";
  return "normal";
}

export async function exportNotebookHtmlToPdf({
  html,
  title,
  subtitle,
}: {
  html: string;
  title: string;
  subtitle?: string;
}) {
  // Parse HTML
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="r">${html || ""}</div>`, "text/html");
  const root = doc.getElementById("r")!;

  const blocks = flattenBlocks(root);

  // Two-pass strategy: render once to /dev/null to count pages, then render
  // for real with totalPages known. We do one pass, layout positions on the
  // fly, and afterwards stamp page numbers.

  const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 56;
  const contentW = pageW - margin * 2;
  const bottomLimit = pageH - margin - 4;

  // Cover header (only on page 1)
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setTextColor(120);
  pdf.text("EDUPATH · DAFTAR", margin, margin);

  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(15);
  pdf.setFontSize(22);
  const titleLines = pdf.splitTextToSize(title || "Daftar", contentW);
  pdf.text(titleLines, margin, margin + 24);

  let y = margin + 24 + titleLines.length * 24 + 4;

  if (subtitle) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.setTextColor(90);
    const subLines = pdf.splitTextToSize(subtitle, contentW);
    pdf.text(subLines, margin, y);
    y += subLines.length * 14 + 2;
  }

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(150);
  pdf.text(todayUz(), margin, y);
  y += 14;

  pdf.setDrawColor(220);
  pdf.setLineWidth(0.6);
  pdf.line(margin, y + 6, pageW - margin, y + 6);
  y += 22;

  /* ─── block renderer ─── */

  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit) {
      pdf.addPage();
      y = margin;
    }
  };

  const renderRunsLine = (
    runs: Run[],
    opts: {
      fontSize: number;
      lineHeight: number;
      maxWidth: number;
      x: number;
      color?: [number, number, number];
    }
  ) => {
    pdf.setFontSize(opts.fontSize);
    if (opts.color) pdf.setTextColor(...opts.color);
    else pdf.setTextColor(20);

    // Tokenize each run into words while preserving spaces and explicit \n
    type Tok = { word: string; style: Style; newline?: boolean };
    const toks: Tok[] = [];
    runs.forEach((r) => {
      const parts = r.text.split(/(\n)/);
      parts.forEach((part) => {
        if (part === "\n") {
          toks.push({ word: "", style: r.style, newline: true });
        } else if (part.length) {
          // split by whitespace but keep them as tokens with trailing space
          const words = part.split(/(\s+)/);
          let buf = "";
          let bufStyle = r.style;
          for (const w of words) {
            if (!w) continue;
            if (/^\s+$/.test(w)) {
              buf += w;
            } else {
              if (buf) {
                toks.push({ word: buf, style: bufStyle });
                buf = "";
              }
              toks.push({ word: w, style: r.style });
              bufStyle = r.style;
            }
          }
          if (buf) toks.push({ word: buf, style: bufStyle });
        }
      });
    });

    // Greedy word-wrap
    let lineTokens: Tok[] = [];
    let lineWidth = 0;

    const flushLine = () => {
      ensureSpace(opts.lineHeight);
      let cx = opts.x;
      lineTokens.forEach((t) => {
        if (!t.word) return;
        pdf.setFont("helvetica", styleToFontStyle(t.style));
        const tcolor = t.style.color || opts.color || [20, 20, 20];
        pdf.setTextColor(tcolor[0], tcolor[1], tcolor[2]);
        pdf.text(t.word, cx, y);
        const w = pdf.getTextWidth(t.word);
        if (t.style.underline) {
          pdf.setDrawColor(tcolor[0], tcolor[1], tcolor[2]);
          pdf.setLineWidth(0.5);
          pdf.line(cx, y + 1.5, cx + w, y + 1.5);
        }
        cx += w;
      });
      y += opts.lineHeight;
      lineTokens = [];
      lineWidth = 0;
    };

    for (const t of toks) {
      if (t.newline) {
        flushLine();
        continue;
      }
      pdf.setFont("helvetica", styleToFontStyle(t.style));
      const w = pdf.getTextWidth(t.word);
      if (lineWidth + w > opts.maxWidth && lineTokens.length > 0) {
        // Trim trailing whitespace tokens before flushing
        while (lineTokens.length && /^\s+$/.test(lineTokens[lineTokens.length - 1].word)) {
          const last = lineTokens.pop()!;
          lineWidth -= pdf.getTextWidth(last.word);
        }
        flushLine();
        // Skip leading whitespace-only token at start of new line
        if (/^\s+$/.test(t.word)) continue;
      }
      lineTokens.push(t);
      lineWidth += w;
    }
    if (lineTokens.length) flushLine();
  };

  for (const b of blocks) {
    if (b.kind === "hr") {
      ensureSpace(20);
      pdf.setDrawColor(225);
      pdf.setLineWidth(0.5);
      pdf.line(margin, y + 4, pageW - margin, y + 4);
      y += 16;
      continue;
    }

    if (b.kind === "h1") {
      y += 8;
      renderRunsLine(b.runs, { fontSize: 18, lineHeight: 24, maxWidth: contentW, x: margin });
      y += 4;
      continue;
    }
    if (b.kind === "h2") {
      y += 6;
      renderRunsLine(b.runs, { fontSize: 15, lineHeight: 20, maxWidth: contentW, x: margin });
      y += 3;
      continue;
    }
    if (b.kind === "h3") {
      y += 4;
      renderRunsLine(b.runs, { fontSize: 13, lineHeight: 18, maxWidth: contentW, x: margin });
      y += 2;
      continue;
    }
    if (b.kind === "li") {
      const depth = b.depth || 0;
      const indent = 14 + depth * 14;
      const bullet = b.bullet || "•";
      ensureSpace(16);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);
      pdf.setTextColor(60);
      pdf.text(bullet, margin + indent - 12, y);
      renderRunsLine(b.runs, {
        fontSize: 11,
        lineHeight: 16,
        maxWidth: contentW - indent,
        x: margin + indent,
      });
      y += 2;
      continue;
    }
    if (b.kind === "blockquote") {
      const startY = y;
      const indent = 18;
      // Reserve space for left bar after we know how tall the block ends up
      const beforeY = y;
      renderRunsLine(b.runs, {
        fontSize: 11.5,
        lineHeight: 17,
        maxWidth: contentW - indent - 4,
        x: margin + indent,
        color: [60, 60, 60],
      });
      const endY = y;
      // Draw the bar after rendering text
      pdf.setDrawColor(91, 140, 255); // academic blue
      pdf.setLineWidth(2);
      pdf.line(margin + 2, beforeY - 8, margin + 2, endY - 4);
      y += 6;
      continue;
    }
    if (b.kind === "pre") {
      // Render with monospace-like spacing using courier
      const text = b.runs.map((r) => r.text).join("");
      const lines = text.split(/\n/);
      pdf.setFont("courier", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(20);
      const lh = 14;
      const blockPadX = 10;
      const blockPadY = 8;
      // Estimate height
      const wrapped: string[] = [];
      lines.forEach((ln) => {
        const ws = pdf.splitTextToSize(ln || " ", contentW - blockPadX * 2);
        wrapped.push(...ws);
      });
      const blockH = wrapped.length * lh + blockPadY * 2;
      ensureSpace(blockH + 6);
      pdf.setFillColor(243, 245, 248);
      pdf.roundedRect(margin, y, contentW, blockH, 6, 6, "F");
      let cy = y + blockPadY + 10;
      wrapped.forEach((ln) => {
        pdf.text(ln, margin + blockPadX, cy);
        cy += lh;
      });
      y += blockH + 8;
      continue;
    }
    // p (default)
    renderRunsLine(b.runs, { fontSize: 11.5, lineHeight: 17, maxWidth: contentW, x: margin });
    y += 6;
  }

  // Stamp footer (page x / y) after we know the total
  const totalPages = pdf.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    pdf.setPage(p);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(150);
    const safeTitle = (title || "Daftar").length > 80
      ? (title || "Daftar").slice(0, 77) + "…"
      : title || "Daftar";
    pdf.text(safeTitle, margin, pageH - margin / 2);
    pdf.text(`${p} / ${totalPages}`, pageW - margin, pageH - margin / 2, { align: "right" });
  }

  pdf.save(`${sanitizeFilename(title)}.pdf`);
}

// drawChrome kept for backwards-compat / future use
export { drawChrome };
