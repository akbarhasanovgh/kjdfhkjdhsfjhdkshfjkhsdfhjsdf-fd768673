import { useQuery } from "@tanstack/react-query";
import { useState, useCallback, useRef } from "react";
import type { NormalizedQuestion } from "./usePineSAT";

// CB lookup response types
export interface CBSkill {
  text: string;
  id: string;
}

export interface CBDomain {
  text: string;
  id: string;
  primaryClassCd: string;
  skill: CBSkill[];
}

export interface CBLookupData {
  lookupData: {
    assessment: { text: string; id: string }[];
    test: { text: string; id: string }[];
    domain: {
      "R&W": CBDomain[];
      Math: CBDomain[];
    };
    difficulty: { text: string; id: string }[];
  };
}

// CB question list item (from get-questions)
interface CBQuestionListItem {
  external_id: string;
  ibn?: string;
  difficulty?: string; // "E", "M", "H"
  skill_cd?: string;
  skill_desc?: string;
  primary_class_cd_desc?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

// CB question detail (from get-question / batch-details)
interface CBQuestionDetail {
  type?: string;
  stem?: string;
  stimulus?: string;
  answerOptions?: { id: string; content: string }[];
  correct_answer?: string[];
  rationale?: string;
  keys?: (string | { id: string })[];
  external_id?: string;
  id?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

// ─── Smart HTML → clean text conversion ───

/** Extract all <svg>...</svg> blocks from HTML, return [cleanedHtml, svgHtml] */
function extractSvg(html: string): [string, string] {
  const svgRegex = /<svg[\s\S]*?<\/svg>/gi;
  const svgs: string[] = [];
  const cleaned = html.replace(svgRegex, (match) => {
    svgs.push(match);
    return "";
  });
  return [cleaned, svgs.join("\n")];
}

/** Strip <style> tags and inline style attributes */
function stripStyleTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/\s*style="[^"]*"/gi, "");
}

/**
 * Convert CB MathML alttext to clean math notation.
 * CB uses verbose English like "upper P left parenthesis t right parenthesis Superscript t"
 * We convert to: P(t)^t
 */
