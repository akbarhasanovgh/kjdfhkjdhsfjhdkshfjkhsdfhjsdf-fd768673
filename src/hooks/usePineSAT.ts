import { useQuery } from "@tanstack/react-query";

export interface PineSATQuestion {
  id: string;
  domain: string;
  difficulty: string;
  visuals: { type: string; svg_content: string };
  question: {
    choices: Record<string, string>;
    question: string;
    paragraph: string;
    explanation: string;
    correct_answer: string; // "A", "B", "C", "D"
  };
}

export type SATSection = "ENGLISH" | "MATH";

// Normalized format for the question runner
export interface NormalizedQuestion {
  id: string;
  domain: string;
  skill: string;
  difficulty: string;
  question_text: string;
  passage_text: string;
  options: string[];
  correct_answer: number; // index 0-3
  explanation: string;
  svg_content?: string; // For math visuals
}

const LETTER_TO_INDEX: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };

export function normalizePineSATQuestion(q: PineSATQuestion): NormalizedQuestion {
  const choices = q.question.choices;
  const options = [choices.A, choices.B, choices.C, choices.D].filter(Boolean);
  const hasSvg = q.visuals?.type !== "null" && q.visuals?.svg_content !== "null" && q.visuals?.svg_content;

  return {
    id: q.id,
    domain: q.domain,
    skill: q.domain,
    difficulty: q.difficulty,
    question_text: q.question.question,
    passage_text: q.question.paragraph === "null" ? "" : q.question.paragraph,
    options,
    correct_answer: LETTER_TO_INDEX[q.question.correct_answer] ?? 0,
    explanation: q.question.explanation,
    svg_content: hasSvg ? q.visuals.svg_content : undefined,
  };
}

async function fetchPineSAT(params: {
  section?: SATSection;
  domain?: string;
  limit?: number;
}): Promise<PineSATQuestion[]> {
  const queryParams: Record<string, string> = {
    section: params.section || "ENGLISH",
    limit: String(params.limit || 50),
  };
  if (params.domain) {
    queryParams.domain = params.domain;
  }

  const url = new URL(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/pinesat-proxy`);
  Object.entries(queryParams).forEach(([k, v]) => url.searchParams.set(k, v));

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch PineSAT questions: ${response.status}`);
  }

  return response.json();
}

// Fetch counts for a given SAT section
export function usePineSATCounts(section: SATSection = "ENGLISH") {
  return useQuery({
    queryKey: ["pinesat-counts", section],
    queryFn: async () => {
      const questions = await fetchPineSAT({ section, limit: 5000 });
      const counts: Record<string, number> = {};
      questions.forEach((q) => {
        counts[q.domain] = (counts[q.domain] || 0) + 1;
      });
      return { counts, total: questions.length };
    },
    staleTime: 5 * 60 * 1000,
  });
}

// Fetch questions for a specific domain when user starts practice
export function usePineSATQuestions(section: SATSection, domain: string | null, limit = 5000) {
  return useQuery({
    queryKey: ["pinesat-questions", section, domain, limit],
    queryFn: async () => {
      const questions = await fetchPineSAT({
        section,
        domain: domain || undefined,
        limit,
      });
      return questions.map(normalizePineSATQuestion);
    },
    enabled: !!domain,
    staleTime: 0,
  });
}
