import { useQuery } from "@tanstack/react-query";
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
 * Decode HTML to plain text using a temporary DOM element.
 * Handles ALL HTML entities (°, š, á, etc.) and strips tags.
 */
function stripHtml(html: string): string {
  if (!html) return "";

  // Use the browser's DOMParser to decode entities and strip tags
  try {
    // Replace <br> and </p><p> with newlines before parsing
    let prepared = html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n");

    const doc = new DOMParser().parseFromString(prepared, "text/html");
    const text = doc.body.textContent || "";
    return text.replace(/\n{3,}/g, "\n\n").trim();
  } catch {
    // Fallback: regex-based stripping
    return html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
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
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
      .replace(/&[a-zA-Z]+;/g, "") // strip remaining unknown entities
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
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

    return {
      id: detail.external_id || listItem.external_id || crypto.randomUUID(),
      domain: listItem.primary_class_cd_desc || "",
      skill: listItem.skill_desc || listItem.primary_class_cd_desc || "",
      difficulty: mapDifficulty(listItem.difficulty),
      question_text: stripHtml(detail.stem || ""),
      passage_text: stripHtml(detail.stimulus || ""),
      options: options.map(stripHtml),
      correct_answer: correctIndex >= 0 ? correctIndex : 0,
      explanation: stripHtml(detail.rationale || ""),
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

// Fetch questions from College Board
// test: "rw" (R&W section, test=1) or "math" (test=2)
// domainCds: comma-separated primaryClassCd values for the domain(s)
// difficulty: "E", "M", "H" or null for all
export function useCBQuestions(
  test: "rw" | "math" | null,
  domainCds: string | null,
  difficulty: string | null = null,
  asmtEventId: number = 99
) {
  return useQuery({
    queryKey: ["cb-questions", test, domainCds, difficulty, asmtEventId],
    queryFn: async (): Promise<NormalizedQuestion[]> => {
      // Step 1: Get question list (with metadata: difficulty, skill, etc.)
      const listBody = {
        asmtEventId,
        test: test === "math" ? 2 : 1,
        domain: domainCds || "",
      };

      let questionList: CBQuestionListItem[] = await proxyFetch("get-questions", listBody);

      if (!Array.isArray(questionList) || questionList.length === 0) {
        return [];
      }

      // Filter by difficulty if specified
      if (difficulty) {
        questionList = questionList.filter(
          (q) => q.difficulty?.toUpperCase() === difficulty.toUpperCase()
        );
      }

      if (questionList.length === 0) return [];

      // Limit to 50 questions max to keep it fast
      const limited = questionList.slice(0, 50);

      // Step 2: Batch fetch all details in ONE proxy call
      const items = limited.map((q) => ({
        external_id: q.external_id,
        ibn: q.ibn || undefined,
      }));

      const details: (CBQuestionDetail | null)[] = await proxyFetch("batch-details", { items });

      // Step 3: Normalize
      const results: NormalizedQuestion[] = [];
      for (let i = 0; i < limited.length; i++) {
        const normalized = normalizeDetail(
          details[i] as CBQuestionDetail | null,
          limited[i]
        );
        if (normalized) results.push(normalized);
      }

      return results;
    },
    enabled: !!test && !!domainCds,
    staleTime: 10 * 60 * 1000,
  });
}