function convertAltText(alt: string): string {
  let t = alt;

  // Fractions: "StartFraction x Over y EndFraction" → "(x/y)"
  t = t.replace(/StartFraction\s*([\s\S]*?)\s*Over\s*([\s\S]*?)\s*EndFraction/gi, 
    (_, num, den) => `(${num.trim()}/${den.trim()})`);

  // Roots: "StartRoot x EndRoot" → "√(x)"
  t = t.replace(/StartRoot\s*([\s\S]*?)\s*EndRoot/gi, (_, inner) => `√(${inner.trim()})`);

  // Absolute value: "StartAbsoluteValue x EndAbsoluteValue" → "|x|"
  t = t.replace(/StartAbsoluteValue\s*([\s\S]*?)\s*EndAbsoluteValue/gi, (_, inner) => `|${inner.trim()}|`);

  // Superscript: "Superscript x Baseline" or "Superscript x" → "^(x)"
  t = t.replace(/\s*Superscript\s+([\w\d.+\-*/() ]+?)\s*(?:Baseline|$)/gi, (_, exp) => `^(${exp.trim()})`);
  t = t.replace(/\s*Superscript\s+(\S+)/gi, (_, exp) => `^(${exp.trim()})`);

  // Subscript: "Subscript x Baseline" or "Subscript x" → "_(x)"
  t = t.replace(/\s*Subscript\s+([\w\d.+\-*/() ]+?)\s*(?:Baseline|$)/gi, (_, sub) => `_(${sub.trim()})`);
  t = t.replace(/\s*Subscript\s+(\S+)/gi, (_, sub) => `_(${sub.trim()})`);

  // Remove leftover "Baseline"
  t = t.replace(/\s*Baseline\b/gi, "");

  // Parentheses
  t = t.replace(/left[- ]parenthesis/gi, "(");
  t = t.replace(/right[- ]parenthesis/gi, ")");
  t = t.replace(/open[- ]parenthesis/gi, "(");
  t = t.replace(/close[- ]parenthesis/gi, ")");

  // Brackets
  t = t.replace(/left[- ]bracket/gi, "[");
  t = t.replace(/right[- ]bracket/gi, "]");
  t = t.replace(/left[- ]brace/gi, "{");
  t = t.replace(/right[- ]brace/gi, "}");

  // "upper X" → "X" (uppercase variable names)
  t = t.replace(/\bupper\s+([A-Za-z])/gi, (_, letter) => letter.toUpperCase());

  // "lower X" → "x"
  t = t.replace(/\blower\s+([A-Za-z])/gi, (_, letter) => letter.toLowerCase());

  // Dollar sign
  t = t.replace(/dollar\s*sign/gi, "$");

  // Operators
  t = t.replace(/\bis approximately equal to\b/gi, "≈");
  t = t.replace(/\bis equal to\b/gi, "=");
  t = t.replace(/\bis not equal to\b/gi, "≠");
  t = t.replace(/\bis less than or equal to\b/gi, "≤");
  t = t.replace(/\bis greater than or equal to\b/gi, "≥");
  t = t.replace(/\bless-than-or-equal-to\b/gi, "≤");
  t = t.replace(/\bgreater-than-or-equal-to\b/gi, "≥");
  t = t.replace(/\bis less than\b/gi, "<");
  t = t.replace(/\bis greater than\b/gi, ">");
  t = t.replace(/\bless than\b/gi, "<");
  t = t.replace(/\bgreater than\b/gi, ">");
  t = t.replace(/\bequals\b/gi, "=");
  t = t.replace(/\bplus\b/gi, "+");
  t = t.replace(/\bminus\b/gi, "−");
  t = t.replace(/\btimes\b/gi, "×");
  t = t.replace(/\bdivided by\b/gi, "÷");
  t = t.replace(/\bnegative\s/gi, "-");

  // Powers
  t = t.replace(/\bsquared\b/gi, "²");
  t = t.replace(/\bcubed\b/gi, "³");
  t = t.replace(/\bsquare root of\s*/gi, "√");

  // Special values
  t = t.replace(/\bpi\b/gi, "π");
  t = t.replace(/\bdegrees\b/gi, "°");
  t = t.replace(/\bpercent\b/gi, "%");
  t = t.replace(/\binfinity\b/gi, "∞");

  // Fractions as words
  t = t.replace(/\bone half\b/gi, "½");
  t = t.replace(/\bone third\b/gi, "⅓");
  t = t.replace(/\bone fourth\b/gi, "¼");
  t = t.replace(/\bthree fourths\b/gi, "¾");

  // "x comma y" → "x, y"
  t = t.replace(/\bcomma\b/gi, ",");

  // "the quantity" → just space
  t = t.replace(/\bthe quantity\b/gi, "");

  // "period" at end
  t = t.replace(/\bperiod\b/gi, ".");

  // Clean up multiple spaces
  t = t.replace(/\s{2,}/g, " ").trim();

  // Clean up spacing around math symbols
  t = t.replace(/\(\s+/g, "(");
  t = t.replace(/\s+\)/g, ")");
  t = t.replace(/\^\(\s*(\w)\s*\)/g, "^$1"); // ^(t) → ^t for single char

  return t;
}

function mathmlToLatex(html: string): string {
  // Replace <math alttext="...">...</math> with converted alttext
  return html.replace(/<math[^>]*alttext="([^"]*)"[^>]*>[\s\S]*?<\/math>/gi, (_, alt) => {
    return convertAltText(alt);
  });
}

/**
 * Handle <math> tags that have NO alttext — extract text content from MathML nodes.
 */
function mathmlFallback(html: string): string {
  return html.replace(/<math[^>]*>[\s\S]*?<\/math>/gi, (mathBlock) => {
    let text = mathBlock
      .replace(/<mfrac>/gi, "(")
      .replace(/<\/mfrac>/gi, ")")
      .replace(/<msup>/gi, "")
      .replace(/<\/msup>/gi, "")
      .replace(/<msqrt>/gi, "√(")
      .replace(/<\/msqrt>/gi, ")")
      .replace(/<mrow>/gi, "")
      .replace(/<\/mrow>/gi, "")
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim();
    return text;
  });
}

/**
 * Remove <img> tags but use their alt text if meaningful.
 * Removes image description noise like "(3 comma 2)" which is
 * really just "3, 2" for screen readers.
 */
function handleImgTags(html: string): string {
  return html.replace(/<img[^>]*>/gi, (imgTag) => {
    // Don't include alt text — it creates noise like "(3 comma 2)"
    // The actual visual is in SVG which we extract separately
    return "";
  });
}

