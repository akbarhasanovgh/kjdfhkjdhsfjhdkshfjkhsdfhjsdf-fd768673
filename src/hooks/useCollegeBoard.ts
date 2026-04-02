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

/**
 * Extract SVG content from HTML string, returning { svg, rest }.
 */
function extractSvg(html: string): { svg: string; rest: string } {
  if (!html) return { svg: "", rest: "" };
  const svgMatch = html.match(/<svg[\s\S]*?<\/svg>/i);
  const svg = svgMatch ? svgMatch[0] : "";
  const rest = svg ? html.replace(svg, "") : html;
  return { svg, rest };
}

/**
 * Convert College Board HTML into readable text with LaTeX math notation.
 * Uses DOMParser for proper text extraction, then adds LaTeX wrapping
 * for math expressions (exponents, fractions, etc.).
 */
function convertCBHtml(html: string): string {
  if (!html) return "";

  try {
    // Remove SVGs (handled separately via extractSvg)
    let h = html.replace(/<svg[\s\S]*?<\/svg>/gi, "");

    // ── 1. Extract LaTeX from MathJax annotations ──
    h = h.replace(
      /<annotation[^>]*encoding="[^"]*tex[^"]*"[^>]*>([\s\S]*?)<\/annotation>/gi,
      (_, tex) => ` \\(${tex.trim()}\\) `
    );

    // ── 2. Convert fraction patterns BEFORE removing tags ──
    h = h.replace(
      /<sup[^>]*>([\s\S]*?)<\/sup>\s*(?:&frasl;|&#x2044;|\/)\s*<sub[^>]*>([\s\S]*?)<\/sub>/gi,
      (_, num, den) => {
        const n = stripTags(num).trim();
        const d = stripTags(den).trim();
        return ` \\(\\frac{${n}}{${d}}\\) `;
      }
    );

    // <span class="fraction"> pattern
    h = h.replace(
      /<span[^>]*class="[^"]*fraction[^"]*"[^>]*>([\s\S]*?)<\/span>/gi,
      (_, inner) => {
        const parts = stripTags(inner).split(/[\/÷]/);
        if (parts.length === 2) {
          return ` \\(\\frac{${parts[0].trim()}}{${parts[1].trim()}}\\) `;
        }
        return stripTags(inner);
      }
    );

    // ── 3. Convert exponents and subscripts ──
    h = h.replace(/<sup[^>]*>([\s\S]*?)<\/sup>/gi, (_, exp) => `^{${stripTags(exp).trim()}}`);
    h = h.replace(/<sub[^>]*>([\s\S]*?)<\/sub>/gi, (_, sub) => `_{${stripTags(sub).trim()}}`);

    // ── 4. Convert block elements to newline placeholders ──
    // Use a unique placeholder so DOMParser doesn't eat our intentional breaks
    const NL = "\u2029"; // paragraph separator - won't appear in CB content
    h = h.replace(/<br\s*\/?>/gi, NL);
    h = h.replace(/<\/p>\s*/gi, NL);
    h = h.replace(/<\/div>\s*/gi, NL);
    h = h.replace(/<\/tr>\s*/gi, NL);
    h = h.replace(/<\/(td|th)>\s*/gi, "  ");
    h = h.replace(/<\/li>\s*/gi, NL);
    h = h.replace(/<\/(h[1-6]|blockquote)>\s*/gi, NL);

    // ── 5. Use DOMParser for entity decoding and text extraction ──
    const doc = new DOMParser().parseFromString(h, "text/html");
    let text = doc.body.textContent || "";

    // ── 6. Restore newlines from placeholders, collapse other whitespace ──
    // First collapse all real newlines/tabs (from MathJax internal structure) to space
    text = text.replace(/[\n\r\t]+/g, " ");
    // Then restore our intentional breaks
    text = text.replace(new RegExp(NL, "g"), "\n");

    text = text
      // Collapse spaces between digits that MathJax separated (e.g., "1 3" → "13")
      .replace(/(\d) +(\d)/g, "$1$2")
      // Collapse spaces between digit and variable (e.g., "3 x" → "3x")
      .replace(/(\d) +([a-zA-Z])/g, "$1$2")
      // Collapse spaces between sign and number (e.g., "- 1 5" → "-15")
      .replace(/([-+]) +(\d)/g, "$1$2")
      .replace(/_{1,}\s*blank\b/gi, "______")
      .replace(/\bblank\b(?=\s|$)/gi, "______")
      .replace(/ {2,}/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    // ── 7. Wrap math-looking expressions in LaTeX delimiters ──
    text = postProcessMathDelimiters(text);

    return text;
  } catch {
    return html.replace(/<[^>]*>/g, "").replace(/&[a-zA-Z]+;/g, "").trim();
  }
}

/** Strip HTML tags only */
function stripTags(s: string): string {
  return s.replace(/<[^>]*>/g, "");
}

/**
 * Wrap lines containing math markers (^{}, _{}) in \\( \\) delimiters.
 */
function postProcessMathDelimiters(text: string): string {
  if (/\\\(|\\\[|\$/.test(text)) return text;

  return text.split("\n").map(line => {
    const trimmed = line.trim();
    if (!trimmed) return line;

    const hasMathMarkers = /[\^_]\{|\\frac|\\sqrt/.test(trimmed);
    if (!hasMathMarkers) return line;

    const wordCount = trimmed.split(/\s+/).length;
    const hasLongWords = /[a-zA-Z]{5,}/.test(trimmed);
    if (wordCount > 12 || hasLongWords) return line;

    return `\\(${trimmed}\\)`;
  }).join("\n");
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
    const options = detail.answerOptions?.map((o) => o.content) || [];
    if (options.length === 0) return null;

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

    // Extract SVG from stimulus and stem
    const stimulusSvg = extractSvg(detail.stimulus || "");
    const stemSvg = extractSvg(detail.stem || "");
    const svgContent = stimulusSvg.svg || stemSvg.svg || undefined;

    return {
      id: detail.external_id || listItem.external_id || crypto.randomUUID(),
      domain: listItem.primary_class_cd_desc || "",
      skill: listItem.skill_desc || listItem.primary_class_cd_desc || "",
      difficulty: mapDifficulty(listItem.difficulty),
      question_text: convertCBHtml(detail.stem || ""),
      passage_text: convertCBHtml(detail.stimulus || ""),
      options: options.map(convertCBHtml),
      correct_answer: correctIndex >= 0 ? correctIndex : 0,
      explanation: convertCBHtml(detail.rationale || ""),
      svg_content: svgContent,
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

const BATCH_SIZE = 30; // Questions per batch-details call

/**
 * Fetch ALL questions from College Board with progress reporting.
 * Returns state + trigger function instead of useQuery, to allow progress updates.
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
      // Step 1: Get question list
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

      // Filter by difficulty if specified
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

      // Step 2: Fetch details in batches with progress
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

// Keep old hook for backward compat but it delegates to the new one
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

      // Fetch ALL - no limit
      const items = questionList.map((q) => ({
        external_id: q.external_id,
        ibn: q.ibn || undefined,
      }));

      // Batch in chunks of 30
      const results: NormalizedQuestion[] = [];
      for (let i = 0; i < items.length; i += BATCH_SIZE) {
        const batch = items.slice(i, i + BATCH_SIZE);
        const batchList = questionList.slice(i, i + BATCH_SIZE);
        const details: (CBQuestionDetail | null)[] = await proxyFetch("batch-details", { items: batch });
        for (let j = 0; j < batchList.length; j++) {
          const normalized = normalizeDetail(details[j] as CBQuestionDetail | null, batchList[j]);
          if (normalized) results.push(normalized);
        }
      }

      return results;
    },
    enabled: !!test && !!domainCds,
    staleTime: 10 * 60 * 1000,
  });
}
