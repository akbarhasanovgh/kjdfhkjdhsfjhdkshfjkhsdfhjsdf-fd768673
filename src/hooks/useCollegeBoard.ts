import { useQuery } from "@tanstack/react-query";
import type { NormalizedQuestion } from "./usePineSAT";

const CB_BASE = "https://qbank-api.collegeboard.org/msreportingquestionbank-prod/questionbank";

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

// CB question response - based on common patterns from EQB
interface CBAnswerOption {
  id: string;
  content: string;
}

interface CBQuestionItem {
  external_id?: string;
  id?: string;
  stem?: string;
  stimulus?: string;
  answerOptions?: CBAnswerOption[];
  correct_answer?: string[];
  rationale?: string;
  difficulty?: string;
  domain?: string;
  skill?: string;
  primaryClassCd?: string;
  keys?: { id: string }[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

// Normalize CB question to our standard format
function normalizeCBQuestion(q: CBQuestionItem): NormalizedQuestion | null {
  try {
    const options = q.answerOptions?.map((o) => o.content) || [];
    if (options.length === 0) return null;

    // Find correct answer index
    let correctIndex = 0;
    if (q.keys && q.keys.length > 0) {
      const correctId = q.keys[0].id;
      correctIndex = q.answerOptions?.findIndex((o) => o.id === correctId) ?? 0;
    } else if (q.correct_answer && q.correct_answer.length > 0) {
      const correctId = q.correct_answer[0];
      correctIndex = q.answerOptions?.findIndex((o) => o.id === correctId) ?? 0;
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

// Try fetching via edge function proxy first, fall back to direct
async function fetchCB(path: string, method: "GET" | "POST" = "GET", body?: unknown) {
  // Try via edge function proxy
  const proxyUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/collegeboard-proxy`;
  
  try {
    const proxyResponse = await fetch(
      method === "GET" ? `${proxyUrl}?action=${path}` : `${proxyUrl}?action=${path}`,
      {
        method: body ? "POST" : "GET",
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
      }
    );
    if (proxyResponse.ok) {
      return proxyResponse.json();
    }
  } catch {
    // Proxy failed, try direct
  }

  // Direct call (may fail due to CORS)
  if (path === "lookup") {
    const response = await fetch(`${CB_BASE}/lookup`);
    if (!response.ok) throw new Error(`CB API error: ${response.status}`);
    return response.json();
  }

  if (path === "get-questions") {
    const response = await fetch(`${CB_BASE}/digital/get-questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`CB API error: ${response.status}`);
    return response.json();
  }

  throw new Error(`Unknown CB path: ${path}`);
}

// Fetch lookup data (domains, skills, difficulties)
export function useCBLookup() {
  return useQuery<CBLookupData>({
    queryKey: ["cb-lookup"],
    queryFn: () => fetchCB("lookup"),
    staleTime: 30 * 60 * 1000,
    retry: 2,
  });
}

// Fetch questions from College Board
export function useCBQuestions(
  test: "rw" | "math" | null,
  domainId: string | null,
  skillId?: string | null
) {
  return useQuery({
    queryKey: ["cb-questions", test, domainId, skillId],
    queryFn: async (): Promise<NormalizedQuestion[]> => {
      const body: Record<string, unknown> = {
        asmts: "99", // SAT
        test: test === "math" ? "2" : "1",
      };
      if (domainId) body.domain = domainId;
      if (skillId) body.skill = skillId;
      body.difficulty = [];

      const data = await fetchCB("get-questions", "POST", body);

      // Parse response - CB returns various formats
      let rawQuestions: CBQuestionItem[] = [];
      if (Array.isArray(data)) {
        rawQuestions = data;
      } else if (data?.questions) {
        rawQuestions = data.questions;
      } else if (data?.data) {
        rawQuestions = data.data;
      } else if (data?.lookupData) {
        // This is a lookup response, not questions
        rawQuestions = [];
      } else {
        // Try to find any array in the response
        for (const key of Object.keys(data || {})) {
          if (Array.isArray(data[key])) {
            rawQuestions = data[key];
            break;
          }
        }
      }

      return rawQuestions
        .map(normalizeCBQuestion)
        .filter((q): q is NormalizedQuestion => q !== null);
    },
    enabled: !!test && !!domainId,
    staleTime: 5 * 60 * 1000,
  });
}
