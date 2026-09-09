/**
 * Layout-aware PDF text extraction.
 *
 * pdf.js hands back positioned text fragments, not readable prose. Naively
 * joining them produces the unreadable soup we had before. Here we rebuild
 * lines from y-positions, then paragraphs from vertical gaps, fix hyphenated
 * line breaks and detect headings from font size.
 */

export type ExtractedBlock = { type: "heading" | "text"; content: string };

let pdfjsLib: typeof import("pdfjs-dist") | null = null;

export async function getPdfjs() {
  if (!pdfjsLib) {
    pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
  }
  return pdfjsLib;
}

type Line = { text: string; y: number; x: number; size: number };

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/** Rebuilds visual lines out of positioned text fragments. */
function buildLines(items: { str: string; transform: number[]; height: number }[]): Line[] {
  const lines: Line[] = [];

  for (const item of items) {
    const text = item.str;
    if (!text || !text.trim()) continue;

    const x = item.transform[4];
    const y = item.transform[5];
    const size = item.height || 10;
    const last = lines[lines.length - 1];

    // Same visual line when baselines are within a fraction of the glyph height.
    if (last && Math.abs(last.y - y) < Math.max(2, size * 0.5)) {
      const needsSpace = !/\s$/.test(last.text) && !/^[\s,.;:!?)\]]/.test(text);
      last.text += (needsSpace ? " " : "") + text;
      last.size = Math.max(last.size, size);
    } else {
      lines.push({ text, y, x, size });
    }
  }

  return lines.map((l) => ({ ...l, text: l.text.replace(/\s{2,}/g, " ").trim() })).filter((l) => l.text);
}

/** True for running headers, footers and bare page numbers. */
function isNoise(text: string): boolean {
  if (text.length <= 3 && /^[\d\s.·|-]+$/.test(text)) return true;
  if (/^(page|sahifa|стр\.?)\s*\d+/i.test(text)) return true;
  return false;
}

function linesToBlocks(lines: Line[]): ExtractedBlock[] {
  const clean = lines.filter((l) => !isNoise(l.text));
  if (!clean.length) return [];

  const bodySize = median(clean.map((l) => l.size));
  const leftEdge = Math.min(...clean.map((l) => l.x));
  const gaps: number[] = [];
  for (let i = 1; i < clean.length; i++) gaps.push(Math.abs(clean[i - 1].y - clean[i].y));
  const lineGap = median(gaps) || bodySize * 1.2;

  const blocks: ExtractedBlock[] = [];
  let buffer = "";

  const flush = () => {
    const text = buffer.replace(/\s{2,}/g, " ").trim();
    if (text.length > 1) blocks.push({ type: "text", content: text });
    buffer = "";
  };

  for (let i = 0; i < clean.length; i++) {
    const line = clean[i];
    const prev = clean[i - 1];

    // A visibly larger, short line is a heading.
    const isHeading = line.size > bodySize * 1.18 && line.text.length < 90;
    if (isHeading) {
      flush();
      blocks.push({ type: "heading", content: line.text.replace(/\s{2,}/g, " ").trim() });
      continue;
    }

    if (prev) {
      const gap = Math.abs(prev.y - line.y);
      const indented = line.x > leftEdge + bodySize * 1.2;
      const prevEnded = /[.!?:»”"]$/.test(prev.text);
      const startsNew = /^[•▪–—-]\s|^\d+[.)]\s/.test(line.text);
      // New paragraph on a wide vertical gap, an indent after a finished
      // sentence, or a bullet/number start.
      if (gap > lineGap * 1.45 || startsNew || (indented && prevEnded)) flush();
    }

    if (buffer) {
      if (/[-‐‑–]$/.test(buffer) && /^[a-zа-яo'g'‘’]/i.test(line.text)) {
        buffer = buffer.replace(/[-‐‑–]$/, "") + line.text; // hyphenated word split across lines
      } else {
        buffer += " " + line.text;
      }
    } else {
      buffer = line.text;
    }
  }
  flush();

  // Merge very short orphan paragraphs into the previous one.
  const merged: ExtractedBlock[] = [];
  for (const block of blocks) {
    const last = merged[merged.length - 1];
    if (
      last &&
      last.type === "text" &&
      block.type === "text" &&
      block.content.length < 40 &&
      !/[.!?:]$/.test(last.content)
    ) {
      last.content += " " + block.content;
    } else {
      merged.push(block);
    }
  }

  return merged;
}

export interface PdfExtractResult {
  pages: ExtractedBlock[][];
  pageCount: number;
  truncated: boolean;
}

export async function extractPdf(
  file: File,
  onProgress?: (page: number, total: number) => void,
  maxPages = 80,
): Promise<PdfExtractResult> {
  const pdfjs = await getPdfjs();
  const buf = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buf }).promise;
  const total = Math.min(pdf.numPages, maxPages);
  const pages: ExtractedBlock[][] = [];

  for (let p = 1; p <= total; p++) {
    onProgress?.(p, total);
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items = content.items.filter((it) => "str" in it) as unknown as {
      str: string;
      transform: number[];
      height: number;
    }[];
    const blocks = linesToBlocks(buildLines(items));
    if (blocks.length) pages.push(blocks);
  }

  return { pages, pageCount: pdf.numPages, truncated: pdf.numPages > maxPages };
}
