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
 * Pipeline: CB HTML → extract alttext from <math> → convert CB notation to LaTeX → KaTeX
 * 
 * College Board embeds math as MathML with `alttext` attributes containing
 * structured English descriptions like "StartFraction 12 x Over 4 EndFraction".
 * We extract these, convert to LaTeX, and wrap in \( \) for KaTeX rendering.
 */
function convertCBHtml(html: string): string {
  if (!html) return "";

  try {
    // Remove SVGs (handled separately via extractSvg)
    let h = html.replace(/<svg[\s\S]*?<\/svg>/gi, "");

    // ── 1. Replace <math alttext="...">...</math> with LaTeX from alttext ──
    h = h.replace(
      /<math[^>]*alttext="([^"]*)"[^>]*>[\s\S]*?<\/math>/gi,
      (_, alttext) => {
        const latex = cbAlttextToLatex(alttext);
        // Short single-char alttexts are just inline variables, no delimiters needed
        if (alttext.trim().length <= 2) return ` ${latex} `;
        return ` \\(${latex}\\) `;
      }
    );

    // ── 2. Handle <math> without alttext (fallback: extract text content) ──
    h = h.replace(/<math[^>]*>[\s\S]*?<\/math>/gi, (match) => {
      const text = stripTags(match).replace(/\s+/g, " ").trim();
      return ` ${text} `;
    });

    // ── 2b. Convert Base64/data math images to LaTeX using alt text ──
    h = h.replace(/<img[^>]*alt="([^"]*)"[^>]*>/gi, (match, alt) => {
      if (!alt || alt.trim().length === 0) return "";
      // If alt contains math-like content, convert to LaTeX
      if (/[=+\-<>≤≥×÷^√∞πΣ]/.test(alt) || /\d+[a-zA-Z]/.test(alt)) {
        const latex = alt
          .replace(/≤/g, "\\leq").replace(/≥/g, "\\geq")
          .replace(/×/g, "\\times").replace(/÷/g, "\\div")
          .replace(/√/g, "\\sqrt").replace(/π/g, "\\pi")
          .replace(/∞/g, "\\infty").replace(/°/g, "^{\\circ}");
        return ` \\(${latex}\\) `;
      }
      // Non-math alt text (e.g., diagram descriptions) — keep as plain text
      return ` ${alt} `;
    });

    // ── 3. Convert HTML fraction patterns (sup/sub) ──
    h = h.replace(
      /<sup[^>]*>([\s\S]*?)<\/sup>\s*(?:&frasl;|&#x2044;|\/)\s*<sub[^>]*>([\s\S]*?)<\/sub>/gi,
      (_, num, den) => ` \\(\\frac{${stripTags(num).trim()}}{${stripTags(den).trim()}}\\) `
    );

    // ── 4. Convert remaining exponents and subscripts ──
    h = h.replace(/<sup[^>]*>([\s\S]*?)<\/sup>/gi, (_, exp) => `^{${stripTags(exp).trim()}}`);
    h = h.replace(/<sub[^>]*>([\s\S]*?)<\/sub>/gi, (_, sub) => `_{${stripTags(sub).trim()}}`);

    // ── 5. Convert block elements to newline placeholders ──
    const NL = "\u2029";
    h = h.replace(/<br\s*\/?>/gi, NL);
    h = h.replace(/<\/p>\s*/gi, NL);
    h = h.replace(/<\/div>\s*/gi, NL);
    h = h.replace(/<\/tr>\s*/gi, NL);
    h = h.replace(/<\/(td|th)>\s*/gi, "  ");
    h = h.replace(/<\/li>\s*/gi, NL);
    h = h.replace(/<\/(h[1-6]|blockquote)>\s*/gi, NL);

    // ── 6. Use DOMParser for entity decoding ──
    const doc = new DOMParser().parseFromString(h, "text/html");
    let text = doc.body.textContent || "";

    // ── 7. Clean up whitespace ──
    text = text.replace(/[\n\r\t]+/g, " ");
    text = text.replace(new RegExp(NL, "g"), "\n");
    text = text
      .replace(/_{1,}\s*blank\b/gi, "______")
      .replace(/\bblank\b(?=\s|$)/gi, "______")
      .replace(/ {2,}/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    return text;
  } catch {
    return html.replace(/<[^>]*>/g, "").replace(/&[a-zA-Z]+;/g, "").trim();
  }
}

/**
 * Convert College Board alttext notation to LaTeX.
 * 
 * Examples:
 *  "StartFraction 12 x Over 4 EndFraction"  →  "\\frac{12x}{4}"
 *  "x Superscript 2 Baseline plus 3"        →  "x^{2} + 3"
 *  "f left parenthesis x right parenthesis"  →  "f(x)"
 *  "negative 5"                              →  "-5"
 *  "StartRoot 2 EndRoot"                     →  "\\sqrt{2}"
 *  "one fourteenth"                          →  "\\frac{1}{14}"
 */
