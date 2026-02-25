/**
 * Robust content processing pipeline for College Board API data.
 * Flow: ingest → detect → normalize → sanitize → render-ready HTML
 */
import DOMPurify from "dompurify";

// ─── 1. Detect ───

export type ContentType =
  | "plain_text"
  | "html_fragment"
  | "encoded_html"
  | "mathml"
  | "mixed"
  | "unknown";

/**
 * Detect the content type of raw input from CB API.
 * Handles string, array, or object inputs.
 */
export function detectContentType(input: unknown): ContentType {
  if (input == null) return "unknown";

  // Arrays: join elements and detect
  if (Array.isArray(input)) {
    const joined = input
      .map((item) => (typeof item === "string" ? item : JSON.stringify(item)))
      .join(" ");
    return detectContentType(joined);
  }

  // Objects: extract text-like fields
  if (typeof input === "object") {
    const obj = input as Record<string, unknown>;
    const textFields = ["text", "content", "stem", "stimulus", "value", "html"];
    for (const key of textFields) {
      if (typeof obj[key] === "string") return detectContentType(obj[key]);
    }
    return "unknown";
  }

  if (typeof input !== "string") return "unknown";
  const str = input as string;
  if (str.trim().length === 0) return "plain_text";

  const hasMathML = /<math[\s>]/i.test(str);
  const hasHtmlTags = /<[a-z][a-z0-9]*[\s>]/i.test(str);
  const hasEncodedTags = /&lt;\s*[a-z]/i.test(str) || /&#60;\s*[a-z]/i.test(str);
  const hasDoubleEncoded = /&amp;lt;/i.test(str) || /&amp;#/i.test(str);
  const hasEntities = /&[a-zA-Z]+;/.test(str) || /&#\d+;/.test(str);

  if (hasMathML) return "mathml";
  if (hasDoubleEncoded) return "encoded_html";
  if (hasEncodedTags) return "encoded_html";
  if (hasHtmlTags && hasEntities) return "mixed";
  if (hasHtmlTags) return "html_fragment";
  if (hasEntities) return "encoded_html";
  return "plain_text";
}

// ─── 2. Normalize ───

export interface NormalizedContent {
  html: string;
  text: string;
  warnings: string[];
}

/** Decode HTML entities (including double-encoded) */
function decodeEntities(input: string): string {
  let result = input;
  // Double-encoded first: &amp;lt; → &lt; → <
  let prev = "";
  let maxPasses = 3;
  while (result !== prev && maxPasses-- > 0) {
    prev = result;
    result = result
      .replace(/&amp;/g, "&")
      .replace(/&amp;/g, "&"); // second pass for triple-encoding
  }
  // Now decode standard entities via DOM
  try {
    const doc = new DOMParser().parseFromString(result, "text/html");
    // Only use textContent if input had ONLY entities (no real tags)
    // Otherwise keep as-is for tag-aware processing later
    if (!/<[a-z][a-z0-9]*[\s>]/i.test(result)) {
      result = doc.body.textContent || result;
    } else {
      result = doc.body.innerHTML;
    }
  } catch {
    // Fallback manual decode
    result = result
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&nbsp;/g, " ")
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
  }
  return result;
}

/** Fix common broken HTML (unclosed tags) safely */
function fixBrokenHtml(html: string): string {
  // Use DOMParser to auto-fix unclosed tags
  try {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return doc.body.innerHTML;
  } catch {
    return html;
  }
}

/** Convert plain text to minimal HTML */
function plainTextToHtml(text: string): string {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const paragraphs = escaped.split(/\n{2,}/);
  if (paragraphs.length <= 1) {
    return escaped.replace(/\n/g, "<br>");
  }
  return paragraphs.map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
}

/** Extract plain text from HTML string */
function htmlToText(html: string): string {
  try {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return doc.body.textContent || "";
  } catch {
    return html.replace(/<[^>]*>/g, "");
  }
}

/** Coerce any input shape into a string */
function inputToString(input: unknown): string {
  if (typeof input === "string") return input;
  if (input == null) return "";
  if (Array.isArray(input)) {
    return input
      .map((item) => (typeof item === "string" ? item : JSON.stringify(item)))
      .join("\n");
  }
  if (typeof input === "object") {
    const obj = input as Record<string, unknown>;
    const textFields = ["text", "content", "stem", "stimulus", "value", "html"];
    for (const key of textFields) {
      if (typeof obj[key] === "string") return obj[key] as string;
    }
    return JSON.stringify(input);
  }
  return String(input);
}

