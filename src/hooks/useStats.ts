// useStats — single source of truth for the user's learning analytics.
// ─────────────────────────────────────────────────────────────────────────────
// Why one hook? React Query dedupes the heavy SAT+vocab+mock queries between
// the Home summary card and the full /stats page so opening either page costs
// ONE round-trip — not three. All math (heatmap buckets, accuracy, streak,
// domain breakdown) happens in JS once, then is memoized per render.
//
// Data sources (all already populated by existing flows — zero new tables):
//   • sat_question_attempts  → every SAT/PineSAT click (correct, wrong, marked)
//   • user_vocab_progress    → flashcard SRS reviews (times_reviewed/correct)
//   • mock_test_results      → completed full mock tests
//
// Cost: 3 SELECTs, all on indexed (user_id, …) columns. 5-minute staleTime
// keeps Home + Stats snappy without burning DB calls.
// ─────────────────────────────────────────────────────────────────────────────

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { fetchAllPages } from "@/lib/supabaseQuery";

export interface SATAttemptRow {
  id: string;
  question_id: string;
  exam_type: string;
  domain: string | null;
  selected_answer: number;
  correct_answer: number;
  is_correct: boolean;
  attempts_count: number;
  is_marked: boolean;
  created_at: string;
  updated_at: string;
}

export interface VocabProgressRow {
  id: string;
  times_reviewed: number;
  times_correct: number;
  last_reviewed_at: string | null;
  next_review_at: string;
}

export interface MockResultRow {
  id: string;
  test_type: string;
  section: string | null;
  score: number;
  max_score: number;
  correct_answers: number;
  total_questions: number;
  time_taken_seconds: number | null;
  created_at: string;
}

export interface DayBucket {
  date: string;            // yyyy-mm-dd
  count: number;           // total questions answered that day
  correct: number;
}

export interface DomainBreakdown {
  domain: string;
  total: number;
  correct: number;
  accuracy: number;        // 0–1
}

export interface StatsResult {
  /* Headline KPIs */
  totalQuestions: number;     // SAT attempts (rows = unique questions touched)
  questionsToday: number;
  accuracy: number;           // 0–1 across all SAT attempts
  currentStreak: number;      // consecutive days with ≥1 activity ending today/yesterday
  longestStreak: number;
  markedCount: number;
  vocabReviewed: number;
  vocabAccuracy: number;      // 0–1
  vocabSaved: number;         // total saved words in user's personal vocab
  vocabSavedToday: number;    // saved today
  vocabLearned: number;       // marked is_learned
  mockCount: number;

  /* Error log */
  wrongQuestions: SATAttemptRow[];     // is_correct=false, sorted newest first
  neverCorrected: SATAttemptRow[];     // subset still uncorrected (= same set today, since once correct the row freezes)

  /* Calendar heatmap (full year, 365 buckets) */
  daily: DayBucket[];                  // chronological, oldest → newest
  totalActiveDays: number;

  /* Per-domain breakdown */
  domains: DomainBreakdown[];

  /* Recent mocks */
  recentMocks: MockResultRow[];
}

interface SavedVocabRow {
  id: string;
  is_learned: boolean | null;
  created_at: string;
}

const EMPTY: StatsResult = {
  totalQuestions: 0,
  questionsToday: 0,
  accuracy: 0,
  currentStreak: 0,
  longestStreak: 0,
  markedCount: 0,
  vocabReviewed: 0,
  vocabAccuracy: 0,
  vocabSaved: 0,
  vocabSavedToday: 0,
  vocabLearned: 0,
  mockCount: 0,
  wrongQuestions: [],
  neverCorrected: [],
  daily: [],
  totalActiveDays: 0,
  domains: [],
  recentMocks: [],
};