function cbAlttextToLatex(alt: string): string {
  let t = alt.trim();

  // ── Fractions: StartFraction ... Over ... EndFraction ──
  t = t.replace(
    /StartFraction\s+([\s\S]*?)\s+Over\s+([\s\S]*?)\s+EndFraction/gi,
    (_, num, den) => `\\frac{${cbAlttextToLatex(num)}}{${cbAlttextToLatex(den)}}`
  );

  // ── Roots: StartRoot ... EndRoot ──
  t = t.replace(
    /StartRoot\s+([\s\S]*?)\s+EndRoot/gi,
    (_, inner) => `\\sqrt{${cbAlttextToLatex(inner)}}`
  );

  // ── Absolute value: StartAbsoluteValue ... EndAbsoluteValue ──
  t = t.replace(
    /StartAbsoluteValue\s+([\s\S]*?)\s+EndAbsoluteValue/gi,
    (_, inner) => `|${cbAlttextToLatex(inner)}|`
  );

  // ── Superscript/Baseline: "x Superscript 2 Baseline" → "x^{2}" ──
  t = t.replace(
    /(\S+)\s+Superscript\s+(.*?)\s*Baseline/gi,
    (_, base, exp) => `${base}^{${exp.trim()}}`
  );
  // Superscript at end (no Baseline)
  t = t.replace(
    /(\S+)\s+Superscript\s+(.+)/gi,
    (_, base, exp) => `${base}^{${exp.trim()}}`
  );

  // ── Subscript: "x Subscript 1 Baseline" → "x_{1}" ──
  t = t.replace(
    /(\S+)\s+Subscript\s+(.*?)\s*Baseline/gi,
    (_, base, sub) => `${base}_{${sub.trim()}}`
  );
  t = t.replace(
    /(\S+)\s+Subscript\s+(.+)/gi,
    (_, base, sub) => `${base}_{${sub.trim()}}`
  );

  // ── Parentheses ──
  t = t.replace(/left parenthesis/gi, "(");
  t = t.replace(/right parenthesis/gi, ")");
  t = t.replace(/left bracket/gi, "[");
  t = t.replace(/right bracket/gi, "]");

  // ── Operators and symbols ──
  t = t.replace(/\bnegative\b/gi, "-");
  t = t.replace(/\bplus\b/gi, "+");
  t = t.replace(/\bminus\b/gi, "-");
  t = t.replace(/\btimes\b/gi, "\\times");
  t = t.replace(/\bdivided by\b/gi, "\\div");
  t = t.replace(/\bequals\b/gi, "=");
  t = t.replace(/\bgreater than or equals\b/gi, "\\geq");
  t = t.replace(/\bless than or equals\b/gi, "\\leq");
  t = t.replace(/\bgreater than\b/gi, ">");
  t = t.replace(/\bless than\b/gi, "<");
  t = t.replace(/\bnot equals\b/gi, "\\neq");
  t = t.replace(/\bdegree/gi, "°");
  t = t.replace(/\bcubed\b/gi, "^{3}");
  t = t.replace(/\bsquared\b/gi, "^{2}");
  t = t.replace(/\bpi\b/gi, "\\pi");
  t = t.replace(/\binfinity\b/gi, "\\infty");
  t = t.replace(/\bcomma\b/gi, ",");
  t = t.replace(/\bdollar sign\b/gi, "$");
  t = t.replace(/\bdollar\b/gi, "$");
  t = t.replace(/\bpercent\b/gi, "%");
  t = t.replace(/\bupper\s+([A-Z])/gi, (_, letter) => letter);

  // ── Word fractions: "one half", "three fourths" etc ──
  const wordNums: Record<string, string> = {
    one: "1", two: "2", three: "3", four: "4", five: "5",
    six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
    eleven: "11", twelve: "12", thirteen: "13", fourteen: "14",
    fifteen: "15", sixteen: "16", seventeen: "17", eighteen: "18",
    nineteen: "19", twenty: "20",
  };
  const wordDens: Record<string, string> = {
    half: "2", halves: "2", third: "3", thirds: "3", fourth: "4", fourths: "4",
    quarter: "4", quarters: "4", fifth: "5", fifths: "5", sixth: "6", sixths: "6",
    seventh: "7", sevenths: "7", eighth: "8", eighths: "8", ninth: "9", ninths: "9",
    tenth: "10", tenths: "10", eleventh: "11", elevenths: "11",
    twelfth: "12", twelfths: "12", thirteenth: "13", thirteenths: "13",
    fourteenth: "14", fourteenths: "14", fifteenth: "15", fifteenths: "15",
    sixteenth: "16", sixteenths: "16", twentieth: "20", twentieths: "20",
  };
  const numWords = Object.keys(wordNums).join("|");
  const denWords = Object.keys(wordDens).join("|");
  const fracRegex = new RegExp(`\\b(${numWords})\\s+(${denWords})\\b`, "gi");
  t = t.replace(fracRegex, (_, num, den) => {
    const n = wordNums[num.toLowerCase()] || num;
    const d = wordDens[den.toLowerCase()] || den;
    return `\\frac{${n}}{${d}}`;
  });

  // Collapse extra spaces
  t = t.replace(/ {2,}/g, " ").trim();

  return t;
}

/** Strip HTML tags only */
function stripTags(s: string): string {
  return s.replace(/<[^>]*>/g, "");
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
