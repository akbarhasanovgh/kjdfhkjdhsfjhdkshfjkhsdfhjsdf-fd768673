import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ChevronLeft,
  ChevronRight,
  Bookmark,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Clock,
  ArrowLeft,
  Bot,
  Send,
  X,
  Sparkles,
  Loader2,
  Highlighter,
  LayoutGrid,
  FunctionSquare,
  Brain,
  Flag,
} from "lucide-react";
import { ReportQuestionDialog } from "@/components/learning/ReportQuestionDialog";
import { DesmosCalculator } from "./DesmosCalculator";
import { FocusToolFloating } from "@/components/focus/FocusTool";
import { NormalizedQuestion } from "@/hooks/usePineSAT";
import { useSaveMockTestResult } from "@/hooks/useMockTests";
import { useSATAttempts, useSaveSATAttempt, useToggleSATMark } from "@/hooks/useSATAttempts";
import { useAuth } from "@/lib/auth";
import { stripMarkdown } from "@/lib/stripMarkdown";
import { useProfile } from "@/hooks/useProfile";
import { useAIAdvisor } from "@/hooks/useAIAdvisor";
import { useSubscription } from "@/hooks/useSubscription";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { MathRenderer, MathBlock } from "@/components/learning/MathRenderer";
import { SelectableTextSurface } from "@/components/learning/SelectableTextSurface";
import { StorySelectionLookup } from "@/components/experiments/StorySelectionLookup";
import { triggerSeasonalBurst } from "@/lib/seasonalBurst";