/** Convert HTML <table> to readable plain text */
function tableToText(html: string): string {
  if (!/<table/i.test(html)) return html;

  return html.replace(/<table[\s\S]*?<\/table>/gi, (tableHtml) => {
    const rows: string[][] = [];
    const rowMatches = tableHtml.match(/<tr[\s\S]*?<\/tr>/gi) || [];
    for (const row of rowMatches) {
      const cells: string[] = [];
      const cellMatches = row.match(/<t[dh][\s\S]*?<\/t[dh]>/gi) || [];
      for (const cell of cellMatches) {
        // Process MathML inside cells first
        let cellHtml = mathmlToLatex(cell);
        cellHtml = mathmlFallback(cellHtml);
        const text = cellHtml.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
        cells.push(text);
      }
      if (cells.length > 0) rows.push(cells);
    }
    if (rows.length === 0) return "";
    
    const colWidths = rows[0].map((_, colIdx) =>
      Math.max(...rows.map((r) => (r[colIdx] || "").length))
    );
    return "\n" + rows
      .map((row) =>
        row.map((cell, i) => cell.padEnd(colWidths[i] || 0)).join("  |  ")
      )
      .join("\n") + "\n";
  });
}

/**
 * Smart HTML cleaner for College Board content.
 * - Converts MathML to readable math text
 * - Preserves LaTeX delimiters
 * - Converts tables to readable text
 * - Strips SVGs (handled separately)
 * - Removes img tags (visuals handled by SVG extraction)
 * - Decodes all HTML entities
 */
function cleanCBHtml(html: string): string {
  if (!html) return "";

  let text = stripStyleTags(html);
  text = text.replace(/<svg[\s\S]*?<\/svg>/gi, "");

  // Convert MathML to readable text BEFORE stripping HTML tags
  text = mathmlToLatex(text);
  text = mathmlFallback(text);

  // Remove img tags (visuals come from SVG extraction)
  text = handleImgTags(text);

  // Convert tables
  text = tableToText(text);

  // Protect LaTeX delimiters
  const latexPlaceholders: string[] = [];
  text = text.replace(/\\\([\s\S]*?\\\)/g, (m) => {
    latexPlaceholders.push(m);
    return `%%LATEX${latexPlaceholders.length - 1}%%`;
  });
  text = text.replace(/\\\[[\s\S]*?\\\]/g, (m) => {
    latexPlaceholders.push(m);
    return `%%LATEX${latexPlaceholders.length - 1}%%`;
  });
  text = text.replace(/\$\$[\s\S]*?\$\$/g, (m) => {
    latexPlaceholders.push(m);
    return `%%LATEX${latexPlaceholders.length - 1}%%`;
  });
  text = text.replace(/(?<![\\$\d])\$(?!\d)((?:[^$\\]|\\.)+?)\$/g, (m) => {
    latexPlaceholders.push(m);
    return `%%LATEX${latexPlaceholders.length - 1}%%`;
  });

  // Convert HTML breaks to newlines
  text = text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
    .replace(/<\/div>\s*<div[^>]*>/gi, "\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ");

  // Decode entities via DOMParser
  try {
    const doc = new DOMParser().parseFromString(text, "text/html");
    text = doc.body.textContent || "";
  } catch {
    text = text
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&ldquo;/g, "\u201C")
      .replace(/&rdquo;/g, "\u201D")
      .replace(/&lsquo;/g, "\u2018")
      .replace(/&rsquo;/g, "\u2019")
      .replace(/&mdash;/g, "\u2014")
      .replace(/&ndash;/g, "\u2013")
      .replace(/&deg;/g, "°")
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
      .replace(/&[a-zA-Z]+;/g, "");
  }

  // Restore LaTeX
  for (let i = 0; i < latexPlaceholders.length; i++) {
    text = text.replace(`%%LATEX${i}%%`, latexPlaceholders[i]);
  }

  // Clean up excessive whitespace
  return text.replace(/\n{3,}/g, "\n\n").replace(/  +/g, " ").trim();
}

/**
 * Clean CB answer options — same MathML handling but lighter.
 */