/**
 * Normalize raw CB API content into clean { html, text, warnings }.
 */
export function normalizeContent(input: unknown): NormalizedContent {
  const warnings: string[] = [];
  let raw = inputToString(input);

  if (!raw.trim()) {
    return { html: "", text: "", warnings: ["Empty input"] };
  }

  // Normalize line endings
  raw = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  const contentType = detectContentType(raw);

  let html: string;

  switch (contentType) {
    case "encoded_html":
      html = decodeEntities(raw);
      // After decoding, it may now contain tags — fix them
      if (/<[a-z]/i.test(html)) {
        html = fixBrokenHtml(html);
      } else {
        html = plainTextToHtml(html);
      }
      break;

    case "html_fragment":
    case "mixed":
    case "mathml":
      html = fixBrokenHtml(raw);
      break;

    case "plain_text":
      html = plainTextToHtml(raw);
      break;

    default:
      warnings.push(`Unrecognized content type for input: ${raw.slice(0, 80)}...`);
      html = plainTextToHtml(raw);
      break;
  }

  const text = htmlToText(html);

  return { html, text, warnings };
}

// ─── 3. Sanitize ───

const ALLOWED_TAGS = [
  "p", "br", "b", "strong", "i", "em", "u", "sup", "sub",
  "ul", "ol", "li",
  "table", "thead", "tbody", "tr", "td", "th",
  "img", "a", "span", "div", "code", "pre",
  // MathML tags — needed for KaTeX / math rendering
  "math", "mn", "mo", "mi", "ms", "mtext", "mrow", "mfrac",
  "msup", "msub", "msqrt", "mroot", "mover", "munder",
  "mtable", "mtr", "mtd", "mspace", "mpadded", "menclose",
  // SVG basics for charts/graphs
  "svg", "g", "path", "rect", "circle", "line", "polyline",
  "polygon", "text", "tspan", "defs", "use", "clippath",
  "lineargradient", "radialgradient", "stop", "title", "desc",
];

const ALLOWED_ATTR = [
  // HTML
  "href", "target", "rel", "src", "alt", "class", "id",
  "colspan", "rowspan", "scope",
  // MathML
  "alttext", "display", "mathvariant", "stretchy", "fence",
  "separator", "lspace", "rspace", "accent", "accentunder",
  // SVG
  "viewbox", "width", "height", "d", "fill", "stroke",
  "stroke-width", "stroke-linecap", "stroke-linejoin",
  "transform", "x", "y", "x1", "y1", "x2", "y2",
  "cx", "cy", "r", "rx", "ry", "points",
  "font-size", "font-family", "text-anchor", "dominant-baseline",
  "opacity", "clip-path", "offset", "stop-color", "stop-opacity",
  "gradientunits", "gradienttransform", "xmlns",
];

/**
 * Sanitize HTML using DOMPurify.
 * Only allows safe tags/attributes. Blocks scripts, inline events, etc.
 */
export function sanitizeHtml(html: string): string {
  if (!html) return "";

  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ADD_ATTR: ["target"],
    FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "input", "textarea", "select"],
    FORBID_ATTR: [
      "onerror", "onload", "onclick", "onmouseover", "onfocus", "onblur",
      "onsubmit", "onchange", "oninput", "onkeydown", "onkeyup", "onkeypress",
    ],
  });
}

// ─── 4. Full pipeline ───

export interface ProcessedContent {
  safeHtml: string;
  plainText: string;
  warnings: string[];
  contentType: ContentType;
  isEmpty: boolean;
}

/**
 * Full pipeline: detect → normalize → sanitize.
 * Returns safe HTML ready for rendering + plain text fallback.
 */
export function processContent(input: unknown): ProcessedContent {
  const contentType = detectContentType(input);
  const normalized = normalizeContent(input);
  const safeHtml = sanitizeHtml(normalized.html);

  // Debug logging for unrecognized content
  if (normalized.warnings.length > 0 && import.meta.env.DEV) {
    console.warn("[ContentPipeline] Warnings:", normalized.warnings, "\nRaw input:", input);
  }

  return {
    safeHtml,
    plainText: normalized.text,
    warnings: normalized.warnings,
    contentType,
    isEmpty: !normalized.text.trim(),
  };
}
