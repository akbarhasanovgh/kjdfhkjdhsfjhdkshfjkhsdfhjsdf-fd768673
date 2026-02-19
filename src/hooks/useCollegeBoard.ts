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
  uId?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

// CB question detail (from get-question)
interface CBQuestionDetail {
  type?: string;
  stem?: string;
  stimulus?: string;
  answerOptions?: { id: string; content: string }[];
  correct_answer?: string[];
  rationale?: string;
  difficulty?: string;
  domain?: string;
  skill?: string;
  keys?: (string | { id: string })[];
  external_id?: string;
  id?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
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
function normalizeDetail(q: CBQuestionDetail): NormalizedQuestion | null {
  try {
    const options = q.answerOptions?.map((o) => o.content) || [];
    if (options.length === 0) return null;

    let correctIndex = 0;
    if (q.keys && q.keys.length > 0) {
      const correctKey = q.keys[0];
      // keys can be string IDs or objects with .id
      const correctId = typeof correctKey === "string" ? correctKey : (correctKey as { id: string }).id;
      correctIndex = q.answerOptions?.findIndex((o) => o.id === correctId) ?? 0;
    } else if (q.correct_answer && q.correct_answer.length > 0) {
      // correct_answer is letter-based ["B"] – convert to index
      const letter = q.correct_answer[0];
      const letterIndex = "ABCD".indexOf(letter.toUpperCase());
      correctIndex = letterIndex >= 0 ? letterIndex : 0;
    }

    return {
      id: q.external_id || q.id || crypto.randomUUID(),
      domain: q.domain || "",
      skill: q.skill || q.domain || "",
      difficulty: (q.difficulty || "medium").toLowerCase(),
      question_text: q.stem || "",
      passage_text: q.stimulus || "",
      options,
      correct_answer: correctIndex >= 0 ? correctIndex : 0,
      explanation: q.rationale || "",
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
// asmtEventId: assessment event id (default 99 = SAT)
export function useCBQuestions(
  test: "rw" | "math" | null,
  domainCds: string | null,
  _skillId?: string | null, // skills are baked into domain filtering on CB side
  asmtEventId: number = 99
) {
  return useQuery({
    queryKey: ["cb-questions", test, domainCds, asmtEventId],
    queryFn: async (): Promise<NormalizedQuestion[]> => {
      // Step 1: Get question list (external_ids)
      const listBody = {
        asmtEventId,
        test: test === "math" ? 2 : 1,
        domain: domainCds || "",
      };

      const questionList: CBQuestionListItem[] = await proxyFetch("get-questions", listBody);

      if (!Array.isArray(questionList) || questionList.length === 0) {
        return [];
      }

      // Step 2: Fetch details for each question (batch with concurrency limit)
      const BATCH_SIZE = 8;
      const results: NormalizedQuestion[] = [];

      for (let i = 0; i < questionList.length; i += BATCH_SIZE) {
        const batch = questionList.slice(i, i + BATCH_SIZE);
        const details = await Promise.allSettled(
          batch.map((q) =>
            proxyFetch("get-question", { external_id: q.external_id, ibn: q.ibn })
          )
        );

        for (const d of details) {
          if (d.status === "fulfilled") {
            const normalized = normalizeDetail(d.value as CBQuestionDetail);
            if (normalized) results.push(normalized);
          }
        }
      }

      return results;
    },
    enabled: !!test && !!domainCds,
    staleTime: 10 * 60 * 1000,
  });
}