function ymd(d: Date): string {
  // Local-date YYYY-MM-DD (not UTC) — heatmap aligns to user's calendar.
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function useStats() {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ["user-stats", user?.id],
    enabled: !!user,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<{ attempts: SATAttemptRow[]; vocabProgress: VocabProgressRow[]; mocks: MockResultRow[]; savedVocab: SavedVocabRow[] }> => {
      if (!user) return { attempts: [], vocabProgress: [], mocks: [], savedVocab: [] };

      // 365-day cut-off — anything older isn't shown on the heatmap or KPIs.
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 365);
      const cutoffISO = cutoff.toISOString();

      const [attempts, vocabProgress, mocks, savedVocab] = await Promise.all([
        fetchAllPages<SATAttemptRow>((from, to) =>
          supabase
            .from("sat_question_attempts")
            .select("id, question_id, exam_type, domain, selected_answer, correct_answer, is_correct, attempts_count, is_marked, created_at, updated_at")
            .eq("user_id", user.id)
            .gte("updated_at", cutoffISO)
            .order("updated_at", { ascending: false })
            .range(from, to)
        ),
        fetchAllPages<VocabProgressRow>((from, to) =>
          supabase
            .from("user_vocab_progress")
            .select("id, times_reviewed, times_correct, last_reviewed_at, next_review_at")
            .eq("user_id", user.id)
            .range(from, to)
        ),
        fetchAllPages<MockResultRow>((from, to) =>
          supabase
            .from("mock_test_results")
            .select("id, test_type, section, score, max_score, correct_answers, total_questions, time_taken_seconds, created_at")
            .eq("user_id", user.id)
            .gte("created_at", cutoffISO)
            .order("created_at", { ascending: false })
            .range(from, to)
        ),
        fetchAllPages<SavedVocabRow>((from, to) =>
          supabase
            .from("user_vocab_words")
            .select("id, is_learned, created_at")
            .eq("user_id", user.id)
            .range(from, to)
        ),
      ]);

      return { attempts, vocabProgress, mocks, savedVocab } as const;
    },
  });

  const stats = useMemo<StatsResult>(() => {
    if (!query.data) return EMPTY;
    const { attempts, vocabProgress, mocks, savedVocab } = query.data;

    /* ── KPIs ────────────────────────────────────────────────────────────── */
    // Skip placeholder rows used only to bookmark before answering.
    const realAttempts = attempts.filter((a) => a.selected_answer !== -1 || a.is_correct);
    const total = realAttempts.length;
    const correct = realAttempts.filter((a) => a.is_correct).length;
    const todayStr = ymd(new Date());
    const questionsToday = realAttempts.filter((a) => ymd(new Date(a.updated_at)) === todayStr).length;

    /* ── Daily buckets (last 365 days, including empty days) ─────────────── */
    const map = new Map<string, DayBucket>();
    for (let i = 364; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = ymd(d);
      map.set(k, { date: k, count: 0, correct: 0 });
    }
    for (const a of realAttempts) {
      const k = ymd(new Date(a.updated_at));
      const b = map.get(k);
      if (b) {
        b.count += 1;
        if (a.is_correct) b.correct += 1;
      }
    }
    const daily = Array.from(map.values());
    const totalActiveDays = daily.filter((b) => b.count > 0).length;

    /* ── Streak (consecutive days with ≥1 activity, ending today or yesterday) ── */
    let currentStreak = 0;
    {
      // Walk backwards from today; allow one-day grace if today is empty.
      const arr = [...daily].reverse(); // newest first
      let started = false;
      for (let i = 0; i < arr.length; i++) {
        if (arr[i].count > 0) { currentStreak += 1; started = true; }
        else if (i === 0 && !started) { /* today empty: keep looking */ continue; }
        else break;
      }
    }
    let longestStreak = 0;
    {
      let run = 0;
      for (const b of daily) {
        if (b.count > 0) { run += 1; if (run > longestStreak) longestStreak = run; }
        else run = 0;
      }
    }

    /* ── Wrong questions / Error log ─────────────────────────────────────── */
    const wrongQuestions = realAttempts
      .filter((a) => !a.is_correct)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    // Once a question is solved correctly, the row is frozen (see useSATAttempts).
    // So every wrong row IS a never-corrected mistake.
    const neverCorrected = wrongQuestions;

    /* ── Marked for review ───────────────────────────────────────────────── */
    const markedCount = attempts.filter((a) => a.is_marked).length;

    /* ── Per-domain breakdown ────────────────────────────────────────────── */
    const dMap = new Map<string, { total: number; correct: number }>();
    for (const a of realAttempts) {
      const key = a.domain || "Boshqa";
      const cur = dMap.get(key) ?? { total: 0, correct: 0 };
      cur.total += 1;
      if (a.is_correct) cur.correct += 1;
      dMap.set(key, cur);
    }
    const domains: DomainBreakdown[] = Array.from(dMap.entries())
      .map(([domain, v]) => ({ domain, ...v, accuracy: v.total ? v.correct / v.total : 0 }))
      .sort((a, b) => b.total - a.total);

    /* ── Vocabulary ──────────────────────────────────────────────────────── */
    const vocabReviewed = vocabProgress.reduce((s, r) => s + (r.times_reviewed || 0), 0);
    const vocabCorrect = vocabProgress.reduce((s, r) => s + (r.times_correct || 0), 0);
    const vocabAccuracy = vocabReviewed ? vocabCorrect / vocabReviewed : 0;
    const vocabSaved = savedVocab.length;
    const vocabSavedToday = savedVocab.filter((w) => ymd(new Date(w.created_at)) === todayStr).length;
    const vocabLearned = savedVocab.filter((w) => w.is_learned).length;

    return {
      totalQuestions: total,
      questionsToday,
      accuracy: total ? correct / total : 0,
      currentStreak,
      longestStreak,
      markedCount,
      vocabReviewed,
      vocabAccuracy,
      vocabSaved,
      vocabSavedToday,
      vocabLearned,
      mockCount: mocks.length,
      wrongQuestions,
      neverCorrected,
      daily,
      totalActiveDays,
      domains,
      recentMocks: mocks.slice(0, 5),
    };
  }, [query.data]);

  return { ...query, stats };
}