// Detects if a question references "underlined" text and underlines the matching portion in the passage.
function PassageWithUnderline({ passage, question, options }: { passage: string; question: string; options: string[] }) {
  const mentionsUnderline = /underline/i.test(question);

  if (!mentionsUnderline || options.length === 0) {
    return <>{passage}</>;
  }

  const normalize = (s: string) => s.replace(/[,;:'"]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  const normalizedPassage = normalize(passage);

  let bestMatch = "";
  let bestStart = -1;
  let bestEnd = -1;

  for (const opt of options) {
    const trimmed = opt.trim();
    if (trimmed.length < 5) continue;

    const exactIdx = passage.indexOf(trimmed);
    if (exactIdx !== -1 && trimmed.length > bestMatch.length) {
      bestMatch = trimmed;
      bestStart = exactIdx;
      bestEnd = exactIdx + trimmed.length;
      continue;
    }

    const normalizedOpt = normalize(trimmed);
    const fuzzyIdx = normalizedPassage.indexOf(normalizedOpt);
    if (fuzzyIdx !== -1 && trimmed.length > bestMatch.length) {
      let origStart = -1;
      for (let i = 0; i < passage.length; i++) {
        const normalized = normalize(passage.slice(0, i + 1));
        if (origStart === -1 && normalized.length >= fuzzyIdx + 1) {
          origStart = Math.max(0, i - (normalized.length - fuzzyIdx - 1));
        }
        if (normalized.length >= fuzzyIdx + normalizedOpt.length) {
          bestMatch = passage.slice(origStart, i + 1);
          bestStart = origStart;
          bestEnd = i + 1;
          break;
        }
      }
    }
  }

  if (bestStart === -1 || !bestMatch) {
    return <>{passage}</>;
  }

  const before = passage.slice(0, bestStart);
  const after = passage.slice(bestEnd);

  return (
    <>
      {before}
      <span className="underline decoration-2 decoration-amber-500/70 underline-offset-[3px] font-medium bg-amber-400/15 px-0.5 rounded">
        {bestMatch}
      </span>
      {after}
    </>
  );
}

interface SkillQuestionRunnerProps {
  examType: string;
  domain: string;
  skill: string;
  questions: NormalizedQuestion[];
  onExit: () => void;
  /** Optional starting question index (used to restore the user's place after refresh). */
  initialIndex?: number;
  /** Optional callback fired whenever the active question index changes — used to persist place to URL. */
  onIndexChange?: (idx: number) => void;
}

export function SkillQuestionRunner({ examType, domain, skill, questions, onExit, initialIndex = 0, onIndexChange }: SkillQuestionRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.max(0, Math.min(initialIndex, Math.max(0, questions.length - 1)))
  );
  // ── HISTORY (drives the question grid panel — persists across revisits) ──
  // answers: only stores the FINAL (correct) answer index per question
  const [answers, setAnswers] = useState<Record<number, number>>({});
  // wrongTried[questionIdx] = Set of option indices the user tried and got wrong (history)
  const [wrongTried, setWrongTried] = useState<Record<number, Set<number>>>({});
  // attemptCounts[questionIdx] = total attempts on this question across all sessions
  const [attemptCounts, setAttemptCounts] = useState<Record<number, number>>({});

  // ── LIVE ATTEMPT (current visit only — fully resets on navigation) ──
  // The user can always re-solve from scratch when revisiting a question.
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [liveWrong, setLiveWrong] = useState<Set<number>>(new Set());
  const [liveSolved, setLiveSolved] = useState(false);
  const [checkResult, setCheckResult] = useState<"correct" | "incorrect" | null>(null);
  const [marked, setMarked] = useState<Set<number>>(new Set());
  const [testComplete, setTestComplete] = useState(false);
  const [questionStartTime, setQuestionStartTime] = useState(Date.now());
  const [questionElapsed, setQuestionElapsed] = useState(0);
  const [showAI, setShowAI] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [showGrid, setShowGrid] = useState(false);
  const [highlightMode, setHighlightMode] = useState(false);
  const passageLookupRef = useRef<HTMLDivElement>(null);
  const [desmosOpen, setDesmosOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval>>();
  const aiChatEndRef = useRef<HTMLDivElement>(null);

  const { user } = useAuth();
  const { profile } = useProfile();
  const { messages: aiMessages, isLoading: aiLoading, sendMessage: aiSend, clearMessages: aiClear } = useAIAdvisor(profile || null);
  const { canPerformAction, getLimits } = useSubscription();

  const { mutate: saveResult } = useSaveMockTestResult();
  const { mutate: saveAttempt } = useSaveSATAttempt();
  const { mutate: toggleMarkRemote } = useToggleSATMark();

  const examTypeKey = examType === "sat-math" ? "sat-math" : "sat-english";
  const questionIds = questions.map((q) => q.id);
  const { data: savedAttempts = {} } = useSATAttempts(examTypeKey, questionIds);

  // Hydrate from saved attempts: fill `answers` for correct ones, attempt counts, and marked set.
  // We never restore `selectedOption` — revisits start clean so user can re-analyze.
  useEffect(() => {
    if (!savedAttempts || Object.keys(savedAttempts).length === 0) return;
    setAnswers((prev) => {
      const next = { ...prev };
      questions.forEach((q, idx) => {
        const att = savedAttempts[q.id];
        if (att && att.is_correct && next[idx] === undefined) {
          next[idx] = att.selected_answer;
        }
      });
      return next;
    });
    setAttemptCounts((prev) => {
      const next = { ...prev };
      questions.forEach((q, idx) => {
        const att = savedAttempts[q.id];
        if (att && next[idx] === undefined) {
          next[idx] = att.attempts_count;
        }
      });
      return next;
    });
    setMarked((prev) => {
      const next = new Set(prev);
      questions.forEach((q, idx) => {
        const att = savedAttempts[q.id];
        if (att?.is_marked) next.add(idx);
      });
      return next;
    });
  }, [savedAttempts, questions]);

  // Per-question timer
  useEffect(() => {
    setQuestionStartTime(Date.now());
    setQuestionElapsed(0);
  }, [currentIndex]);

  // Persist current index to parent (so URL/refresh keeps the user's place).
  useEffect(() => {
    onIndexChange?.(currentIndex);
  }, [currentIndex, onIndexChange]);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setQuestionElapsed(Math.floor((Date.now() - questionStartTime) / 1000));
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [questionStartTime]);

  // Auto-scroll AI chat
  useEffect(() => {
    aiChatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [aiMessages]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const current = questions[currentIndex];
  const totalQuestions = questions.length;
  const isMath = examType === "sat-math";
  const isSolved = liveSolved; // current attempt locked only after solving in THIS visit

  // Subject-specific accent
  const accent = isMath
    ? { text: "text-orange-500", bg: "bg-orange-500/10", ring: "ring-orange-500/20", solid: "bg-orange-500", glow: "bg-orange-500/30" }
    : { text: "text-sky-500", bg: "bg-sky-500/10", ring: "ring-sky-500/20", solid: "bg-sky-500", glow: "bg-sky-500/30" };

  const handleSelectOption = (idx: number) => {
    if (liveSolved) return; // locked once correctly solved IN THIS visit
    if (liveWrong.has(idx)) return; // can't re-pick a wrong choice in this visit
    setSelectedOption(idx);
    setCheckResult(null);
  };

  const handleCheck = () => {
    if (selectedOption === null || !current) return;
    const correct = selectedOption === current.correct_answer;

    // Update history (panel) — count this attempt
    setAttemptCounts((prev) => ({
      ...prev,
      [currentIndex]: (prev[currentIndex] ?? 0) + 1,
    }));

    if (correct) {
      // History: mark solved
      setAnswers((prev) => ({ ...prev, [currentIndex]: selectedOption }));
      // Live: lock current attempt
      setLiveSolved(true);
      setCheckResult("correct");

      // 🌸 Seasonal celebration — burst petals/leaves/snow/sunrays from the
      // correct option. Wait one frame so the option's "correct" styling is
      // already applied (looks more cohesive). Honors prefers-reduced-motion.
      const idx = selectedOption;
      requestAnimationFrame(() => {
        const btn = document.querySelector<HTMLElement>(
          `[data-option-idx="${idx}"]`,
        );
        const badge = btn?.querySelector<HTMLElement>("[data-option-badge]");
        triggerSeasonalBurst({
          from: badge ?? btn,
          count: 6,
          spread: 0.55,
          ttl: 950,
        });
      });
    } else {
      // History: remember wrong choice across sessions
      setWrongTried((prev) => {
        const set = new Set(prev[currentIndex] ?? []);
        set.add(selectedOption);
        return { ...prev, [currentIndex]: set };
      });
      // Live: disable that option for this attempt
      setLiveWrong((prev) => {
        const set = new Set(prev);
        set.add(selectedOption);
        return set;
      });
      setCheckResult("incorrect");
      setSelectedOption(null);
    }

    if (user) {
      saveAttempt({
        question_id: current.id,
        exam_type: examTypeKey,
        domain,
        selected_answer: selectedOption,
        correct_answer: current.correct_answer,
      });
    }
  };

  // On question change: fully reset the LIVE attempt so the user can re-solve from zero.
  // History (answers/wrongTried/attemptCounts) is preserved for the grid panel.
  useEffect(() => {
    setSelectedOption(null);
    setCheckResult(null);
    setLiveWrong(new Set());
    setLiveSolved(false);
  }, [currentIndex]);

  const toggleMark = () => {
    if (!current) return;
    const willMark = !marked.has(currentIndex);
    setMarked((prev) => {
      const s = new Set(prev);
      willMark ? s.add(currentIndex) : s.delete(currentIndex);
      return s;
    });
    if (user) {
      toggleMarkRemote({
        question_id: current.id,
        exam_type: examTypeKey,
        domain,
        is_marked: willMark,
        correct_answer: current.correct_answer,
      });
    }
  };

  const jumpTo = (idx: number) => {
    setCurrentIndex(idx);
    setShowGrid(false);
  };

  const calculateResults = useCallback(() => {
    let correct = 0;
    questions.forEach((q, idx) => {
      if (answers[idx] === q.correct_answer) correct++;
    });
    return {
      correct,
      total: totalQuestions,
      percentage: Math.round((correct / totalQuestions) * 100),
    };
  }, [answers, questions, totalQuestions]);

  const handleSubmit = () => {
    clearInterval(timerRef.current);
    setTestComplete(true);
    const results = calculateResults();
    saveResult(
      {
        test_type: "sat" as any,
        section: `${domain}`,
        score: results.correct,
        max_score: results.total,
        correct_answers: results.correct,
        total_questions: results.total,
        time_taken_seconds: questionElapsed,
      },
      {
        onSuccess: () => toast.success("Natijalar saqlandi!"),
        onError: () => toast.error("Natijalarni saqlashda xatolik"),
      }
    );
  };

  const handleAskAI = async (customPrompt?: string) => {
    if (!current) return;
    if (!user) {
      toast.error("AI Ustozdan foydalanish uchun tizimga kiring");
      return;
    }

    if (!canPerformAction('ai_requests')) {
      const limits = getLimits();
      toast.error(`AI so'rovlar limiti tugadi (${limits.ai_requests.used}/${limits.ai_requests.max}). Obunangizni yangilang.`);
      return;
    }

    const questionContext = `
QUESTION CONTEXT (use this to explain, don't show raw data to the user):
Test type: ${isMath ? "SAT Math" : "SAT English"}
Domain: ${domain}
Difficulty: ${current.difficulty}
${current.passage_text ? `Passage: ${current.passage_text.substring(0, 500)}...` : ""}
Question: ${current.question_text}
Options: ${current.options.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join(" | ")}
Correct answer: ${String.fromCharCode(65 + current.correct_answer)}) ${current.options[current.correct_answer]}
${selectedOption !== null ? `Student's current selection: ${String.fromCharCode(65 + selectedOption)}) ${current.options[selectedOption]}` : ""}
${(wrongTried[currentIndex]?.size ?? 0) > 0 ? `Student previously tried (incorrect): ${Array.from(wrongTried[currentIndex]).map(i => String.fromCharCode(65 + i)).join(", ")}` : ""}

IMPORTANT: Explain this question step-by-step in clear, simple English. If the student answered incorrectly, explain why their answer is wrong and why the correct answer is right. FORMATTING: Never use **, ##, ###. Write in plain text only.`;

    const prompt = customPrompt || "Explain this question to me step by step";
    aiSend(prompt, prompt, questionContext);
  };

  const handleAISubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim() || aiLoading) return;
    handleAskAI(aiInput.trim());
    setAiInput("");
  };

  const getDifficultyChip = (diff?: string) => {
    switch (diff?.toLowerCase()) {
      case "easy":
        return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/30";
      case "medium":
        return "bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/30";
      case "hard":
        return "bg-rose-500/15 text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/30";
      default:
        return "bg-secondary/70 text-muted-foreground ring-1 ring-border/60";
    }
  };

  const getGridCell = (idx: number) => {
    const isCurrent = idx === currentIndex;
    const solved = answers[idx] !== undefined;
    const triedWrong = (wrongTried[idx]?.size ?? 0) > 0;
    const totalAttempts = attemptCounts[idx] ?? 0;
    const isMarked = marked.has(idx);
    const ring = isCurrent ? "ring-2 ring-offset-2 ring-offset-background" : "";

    // Marked (belgilangan) takes top priority — distinct violet so users instantly find bookmarks
    if (isMarked) {
      return cn(
        "bg-violet-500/15 text-violet-600 dark:text-violet-300 ring-1 ring-violet-500/40",
        ring
      );
    }
    if (solved) {
      // Correct on first try → green; correct after wrong attempts → yellow
      const firstTry = totalAttempts <= 1 && !triedWrong;
      const cls = firstTry
        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/30"
        : "bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/30";
      return cn(cls, ring);
    }
    if (triedWrong) {
      // Attempted but not yet correct → red
      return cn("bg-rose-500/15 text-rose-600 dark:text-rose-400 ring-1 ring-rose-500/30", ring);
    }
    if (testComplete) {
      return "bg-secondary/60 text-muted-foreground";
    }
    if (isCurrent) return "bg-foreground text-background";
    return "bg-secondary/60 text-muted-foreground hover:bg-secondary";
  };

  // ── Results screen ──
  if (testComplete) {
    const results = calculateResults();
    const passed = results.percentage >= 70;
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 py-5 sm:py-8">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            {/* Hero result card */}
            <div className="relative rounded-3xl border border-border/60 bg-card/70 backdrop-blur-xl overflow-hidden mb-6">
              <div
                className={cn(
                  "absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-50",
                  passed ? "bg-emerald-500/40" : "bg-amber-500/40"
                )}
              />
              <div className="relative p-8 text-center">
                <div
                  className={cn(
                    "mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-5 ring-1",
                    passed
                      ? "bg-emerald-500/15 ring-emerald-500/30"
                      : "bg-amber-500/15 ring-amber-500/30"
                  )}
                >
                  {passed ? (
                    <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                  ) : (
                    <RotateCcw className="h-8 w-8 text-amber-500" />
                  )}
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground mb-1">
                  {domain}
                </p>
                <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-6">
                  Test tugadi
                </h1>

                <div className="grid grid-cols-3 gap-3 mb-6 max-w-md mx-auto">
                  {[
                    { label: "Ball", value: `${results.percentage}%`, tint: "text-sky-500" },
                    { label: "To'g'ri", value: results.correct, tint: "text-emerald-500" },
                    { label: "Noto'g'ri", value: results.total - results.correct, tint: "text-rose-500" },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="rounded-2xl border border-border/60 bg-background/60 backdrop-blur-sm py-4"
                    >
                      <p className={cn("text-3xl font-semibold tracking-tight tabular-nums", s.tint)}>
                        {s.value}
                      </p>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mt-1">
                        {s.label}
                      </p>
                    </div>
                  ))}
                </div>

                <Button
                  onClick={onExit}
                  className="rounded-full h-11 px-6 bg-foreground text-background hover:bg-foreground/90 font-medium"
                >
                  Testlarga qaytish
                </Button>
              </div>
            </div>

            {/* Answer review */}
            <div className="rounded-3xl border border-border/60 bg-card/70 backdrop-blur-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-border/60 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-violet-500/10 ring-1 ring-violet-500/20 flex items-center justify-center">
                  <LayoutGrid className="h-4 w-4 text-violet-500" />
                </div>
                <h2 className="text-base font-semibold tracking-tight">Javoblar tahlili</h2>
              </div>
              <div className="p-4 sm:p-5 space-y-3">
                {questions.map((q, idx) => {
                  const userAnswer = answers[idx];
                  const isCorrect = userAnswer === q.correct_answer;
                  return (
                    <div
                      key={q.id}
                      className={cn(
                        "rounded-2xl border p-4",
                        isCorrect
                          ? "border-emerald-500/30 bg-emerald-500/5"
                          : "border-rose-500/30 bg-rose-500/5"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={cn(
                            "w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ring-1",
                            isCorrect
                              ? "bg-emerald-500/15 ring-emerald-500/30"
                              : "bg-rose-500/15 ring-rose-500/30"
                          )}
                        >
                          {isCorrect ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-rose-500" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <p className="font-medium text-sm leading-relaxed">
                            <span className="text-muted-foreground mr-1.5">Q{idx + 1}.</span>
                            <MathRenderer text={q.question_text} />
                          </p>
                          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                            To'g'ri: <MathRenderer text={q.options[q.correct_answer]} />
                          </p>
                          {userAnswer !== undefined && userAnswer !== q.correct_answer && (
                            <p className="text-xs text-rose-600 dark:text-rose-400">
                              Sizning javob: <MathRenderer text={q.options[userAnswer]} />
                            </p>
                          )}
                          {userAnswer === undefined && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                              Javob berilmagan
                            </p>
                          )}
                          {q.explanation && (
                            <div className="mt-2 rounded-xl bg-secondary/60 border border-border/40 p-3 text-xs leading-relaxed text-muted-foreground">
                              <MathRenderer text={q.explanation} />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // ── Main test interface ──
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Top bar (glassmorphic) ── */}
      <div className="sticky top-0 z-20 border-b border-border/60 bg-background/85 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
          {/* Left: back + meta */}
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={onExit}
              className="rounded-full h-9 px-3 text-xs font-medium gap-1.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Orqaga</span>
            </Button>
          </div>

          {/* Center: question counter */}
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => currentIndex > 0 && setCurrentIndex((i) => i - 1)}
              disabled={currentIndex === 0}
              className="rounded-full h-8 w-8"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <button
              onClick={() => setShowGrid(!showGrid)}
              className={cn(
                "h-8 px-3.5 rounded-full text-sm font-semibold tabular-nums transition-colors flex items-center gap-1.5",
                showGrid
                  ? "bg-foreground text-background"
                  : "bg-secondary/70 text-foreground hover:bg-secondary border border-border/60"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5 opacity-70" />
              {currentIndex + 1}
              <span className="opacity-50">/</span>
              <span className="opacity-70">{totalQuestions}</span>
            </button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => currentIndex < totalQuestions - 1 && setCurrentIndex((i) => i + 1)}
              disabled={currentIndex === totalQuestions - 1}
              className="rounded-full h-8 w-8"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Right: actions */}
          <div className="flex items-center gap-1">
            {current?.difficulty && (
              <span
                className={cn(
                  "hidden sm:inline-flex h-7 items-center px-2.5 rounded-full text-[10px] font-semibold uppercase tracking-wider",
                  getDifficultyChip(current.difficulty)
                )}
              >
                {current.difficulty}
              </span>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setFocusOpen((p) => !p)}
              className={cn(
                "rounded-full h-8 w-8",
                focusOpen && "bg-violet-500/15 text-violet-600 dark:text-violet-400 hover:bg-violet-500/20"
              )}
              title="Fokus rejimi"
            >
              <Brain className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setHighlightMode((p) => !p)}
              className={cn(
                "rounded-full h-8 w-8",
                highlightMode && "bg-amber-500/15 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
              )}
              title="Highlight"
            >
              <Highlighter className="h-3.5 w-3.5" />
            </Button>
            {isMath && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setDesmosOpen((p) => !p)}
                className={cn(
                  "rounded-full h-8 w-8",
                  desmosOpen && "bg-orange-500/15 text-orange-600 dark:text-orange-400 hover:bg-orange-500/20"
                )}
                title="Desmos kalkulyator"
              >
                <FunctionSquare className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleMark}
              className={cn(
                "rounded-full h-8 w-8",
                marked.has(currentIndex) &&
                  "bg-amber-500/15 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
              )}
              title="Belgilash"
            >
              <Bookmark
                className={cn(
                  "h-3.5 w-3.5",
                  marked.has(currentIndex) && "fill-current"
                )}
              />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setReportOpen(true)}
              className="rounded-full h-8 w-8 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
              title="Savol haqida hisobot"
            >
              <Flag className="h-3.5 w-3.5" />
            </Button>
            <div className="hidden sm:flex items-center gap-1.5 h-8 px-3 rounded-full bg-secondary/60 border border-border/60 text-[11px] font-medium text-muted-foreground tabular-nums">
              <Clock className="h-3 w-3" />
              {formatTime(questionElapsed)}
            </div>
          </div>
        </div>
      </div>

      {/* ── Question Grid Dropdown ── */}
      <AnimatePresence>
        {showGrid && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="border-b border-border/60 bg-card/90 backdrop-blur-xl overflow-hidden sticky top-14 z-10"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-5 py-4">
              <div className="flex items-center justify-between mb-2 gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Savollar
                </p>
                <div className="flex items-center gap-x-3 gap-y-1.5 text-[10px] text-muted-foreground flex-wrap justify-end">
                  <span className="flex items-center gap-1.5" title="Birinchi urinishda to'g'ri">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> To'g'ri
                  </span>
                  <span className="flex items-center gap-1.5" title="Bir nechta urinishdan keyin to'g'ri">
                    <span className="w-2 h-2 rounded-full bg-amber-500" /> Urinish bilan
                  </span>
                  <span className="flex items-center gap-1.5" title="Hali to'g'ri javob topilmagan">
                    <span className="w-2 h-2 rounded-full bg-rose-500" /> Noto'g'ri
                  </span>
                  <span
                    className="flex items-center gap-1.5"
                    title="Keyinroq qaytib ko'rib chiqish uchun belgilangan savollar"
                  >
                    <span className="w-2 h-2 rounded-full bg-violet-500" /> Belgilangan
                  </span>
                  <span className="flex items-center gap-1.5" title="Hozir ochilgan savol">
                    <span className="w-2 h-2 rounded-full bg-foreground" /> Joriy
                  </span>
                </div>
              </div>
              <div className="mb-3" />
              <div className="grid grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-1.5">
                {questions.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => jumpTo(idx)}
                    className={cn(
                      "h-9 rounded-xl text-[11px] font-semibold tabular-nums transition-all",
                      getGridCell(idx)
                    )}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Main content area ── */}
      <div className="flex-1 flex overflow-hidden">
        <div className={cn("flex-1 overflow-y-auto", showAI ? "hidden lg:block" : "")}>
          <div className="max-w-6xl mx-auto w-full px-3 sm:px-5 py-4 sm:py-5">
            {/* Domain breadcrumb */}
            <div className="mb-4 flex items-center gap-2 text-xs font-medium text-foreground/80">
              {domain}
            </div>

            <div data-question-capture-root className={cn("grid gap-4", current?.passage_text ? "lg:grid-cols-2" : "")}>
              {/* Passage panel */}
              {current?.passage_text ? (
                <div className="rounded-3xl border border-border/60 bg-card/70 backdrop-blur-xl flex flex-col overflow-hidden">
                  <div className="px-5 pt-4 pb-2 flex items-center justify-between border-b border-border/40">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      Passage
                    </p>
                    {highlightMode && (
                      <span className="inline-flex items-center gap-1 h-6 px-2 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/30 text-[10px] font-semibold uppercase">
                        <Highlighter className="h-3 w-3" /> Highlight
                      </span>
                    )}
                  </div>
                  <div className="p-5 flex-1">
                    <ScrollArea className="h-[320px] lg:h-[calc(100vh-260px)]">
                      {current?.svg_content && (
                        <div
                          className="cb-diagram mb-4"
                          dangerouslySetInnerHTML={{ __html: current.svg_content }}
                        />
                      )}
                      <div ref={passageLookupRef} className="relative">
                        <SelectableTextSurface
                          highlightEnabled={highlightMode}
                          source={isMath ? "sat_math_test" : "sat_test"}
                          sourceContext={`${domain} — ${skill}`}
                          examType="sat"
                          resetKey={`${current.id}-${currentIndex}`}
                          disableVocab
                          className="text-[15px] leading-[1.7] whitespace-pre-wrap pr-3 text-foreground/90"
                        >
                          <PassageWithUnderline
                            passage={current.passage_text}
                            question={current.question_text || ""}
                            options={current.options || []}
                          />
                        </SelectableTextSurface>
                        {!isMath && !highlightMode && (
                          <StorySelectionLookup
                            containerRef={passageLookupRef}
                            examType="sat"
                            sourceContext={`${domain} — ${skill}`}
                          />
                        )}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              ) : null}

              {/* Question panel */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentIndex}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.18 }}
                  className="flex flex-col"
                >
                  <div className="rounded-3xl border border-border/60 bg-card/70 backdrop-blur-xl flex-1 flex flex-col overflow-hidden">
                    <div className="px-5 pt-4 pb-2 flex items-center justify-between border-b border-border/40">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Question {currentIndex + 1}
                      </p>
                      <span className="text-[10px] text-muted-foreground tabular-nums">
                        {formatTime(questionElapsed)}
                      </span>
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      {current?.svg_content && !current?.passage_text && (
                        <div
                          className="cb-diagram mb-5"
                          dangerouslySetInnerHTML={{ __html: current.svg_content }}
                        />
                      )}
                      {highlightMode && (
                        <div className="mb-3 inline-flex self-start items-center gap-1 h-6 px-2 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/30 text-[10px] font-semibold uppercase">
                          <Highlighter className="h-3 w-3" /> Highlight
                        </div>
                      )}
                      <SelectableTextSurface
                        highlightEnabled={highlightMode}
                        source={isMath ? "sat_math_test" : "sat_test"}
                        sourceContext={`${domain} — ${skill}`}
                        examType="sat"
                        disableVocab={isMath}
                        resetKey={`q-${current?.id}-${currentIndex}`}
                        className="flex-1 flex flex-col"
                      >
                        <p className="text-[15px] sm:text-base font-medium mb-5 leading-relaxed text-foreground">
                          <MathBlock text={current?.question_text || ""} />
                        </p>

                        <div className="space-y-2 flex-1">
                          {current?.options.map((option, idx) => {
                            const wasTriedWrong = liveWrong.has(idx);
                            const isSelected = selectedOption === idx;
                            const isCorrect = idx === current.correct_answer;
                            const isFinalCorrect = isSolved && isCorrect;

                            let surface =
                              "border-border/60 bg-background/60 hover:border-foreground/30 hover:bg-secondary/40";
                            let badge = "border-border bg-background text-foreground/70";

                            if (isFinalCorrect) {
                              surface = "border-emerald-500/40 bg-emerald-500/8";
                              badge = "border-emerald-500/40 bg-emerald-500 text-white";
                            } else if (wasTriedWrong) {
                              surface = "border-rose-500/40 bg-rose-500/5 opacity-70";
                              badge = "border-rose-500/40 bg-rose-500 text-white";
                            } else if (isSelected) {
                              surface = cn("border-transparent ring-2", isMath ? "ring-orange-500/50 bg-orange-500/5" : "ring-sky-500/50 bg-sky-500/5");
                              badge = cn(
                                "border-transparent text-white",
                                isMath ? "bg-orange-500" : "bg-sky-500"
                              );
                            } else if (isSolved) {
                              // Already-solved view: dim non-correct options
                              surface = "border-border/40 opacity-50";
                            }

                            const disabled = isSolved || wasTriedWrong;

                            return (
                              <button
                                key={idx}
                                data-option-idx={idx}
                                onClick={() => handleSelectOption(idx)}
                                disabled={disabled}
                                className={cn(
                                  "w-full text-left p-3.5 rounded-2xl border transition-all duration-200 min-h-[52px] flex items-center gap-3 group",
                                  surface,
                                  disabled && "cursor-default"
                                )}
                              >
                                <div
                                  data-option-badge="true"
                                  className={cn(
                                    "w-7 h-7 rounded-full border flex items-center justify-center font-semibold text-xs shrink-0 transition-all",
                                    badge
                                  )}
                                >
                                  {isFinalCorrect ? (
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  ) : wasTriedWrong ? (
                                    <XCircle className="h-3.5 w-3.5" />
                                  ) : (
                                    String.fromCharCode(65 + idx)
                                  )}
                                </div>
                                <span className="text-sm text-foreground/90 leading-relaxed">
                                  <MathRenderer text={option} />
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </SelectableTextSurface>

                      {/* Incorrect feedback — small inline hint */}
                      {checkResult === "incorrect" && !isSolved && (
                        <div className="mt-4 p-3.5 rounded-2xl border border-rose-500/30 bg-rose-500/5 flex items-start gap-2.5">
                          <XCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                          <div className="text-xs leading-relaxed text-foreground/85">
                            <p className="font-semibold text-rose-600 dark:text-rose-400 mb-0.5">
                              Noto'g'ri javob
                            </p>
                            <p className="text-muted-foreground">
                              Bu variant noto'g'ri. Boshqa javobni tanlang va yana urinib ko'ring.
                              {liveWrong.size >= 2 && current?.explanation && (
                                <span className="block mt-1.5 text-foreground/80">
                                  Maslahat: <MathRenderer text={current.explanation.slice(0, 160)} />
                                  {current.explanation.length > 160 ? "…" : ""}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Check button */}
                      {selectedOption !== null && !isSolved && (
                        <Button
                          onClick={handleCheck}
                          className={cn(
                            "mt-4 w-full rounded-full h-11 text-sm font-medium",
                            accent.solid,
                            "text-white hover:opacity-90"
                          )}
                        >
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Javobni tekshirish
                        </Button>
                      )}

                      {/* Explanation — only after correctly solved */}
                      {isSolved && current?.explanation && (
                        <div className="mt-5 p-4 rounded-2xl border border-border/60 bg-secondary/40 text-sm">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground mb-2">
                            Tushuntirish
                            {(attemptCounts[currentIndex] ?? 0) > 1 && (
                              <span className="ml-2 text-amber-600 dark:text-amber-400 normal-case tracking-normal">
                                · {attemptCounts[currentIndex]} urinish
                              </span>
                            )}
                          </p>
                          <p className="leading-relaxed text-foreground/90">
                            <MathRenderer text={current.explanation} />
                          </p>
                        </div>
                      )}

                      {/* AI Tutor quick action */}
                      {(isSolved || checkResult === "incorrect") && (
                        <Button
                          onClick={() => {
                            setShowAI(true);
                            if (aiMessages.length === 0) {
                              handleAskAI();
                            }
                          }}
                          variant="outline"
                          className="mt-3 w-full rounded-full h-10 border-border/60 bg-card/60 hover:bg-card text-sm font-medium gap-2"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                          AI Tutor bilan tushuntir
                        </Button>
                      )}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* ── AI Ustoz Panel ── */}
        <AnimatePresence>
          {showAI && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "100%", opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="lg:max-w-[420px] lg:w-[420px] w-full border-l-0 lg:border-l border-border/60 bg-card/80 backdrop-blur-xl flex flex-col h-[calc(100vh-3.5rem-3.5rem)] max-h-[calc(100vh-3.5rem-3.5rem)]"
            >
              {/* AI Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border/60 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="relative w-9 h-9">
                    <div className="absolute inset-0 rounded-2xl bg-violet-500/30 blur-md opacity-60" />
                    <div className="relative w-full h-full rounded-2xl bg-violet-500/15 ring-1 ring-violet-500/30 flex items-center justify-center">
                      <Bot className="h-4 w-4 text-violet-500" />
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-semibold tracking-tight">AI Tutor</p>
                    <p className="text-[10px] text-muted-foreground tabular-nums">
                      {(() => {
                        const l = getLimits();
                        return `${l.ai_requests.used}/${l.ai_requests.max} so'rov`;
                      })()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => aiClear()}
                    className="rounded-full h-8 w-8 text-muted-foreground"
                    title="Chatni tozalash"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowAI(false)}
                    className="rounded-full h-8 w-8"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* AI Messages */}
              <div className="flex-1 overflow-y-auto min-h-0 px-4 py-3">
                {aiMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full py-6 text-center">
                    <div className="relative w-14 h-14 mb-4">
                      <div className="absolute inset-0 rounded-3xl bg-violet-500/30 blur-xl opacity-50" />
                      <div className="relative w-full h-full rounded-2xl bg-violet-500/15 ring-1 ring-violet-500/30 flex items-center justify-center">
                        <Sparkles className="h-6 w-6 text-violet-500" />
                      </div>
                    </div>
                    <p className="text-sm font-semibold mb-1 tracking-tight">AI Tutor</p>
                    <p className="text-xs text-muted-foreground mb-5 max-w-[240px] leading-relaxed">
                      Savol bering yoki quyidagi tezkor amallardan birini tanlang
                    </p>
                    <div className="space-y-2 w-full">
                      {[
                        { emoji: "📖", text: "Explain the question", prompt: "Explain this question to me step by step" },
                        { emoji: "🔍", text: "Analyze answer choices", prompt: "Analyze each answer choice and explain why the correct answer is right" },
                        { emoji: "💡", text: "Teach me the strategy", prompt: "Teach me the general strategy and approach for solving this type of question" },
                      ].map((q) => (
                        <button
                          key={q.text}
                          onClick={() => handleAskAI(q.prompt)}
                          className="w-full text-left text-xs p-3 rounded-2xl border border-border/60 bg-background/60 hover:bg-secondary/60 hover:border-border transition-all flex items-center gap-2.5"
                        >
                          <span className="text-base">{q.emoji}</span>
                          <span className="font-medium">{q.text}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {aiMessages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={cn("text-sm", msg.role === "user" ? "flex justify-end" : "")}
                      >
                        {msg.role === "user" ? (
                          <div className="bg-foreground text-background px-3.5 py-2.5 rounded-2xl rounded-br-md max-w-[85%] text-xs">
                            {msg.content}
                          </div>
                        ) : (
                          <div className="bg-secondary/70 border border-border/40 px-3.5 py-2.5 rounded-2xl rounded-bl-md text-xs leading-relaxed whitespace-pre-wrap">
                            {stripMarkdown(msg.content)}
                          </div>
                        )}
                      </div>
                    ))}
                    {aiLoading && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        AI Tutor yozmoqda...
                      </div>
                    )}
                    <div ref={aiChatEndRef} />
                  </div>
                )}
              </div>

              {/* AI Input */}
              <form
                onSubmit={handleAISubmit}
                className="border-t border-border/60 p-3 shrink-0"
              >
                <div className="flex items-center gap-2 h-11 px-2 pr-1 rounded-full bg-secondary/60 border border-border/60 focus-within:border-violet-500/50 focus-within:bg-background transition-colors">
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Savol bering..."
                    className="flex-1 text-sm px-2 bg-transparent focus:outline-none placeholder:text-muted-foreground"
                    disabled={aiLoading}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={!aiInput.trim() || aiLoading}
                    className="rounded-full h-9 w-9 bg-violet-500 hover:bg-violet-600 text-white"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Footer nav ── */}
      <div className="sticky bottom-0 z-10 border-t border-border/60 bg-background/85 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => currentIndex > 0 && setCurrentIndex((i) => i - 1)}
            disabled={currentIndex === 0}
            className="rounded-full h-9 px-4 text-xs font-medium border-border/60 bg-card/60"
          >
            <ChevronLeft className="h-3.5 w-3.5 mr-1" />
            Oldingi
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant={showAI ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setShowAI(!showAI);
                if (!showAI && aiMessages.length === 0 && (isSolved || (wrongTried[currentIndex]?.size ?? 0) > 0)) {
                  handleAskAI();
                }
              }}
              className={cn(
                "rounded-full h-9 px-4 text-xs font-medium gap-1.5",
                showAI
                  ? "bg-violet-500 hover:bg-violet-600 text-white border-transparent"
                  : "border-border/60 bg-card/60 text-violet-500 dark:text-violet-400"
              )}
            >
              <Bot className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">AI Tutor</span>
            </Button>
            <span className="hidden xs:inline text-[11px] font-medium text-muted-foreground tabular-nums">
              {Object.keys(answers).length}/{totalQuestions}
            </span>
          </div>

          {currentIndex === totalQuestions - 1 ? (
            <Button
              onClick={handleSubmit}
              size="sm"
              className="rounded-full h-9 px-4 text-xs font-medium bg-emerald-500 hover:bg-emerald-600 text-white"
            >
              Topshirish
            </Button>
          ) : (
            <Button
              onClick={() => setCurrentIndex((i) => i + 1)}
              size="sm"
              className="rounded-full h-9 px-4 text-xs font-medium bg-foreground text-background hover:bg-foreground/90"
            >
              Keyingi
              <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          )}
        </div>
      </div>

      {/* Desmos Graphing Calculator (SAT Math) */}
      {isMath && (
        <DesmosCalculator open={desmosOpen} onClose={() => setDesmosOpen(false)} />
      )}

      {/* Focus mode (Pomodoro + binaural / lofi) */}
      {focusOpen && <FocusToolFloating onClose={() => setFocusOpen(false)} />}

      {current && (
        <ReportQuestionDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          question={current}
          examType={examType}
        />
      )}
    </div>
  );
}
