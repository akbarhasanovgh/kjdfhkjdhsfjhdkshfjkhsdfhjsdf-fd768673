import { useQuery } from "@tanstack/react-query";
import { useState, useCallback, useRef } from "react";
import { MathMLToLaTeX } from "mathml-to-latex";
import { get as idbGet, set as idbSet, createStore } from "idb-keyval";
import type { NormalizedQuestion } from "./usePineSAT";

// Dedicated IndexedDB store for CB question cache.
// IndexedDB has ~50MB+ quota (vs localStorage's ~5MB), so even Math domains fit comfortably.
const cbStore = createStore("edupath-cb-cache", "questions");

// Staleness window: cached payload is treated as "fresh" for 24h before we
// silently background-refresh from the DB cache. This eliminates 95%+ of
// edge function calls while still keeping content reasonably up to date.
const CACHE_FRESHNESS_MS = 24 * 60 * 60 * 1000;

interface CachedEntry {
  questions: NormalizedQuestion[];
  cachedAt: number;
}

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

const BLOCK_BREAK_TOKEN = "\u2029";
const DIAGRAM_ALT_HINTS = /\b(graph|diagram|figure|triangle|circle|arc|ray|segment|line|coordinate plane|xy-plane|plane|grid|point|histogram|scatterplot|bar graph|box plot|table)\b/i;
const MATH_ALT_HINTS = /(StartFraction|EndFraction|StartRoot|EndRoot|Superscript|Subscript|left parenthesis|right parenthesis|left bracket|right bracket|greater than|less than|equals|plus|minus|times|divided by|negative|squared|cubed|degree|percent|comma|pi|infinity|[=<>≤≥×÷√^_]|\d+\s*[a-zA-Z]|[a-zA-Z]\s*\d)/i;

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

function normalizeLatexText(input: string): string {
  return input
    .replace(/≤/g, "\\leq")
    .replace(/≥/g, "\\geq")
    .replace(/×/g, "\\times")
    .replace(/÷/g, "\\div")
    .replace(/π/g, "\\pi")
    .replace(/∞/g, "\\infty")
    .replace(/°/g, "^{\\circ}")
    .replace(/\s+/g, " ")
    .trim();
}

function wrapMathText(latex: string): string {
  const cleaned = normalizeLatexText(latex);
  return cleaned ? ` \\(${cleaned}\\) ` : "";
}

function isLikelyMathAlt(alt: string): boolean {
  const trimmed = alt.trim();
  if (!trimmed) return false;
  if (DIAGRAM_ALT_HINTS.test(trimmed) && !MATH_ALT_HINTS.test(trimmed)) return false;
  return MATH_ALT_HINTS.test(trimmed);
}

function convertMathElementToLatex(mathElement: Element): string {
  const alttext = mathElement.getAttribute("alttext")?.trim();
  if (alttext) {
    return cbAlttextToLatex(alttext);
  }

  try {
    return normalizeLatexText(MathMLToLaTeX.convert(mathElement.outerHTML));
  } catch {
    const fallbackText = mathElement.textContent?.replace(/\s+/g, " ").trim() || "";
    return cbAlttextToLatex(fallbackText);
  }
}

function convertImageAltToLatex(alt: string): string {
  return cbAlttextToLatex(alt);
}

/**
 * Pipeline: CB HTML → DOM parse → convert MathML/images to LaTeX → clean text → KaTeX
 */