function cleanCBOption(html: string): string {
  if (!html) return "";
  
  let text = stripStyleTags(html);
  text = text.replace(/<svg[\s\S]*?<\/svg>/gi, "");

  // Convert MathML first
  text = mathmlToLatex(text);
  text = mathmlFallback(text);
  text = handleImgTags(text);

  // Protect LaTeX
  const latexPlaceholders: string[] = [];
  text = text.replace(/\\\([\s\S]*?\\\)/g, (m) => {
    latexPlaceholders.push(m);
    return `%%LATEX${latexPlaceholders.length - 1}%%`;
  });
  text = text.replace(/\\\[[\s\S]*?\\\]/g, (m) => {
    latexPlaceholders.push(m);
    return `%%LATEX${latexPlaceholders.length - 1}%%`;
  });
  text = text.replace(/\$\$[\s\S]*?\$\$/g, (m) => {
    latexPlaceholders.push(m);
    return `%%LATEX${latexPlaceholders.length - 1}%%`;
  });
  text = text.replace(/(?<![\\$\d])\$(?!\d)((?:[^$\\]|\\.)+?)\$/g, (m) => {
    latexPlaceholders.push(m);
    return `%%LATEX${latexPlaceholders.length - 1}%%`;
  });

  // Decode HTML
  text = text.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "");
  try {
    const doc = new DOMParser().parseFromString(text, "text/html");
    text = doc.body.textContent || "";
  } catch {
    text = text.replace(/&[a-zA-Z]+;/g, "").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
  }

  // Restore LaTeX
  for (let i = 0; i < latexPlaceholders.length; i++) {
    text = text.replace(`%%LATEX${i}%%`, latexPlaceholders[i]);
  }

  return text.replace(/  +/g, " ").trim();
}

/** Map CB difficulty codes to readable labels */
function mapDifficulty(code?: string): string {
  switch (code?.toUpperCase()) {
    case "E": return "easy";
    case "M": return "medium";
    case "H": return "hard";
    default: return "medium";
  }
}

const proxyUrl = () => `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/collegeboard-proxy`;