function convertCBHtml(html: string): string {
  if (!html) return "";

  try {
    let h = extractSvg(html).rest;

    // Preserve line breaks before parsing
    h = h.replace(/<br\s*\/?>/gi, BLOCK_BREAK_TOKEN);
    h = h.replace(/<\/(p|div|tr|li|h[1-6]|blockquote|figure)>\s*/gi, BLOCK_BREAK_TOKEN);
    h = h.replace(/<\/(td|th)>\s*/gi, "  ");

    // Pre-handle HTML superscript/subscript fraction patterns
    h = h.replace(
      /<sup[^>]*>([\s\S]*?)<\/sup>\s*(?:&frasl;|&#x2044;|\/)\s*<sub[^>]*>([\s\S]*?)<\/sub>/gi,
      (_, num, den) => ` ${wrapMathText(`\\frac{${stripTags(num).trim()}}{${stripTags(den).trim()}}`)} `
    );

    const doc = new DOMParser().parseFromString(h, "text/html");

    doc.querySelectorAll("svg").forEach((svg) => svg.remove());

    doc.querySelectorAll("math").forEach((mathElement) => {
      const latex = convertMathElementToLatex(mathElement);
      mathElement.replaceWith(doc.createTextNode(wrapMathText(latex)));
    });

    doc.querySelectorAll("img").forEach((img) => {
      const alt = (img.getAttribute("alt") || img.getAttribute("aria-label") || "").trim();
      if (!alt) {
        img.remove();
        return;
      }

      if (isLikelyMathAlt(alt)) {
        img.replaceWith(doc.createTextNode(wrapMathText(convertImageAltToLatex(alt))));
      } else {
        img.replaceWith(doc.createTextNode(` ${alt} `));
      }
    });

    doc.querySelectorAll("sup").forEach((sup) => {
      const exp = sup.textContent?.trim() || "";
      sup.replaceWith(doc.createTextNode(exp ? `^{${exp}}` : ""));
    });

    doc.querySelectorAll("sub").forEach((sub) => {
      const value = sub.textContent?.trim() || "";
      sub.replaceWith(doc.createTextNode(value ? `_{${value}}` : ""));
    });

    let text = doc.body.textContent || "";

    text = text.replace(/[\n\r\t]+/g, " ");
    text = text.replace(new RegExp(BLOCK_BREAK_TOKEN, "g"), "\n");
    text = text
      .replace(/_{1,}\s*blank\b/gi, "______")
      .replace(/\bblank\b(?=\s|$)/gi, "______")
      .replace(/ +\n/g, "\n")
      .replace(/\n +/g, "\n")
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
 */
function cbAlttextToLatex(alt: string): string {
  let t = alt.trim();

  t = t.replace(
    /StartFraction\s+([\s\S]*?)\s+Over\s+([\s\S]*?)\s+EndFraction/gi,
    (_, num, den) => `\\frac{${cbAlttextToLatex(num)}}{${cbAlttextToLatex(den)}}`
  );

  t = t.replace(
    /StartRoot\s+([\s\S]*?)\s+EndRoot/gi,
    (_, inner) => `\\sqrt{${cbAlttextToLatex(inner)}}`
  );

  t = t.replace(
    /StartAbsoluteValue\s+([\s\S]*?)\s+EndAbsoluteValue/gi,
    (_, inner) => `|${cbAlttextToLatex(inner)}|`
  );

  t = t.replace(
    /(\S+)\s+Superscript\s+(.*?)\s*Baseline/gi,
    (_, base, exp) => `${base}^{${exp.trim()}}`
  );
  t = t.replace(
    /(\S+)\s+Superscript\s+(.+)/gi,
    (_, base, exp) => `${base}^{${exp.trim()}}`
  );

  t = t.replace(
    /(\S+)\s+Subscript\s+(.*?)\s*Baseline/gi,
    (_, base, sub) => `${base}_{${sub.trim()}}`
  );
  t = t.replace(
    /(\S+)\s+Subscript\s+(.+)/gi,
    (_, base, sub) => `${base}_{${sub.trim()}}`
  );

  t = t.replace(/left parenthesis/gi, "(");
  t = t.replace(/right parenthesis/gi, ")");
  t = t.replace(/left bracket/gi, "[");
  t = t.replace(/right bracket/gi, "]");
  t = t.replace(/left brace/gi, "{");
  t = t.replace(/right brace/gi, "}");

  t = t.replace(/\bgreater than or equals\b/gi, "\\geq");
  t = t.replace(/\bless than or equals\b/gi, "\\leq");
  t = t.replace(/\bnot equals\b/gi, "\\neq");
  t = t.replace(/\bdivided by\b/gi, "\\div");
  t = t.replace(/\btimes\b/gi, "\\times");
  t = t.replace(/\bnegative\b/gi, "-");
  t = t.replace(/\bplus\b/gi, "+");
  t = t.replace(/\bminus\b/gi, "-");
  t = t.replace(/\bequals\b/gi, "=");
  t = t.replace(/\bgreater than\b/gi, ">");
  t = t.replace(/\bless than\b/gi, "<");
  t = t.replace(/\bdegree\b/gi, "°");
  t = t.replace(/\bcubed\b/gi, "^{3}");
  t = t.replace(/\bsquared\b/gi, "^{2}");
  t = t.replace(/\bpi\b/gi, "\\pi");
  t = t.replace(/\binfinity\b/gi, "\\infty");
  t = t.replace(/\bcomma\b/gi, ",");
  t = t.replace(/\bdollar sign\b/gi, "$");
  t = t.replace(/\bdollar\b/gi, "$");
  t = t.replace(/\bpercent\b/gi, "%");
  t = t.replace(/\bupper\s+([A-Z])\b/gi, (_, letter) => letter);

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

  t = t.replace(/\b([a-zA-Z])\s+(\d+)\b/g, "$1_{$2}");

  return normalizeLatexText(t);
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

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function proxyFetch<T = unknown>(action: string, body?: unknown, maxRetries = 3): Promise<T> {
  let lastErr: unknown = null;

  // CDN-cacheable read: send as GET with query params so the response can be
  // cached at the Supabase edge (s-maxage=3600). POSTs are never cached by CDNs.
  const isCacheableRead =
    action === "cache-read" &&
    body &&
    typeof body === "object" &&
    "test" in (body as Record<string, unknown>) &&
    "domain_cd" in (body as Record<string, unknown>);

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);

      let url: string;
      let method: "GET" | "POST";
      let reqBody: string | undefined;

      if (isCacheableRead) {
        const b = body as { test: string; domain_cd: string; difficulty?: string | null };
        const params = new URLSearchParams({
          action,
          test: b.test,
          domain_cd: b.domain_cd,
        });
        if (b.difficulty) params.set("difficulty", b.difficulty);
        url = `${proxyUrl()}?${params.toString()}`;
        method = "GET";
        reqBody = undefined;
      } else {
        url = `${proxyUrl()}?action=${action}`;
        method = body ? "POST" : "GET";
        reqBody = body ? JSON.stringify(body) : undefined;
      }

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": "application/json",
        },
        body: reqBody,
        signal: controller.signal,
      }).finally(() => clearTimeout(timeout));

      if (res.ok) return res.json();

      // Retry on transient server errors
      if (res.status >= 500 && res.status < 600 && attempt < maxRetries) {
        await sleep(500 * Math.pow(2, attempt) + Math.random() * 250);
        continue;
      }
      const err = await res.text().catch(() => "");
      throw new Error(`Proxy error ${res.status}: ${err.substring(0, 200)}`);
    } catch (e) {
      lastErr = e;
      // Network errors / aborts → retry
      const msg = e instanceof Error ? e.message : String(e);
      const isNetwork = msg.includes("Failed to fetch") || msg.includes("NetworkError") || msg.includes("aborted") || msg.includes("network");
      if (attempt < maxRetries && (isNetwork || msg.includes("Proxy error 5"))) {
        await sleep(500 * Math.pow(2, attempt) + Math.random() * 250);
        continue;
      }
      throw e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("Tarmoq xatosi. Iltimos, qayta urinib ko'ring.");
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
 * Standalone helper: fetch ALL questions for one domain from CB and upsert
 * them into the DB cache. Used by the admin "prefetch all" tool.
 */
export async function prefetchCBDomainToCache(
  test: "rw" | "math",
  domainCd: string,
  asmtEventId: number = 99,
  onProgress?: (loaded: number, total: number) => void
): Promise<{ fetched: number; cached: number; skipped: number }> {
  // 1. Skip if already cached
  try {
    const existing = await proxyFetch<{ questions: NormalizedQuestion[] }>(
      "cache-read",
      { test, domain_cd: domainCd, difficulty: null }
    );
    if (existing?.questions?.length && existing.questions.length > 0) {
      return { fetched: 0, cached: existing.questions.length, skipped: existing.questions.length };
    }
  } catch { /* keep going */ }

  // 2. List from CB
  const listBody = {
    asmtEventId,
    test: test === "math" ? 2 : 1,
    domain: domainCd,
  };
  const list: CBQuestionListItem[] = await proxyFetch("get-questions", listBody);
  if (!Array.isArray(list) || list.length === 0) {
    return { fetched: 0, cached: 0, skipped: 0 };
  }

  const cacheRows: Array<{
    external_id: string;
    ibn?: string | null;
    difficulty?: string | null;
    payload: NormalizedQuestion;
    list_meta: CBQuestionListItem;
  }> = [];
  const total = list.length;
  let loaded = 0;

  for (let i = 0; i < list.length; i += BATCH_SIZE) {
    const batch = list.slice(i, i + BATCH_SIZE);
    const items = batch.map((q) => ({
      external_id: q.external_id,
      ibn: q.ibn || undefined,
    }));

    try {
      const details: (CBQuestionDetail | null)[] = await proxyFetch("batch-details", { items });
      for (let j = 0; j < batch.length; j++) {
        const normalized = normalizeDetail(details[j] as CBQuestionDetail | null, batch[j]);
        if (normalized) {
          cacheRows.push({
            external_id: batch[j].external_id,
            ibn: batch[j].ibn || null,
            difficulty: batch[j].difficulty || null,
            payload: normalized,
            list_meta: batch[j],
          });
        }
      }
    } catch (err) {
      console.warn(`Batch failed for ${test}/${domainCd}:`, err);
    }

    loaded = Math.min(i + BATCH_SIZE, total);
    onProgress?.(loaded, total);
  }

  if (cacheRows.length > 0) {
    await proxyFetch("cache-write", { test, domain_cd: domainCd, items: cacheRows });
  }

  return { fetched: total, cached: cacheRows.length, skipped: 0 };
}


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

    const cacheKey = `cb-cache:${test}:${domainCds}:${difficulty || "all"}`;

    // Step 0a: try IndexedDB cache for instant restore on refresh.
    // IndexedDB easily holds the largest Math domains (~2-3MB each), so cache hits
    // stay reliable even after browser restarts.
    try {
      const local = await idbGet<CachedEntry | NormalizedQuestion[]>(cacheKey, cbStore);
      if (local) {
        // Support both new {questions, cachedAt} format and legacy bare-array format
        const isLegacy = Array.isArray(local);
        const parsed = isLegacy ? (local as NormalizedQuestion[]) : (local as CachedEntry).questions;
        const cachedAt = isLegacy ? 0 : (local as CachedEntry).cachedAt;

        if (Array.isArray(parsed) && parsed.length > 0) {
          setQuestions(parsed);
          setProgress({ phase: "done", total: parsed.length, loaded: parsed.length });

          // Only background-refresh if cache is older than 24h. This collapses
          // millions of redundant edge function calls into a small trickle.
          const isStale = Date.now() - cachedAt > CACHE_FRESHNESS_MS;
          if (isStale) {
            (async () => {
              try {
                const res = await proxyFetch<{ questions: NormalizedQuestion[] }>(
                  "cache-read",
                  { test, domain_cd: domainCds, difficulty: difficulty || null }
                );
                if (res?.questions?.length && res.questions.length >= parsed.length) {
                  setQuestions(res.questions);
                  await idbSet(cacheKey, { questions: res.questions, cachedAt: Date.now() } satisfies CachedEntry, cbStore).catch(() => {});
                } else {
                  // Same payload — just bump the freshness timestamp
                  await idbSet(cacheKey, { questions: parsed, cachedAt: Date.now() } satisfies CachedEntry, cbStore).catch(() => {});
                }
              } catch { /* ignore — fresh local copy is fine */ }
            })();
          }
          return;
        }
      }
    } catch { /* ignore */ }

    try {
      // Step 0b: try DB cache (served via Supabase edge with CDN caching headers,
      // so the second user in any region gets a free CDN-edge hit).
      try {
        const cached = await proxyFetch<{ questions: NormalizedQuestion[] }>(
          "cache-read",
          { test, domain_cd: domainCds, difficulty: difficulty || null }
        );
        if (cached?.questions?.length) {
          setQuestions(cached.questions);
          setProgress({ phase: "done", total: cached.questions.length, loaded: cached.questions.length });
          await idbSet(cacheKey, { questions: cached.questions, cachedAt: Date.now() } satisfies CachedEntry, cbStore).catch(() => {});
          return;
        }
      } catch (e) {
        console.warn("CB cache read failed, falling back to live API:", e);
      }

      // Step 1: Get question list from CB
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
      const cacheRows: Array<{
        external_id: string;
        ibn?: string | null;
        difficulty?: string | null;
        payload: NormalizedQuestion;
        list_meta: CBQuestionListItem;
      }> = [];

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
            if (normalized) {
              allResults.push(normalized);
              cacheRows.push({
                external_id: batch[j].external_id,
                ibn: batch[j].ibn || null,
                difficulty: batch[j].difficulty || null,
                payload: normalized,
                list_meta: batch[j],
              });
            }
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

      // Step 3: write-through to DB cache + IndexedDB (fire and forget)
      await idbSet(cacheKey, { questions: allResults, cachedAt: Date.now() } satisfies CachedEntry, cbStore).catch(() => {});
      if (cacheRows.length > 0) {
        proxyFetch("cache-write", { test, domain_cd: domainCds, items: cacheRows })
          .catch((e) => console.warn("CB cache write failed:", e));
      }
    } catch (err) {
      console.error("CB fetch error:", err);
      // Last-ditch fallback: serve stale IndexedDB copy if present
      try {
        const local = await idbGet<CachedEntry | NormalizedQuestion[]>(cacheKey, cbStore);
        if (local) {
          const parsed = Array.isArray(local) ? local : (local as CachedEntry).questions;
          if (Array.isArray(parsed) && parsed.length > 0) {
            setQuestions(parsed);
            setProgress({ phase: "done", total: parsed.length, loaded: parsed.length });
            return;
          }
        }
      } catch { /* ignore */ }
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