async function proxyFetch(action: string, body?: unknown) {
  const res = await fetch(`${proxyUrl()}?action=${action}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    throw new Error(`Proxy error ${res.status}: ${err.substring(0, 200)}`);
  }
  return res.json();
}

// Normalize a detailed CB question into our format
function normalizeDetail(
  detail: CBQuestionDetail | null,
  listItem: CBQuestionListItem
): NormalizedQuestion | null {
  if (!detail) return null;
  try {
    const rawOptions = detail.answerOptions?.map((o) => o.content) || [];
    if (rawOptions.length === 0) return null;

    let correctIndex = 0;
    if (detail.keys && detail.keys.length > 0) {
      const correctKey = detail.keys[0];
      const correctId = typeof correctKey === "string" ? correctKey : (correctKey as { id: string }).id;
      correctIndex = detail.answerOptions?.findIndex((o) => o.id === correctId) ?? 0;
    } else if (detail.correct_answer && detail.correct_answer.length > 0) {
      const letter = detail.correct_answer[0];
      const letterIndex = "ABCD".indexOf(letter.toUpperCase());
      correctIndex = letterIndex >= 0 ? letterIndex : 0;
    }

    // Extract SVGs from stem and stimulus
    const [cleanStem, stemSvg] = extractSvg(detail.stem || "");
    const [cleanStimulus, stimulusSvg] = extractSvg(detail.stimulus || "");
    const allSvg = [stemSvg, stimulusSvg].filter(Boolean).join("\n");

    return {
      id: detail.external_id || listItem.external_id || crypto.randomUUID(),
      domain: listItem.primary_class_cd_desc || "",
      skill: listItem.skill_desc || listItem.primary_class_cd_desc || "",
      difficulty: mapDifficulty(listItem.difficulty),
      question_text: cleanCBHtml(cleanStem),
      passage_text: cleanCBHtml(cleanStimulus),
      options: rawOptions.map(cleanCBOption),
      correct_answer: correctIndex >= 0 ? correctIndex : 0,
      explanation: cleanCBHtml(detail.rationale || ""),
      svg_content: allSvg || undefined,
    };
  } catch {
    return null;
  }
}

// Fetch lookup data (domains, skills, difficulties)
export function useCBLookup() {
  return useQuery<CBLookupData>({
    queryKey: ["cb-lookup"],
    queryFn: () => proxyFetch("lookup"),
    staleTime: 30 * 60 * 1000,
    retry: 2,
  });
}

// ── Progress state for CB question fetching ──
export interface CBFetchProgress {
  phase: "idle" | "listing" | "details" | "done" | "error";
  total: number;
  loaded: number;
  error?: string;
}

const BATCH_SIZE = 30;

/**
 * Fetch ALL questions from College Board with progress reporting.
 */
export function useCBQuestionsWithProgress() {
  const [questions, setQuestions] = useState<NormalizedQuestion[]>([]);
  const [progress, setProgress] = useState<CBFetchProgress>({ phase: "idle", total: 0, loaded: 0 });
  const abortRef = useRef(false);

  const fetchQuestions = useCallback(async (
    test: "rw" | "math",
    domainCds: string,
    difficulty: string | null = null,
    asmtEventId: number = 99
  ) => {
    abortRef.current = false;
    setQuestions([]);
    setProgress({ phase: "listing", total: 0, loaded: 0 });

    try {
      const listBody = {
        asmtEventId,
        test: test === "math" ? 2 : 1,
        domain: domainCds,
      };

      let questionList: CBQuestionListItem[] = await proxyFetch("get-questions", listBody);

      if (!Array.isArray(questionList) || questionList.length === 0) {
        setProgress({ phase: "done", total: 0, loaded: 0 });
        return;
      }

      if (difficulty) {
        questionList = questionList.filter(
          (q) => q.difficulty?.toUpperCase() === difficulty.toUpperCase()
        );
      }

      if (questionList.length === 0) {
        setProgress({ phase: "done", total: 0, loaded: 0 });
        return;
      }

      const total = questionList.length;
      setProgress({ phase: "details", total, loaded: 0 });

      const allResults: NormalizedQuestion[] = [];
      
      for (let i = 0; i < questionList.length; i += BATCH_SIZE) {
        if (abortRef.current) break;

        const batch = questionList.slice(i, i + BATCH_SIZE);
        const items = batch.map((q) => ({
          external_id: q.external_id,
          ibn: q.ibn || undefined,
        }));

        try {
          const details: (CBQuestionDetail | null)[] = await proxyFetch("batch-details", { items });

          for (let j = 0; j < batch.length; j++) {
            const normalized = normalizeDetail(details[j] as CBQuestionDetail | null, batch[j]);
            if (normalized) allResults.push(normalized);
          }
        } catch (err) {
          console.warn("Batch failed, skipping:", err);
        }

        const loaded = Math.min(i + BATCH_SIZE, total);
        setQuestions([...allResults]);
        setProgress({ phase: "details", total, loaded });
      }

      setQuestions([...allResults]);
      setProgress({ phase: "done", total, loaded: total });
    } catch (err) {
      console.error("CB fetch error:", err);
      setProgress({ phase: "error", total: 0, loaded: 0, error: String(err) });
    }
  }, []);

  const abort = useCallback(() => {
    abortRef.current = true;
  }, []);

  const reset = useCallback(() => {
    abortRef.current = true;
    setQuestions([]);
    setProgress({ phase: "idle", total: 0, loaded: 0 });
  }, []);

  return { questions, progress, fetchQuestions, abort, reset };
}

// Keep old hook for backward compat
export function useCBQuestions(
  test: "rw" | "math" | null,
  domainCds: string | null,
  difficulty: string | null = null,
  asmtEventId: number = 99
) {
  return useQuery({
    queryKey: ["cb-questions", test, domainCds, difficulty, asmtEventId],
    queryFn: async (): Promise<NormalizedQuestion[]> => {
      const listBody = {
        asmtEventId,
        test: test === "math" ? 2 : 1,
        domain: domainCds || "",
      };

      let questionList: CBQuestionListItem[] = await proxyFetch("get-questions", listBody);
      if (!Array.isArray(questionList) || questionList.length === 0) return [];

      if (difficulty) {
        questionList = questionList.filter(
          (q) => q.difficulty?.toUpperCase() === difficulty.toUpperCase()
        );
      }
      if (questionList.length === 0) return [];

      const results: NormalizedQuestion[] = [];
      for (let i = 0; i < questionList.length; i += BATCH_SIZE) {
        const batch = questionList.slice(i, i + BATCH_SIZE);
        const items = batch.map((q) => ({
          external_id: q.external_id,
          ibn: q.ibn || undefined,
        }));
        const details: (CBQuestionDetail | null)[] = await proxyFetch("batch-details", { items });
        for (let j = 0; j < batch.length; j++) {
          const normalized = normalizeDetail(details[j] as CBQuestionDetail | null, batch[j]);
          if (normalized) results.push(normalized);
        }
      }

      return results;
    },
    enabled: !!test && !!domainCds,
    staleTime: 10 * 60 * 1000,
  });
}
