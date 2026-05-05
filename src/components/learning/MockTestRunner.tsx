import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from "lucide-react";
import { MockTest } from "@/data/mockTestQuestions";
import { useSaveMockTestResult } from "@/hooks/useMockTests";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface MockTestRunnerProps {
  test: MockTest;
  onComplete: () => void;
  onExit: () => void;
}

export function MockTestRunner({ test, onComplete, onExit }: MockTestRunnerProps) {
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Set<string>>(new Set());
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [testComplete, setTestComplete] = useState(false);
  const [startTime] = useState(Date.now());

  const { mutate: saveResult, isPending } = useSaveMockTestResult();

  const currentSection = test.sections[currentSectionIndex];
  const currentQuestion = currentSection.questions[currentQuestionIndex];
  const totalQuestions = test.sections.reduce((acc, s) => acc + s.questions.length, 0);
  const answeredCount = Object.keys(answers).length;

  const handleAnswerSelect = (answerIndex: number) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: answerIndex,
    }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < currentSection.questions.length - 1) {
      setCurrentQuestionIndex((i) => i + 1);
    } else if (currentSectionIndex < test.sections.length - 1) {
      setCurrentSectionIndex((s) => s + 1);
      setCurrentQuestionIndex(0);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((i) => i - 1);
    } else if (currentSectionIndex > 0) {
      const prevSection = test.sections[currentSectionIndex - 1];
      setCurrentSectionIndex((s) => s - 1);
      setCurrentQuestionIndex(prevSection.questions.length - 1);
    }
  };

  const toggleFlag = () => {
    setFlaggedQuestions((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(currentQuestion.id)) {
        newSet.delete(currentQuestion.id);
      } else {
        newSet.add(currentQuestion.id);
      }
      return newSet;
    });
  };

  const calculateResults = useCallback(() => {
    let correctAnswers = 0;
    const allQuestions = test.sections.flatMap((s) => s.questions);

    allQuestions.forEach((q) => {
      if (answers[q.id] === q.correctAnswer) {
        correctAnswers++;
      }
    });

    return {
      correct: correctAnswers,
      total: allQuestions.length,
      score: correctAnswers,
      maxScore: allQuestions.length,
      percentage: Math.round((correctAnswers / allQuestions.length) * 100),
    };
  }, [answers, test]);

  const handleSubmit = () => {
    setTestComplete(true);
    const results = calculateResults();
    const timeTaken = Math.floor((Date.now() - startTime) / 1000);

    saveResult(
      {
        test_type: test.type,
        score: results.score,
        max_score: results.maxScore,
        correct_answers: results.correct,
        total_questions: results.total,
        time_taken_seconds: timeTaken,
        answers,
      },
      {
        onSuccess: () => toast.success("Natijalar saqlandi"),
        onError: () => toast.error("Saqlashda xatolik"),
      }
    );
  };

  const isLastQuestion =
    currentSectionIndex === test.sections.length - 1 &&
    currentQuestionIndex === currentSection.questions.length - 1;

  const getQuestionNumber = () => {
    let num = currentQuestionIndex + 1;
    for (let i = 0; i < currentSectionIndex; i++) {
      num += test.sections[i].questions.length;
    }
    return num;
  };

  // ── Results screen ──
  if (testComplete) {
    const results = calculateResults();
    const allQuestions = test.sections.flatMap((s) => s.questions);
    const passed = results.percentage >= 70;

    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 py-5 sm:py-8 pb-24 md:pb-8">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            {/* Hero result */}
            <div className="relative rounded-3xl border border-border/60 bg-card/70 backdrop-blur-xl overflow-hidden mb-6">
              <div
                className={cn(
                  "absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-50",
                  passed ? "bg-emerald-500/40" : "bg-amber-500/40"
                )}
              />
              <div className="relative p-5 sm:p-8 text-center">
                <div
                  className={cn(
                    "mx-auto w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center mb-4 sm:mb-5 ring-1",
                    passed
                      ? "bg-emerald-500/15 ring-emerald-500/30"
                      : "bg-amber-500/15 ring-amber-500/30"
                  )}
                >
                  {passed ? (
                    <CheckCircle2 className="h-7 w-7 sm:h-8 sm:w-8 text-emerald-500" />
                  ) : (
                    <RotateCcw className="h-7 w-7 sm:h-8 sm:w-8 text-amber-500" />
                  )}
                </div>
                <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight mb-5 sm:mb-6">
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
                      <p className={cn("text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight", s.tint)}>
                        {s.value}
                      </p>
                      <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-muted-foreground mt-1">
                        {s.label}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-2 justify-center">
                  <Button
                    variant="outline"
                    onClick={onComplete}
                    className="rounded-full h-11 px-6 border-border/60 bg-card/60"
                  >
                    Barcha natijalar
                  </Button>
                  <Button
                    onClick={onExit}
                    className="rounded-full h-11 px-6 bg-foreground text-background hover:bg-foreground/90"
                  >
                    Testlarga qaytish
                  </Button>
                </div>
              </div>
            </div>

            {/* Answer review */}
            <div className="rounded-3xl border border-border/60 bg-card/70 backdrop-blur-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-border/60">
                <h2 className="text-base font-semibold tracking-tight">Javoblar tahlili</h2>
              </div>
              <div className="p-4 sm:p-5 space-y-3">
                {allQuestions.map((q, idx) => {
                  const userAnswer = answers[q.id];
                  const isCorrect = userAnswer === q.correctAnswer;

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
                            {q.question}
                          </p>
                          {q.passage && (
                            <p className="text-xs text-muted-foreground italic line-clamp-1">
                              "{q.passage.slice(0, 100)}…"
                            </p>
                          )}
                          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                            To'g'ri: {q.options[q.correctAnswer]}
                          </p>
                          {userAnswer !== undefined && userAnswer !== q.correctAnswer && (
                            <p className="text-xs text-rose-600 dark:text-rose-400">
                              Sizning javob: {q.options[userAnswer]}
                            </p>
                          )}
                          {userAnswer === undefined && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                              Javob berilmagan
                            </p>
                          )}
                          {q.explanation && (
                            <div className="mt-2 rounded-xl bg-secondary/60 border border-border/40 p-3 text-xs leading-relaxed text-muted-foreground">
                              {q.explanation}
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

  // ── Test interface ──
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top bar */}
      <div className="sticky top-0 z-10 border-b border-border/60 bg-background/85 backdrop-blur-2xl">
        <div className="max-w-4xl mx-auto px-4 sm:px-5 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowExitDialog(true)}
              className="rounded-full h-9 px-3 text-xs font-medium gap-1.5"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Chiqish</span>
            </Button>
            <span className="inline-flex items-center h-7 px-2.5 rounded-full bg-secondary/70 border border-border/60 text-[10px] font-semibold uppercase tracking-wider">
              {test.type}
            </span>
            <span className="hidden sm:inline text-xs text-muted-foreground truncate">
              {currentSection.name}
            </span>
          </div>
          <div className="text-xs font-medium text-muted-foreground tabular-nums">
            {getQuestionNumber()}/{totalQuestions}
          </div>
        </div>
        <div className="max-w-4xl mx-auto px-4 pb-2">
          <Progress
            value={(getQuestionNumber() / totalQuestions) * 100}
            className="h-1 rounded-full"
          />
        </div>
      </div>

      {/* Question area */}
      <div className="flex-1 max-w-4xl mx-auto w-full px-3 sm:px-5 py-4 sm:py-6 pb-24 md:pb-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.18 }}
          >
            <div className="rounded-3xl border border-border/60 bg-card/70 backdrop-blur-xl overflow-hidden min-h-[320px] sm:min-h-[400px] flex flex-col">
              <div className="px-5 sm:px-6 pt-5 pb-3 flex items-center justify-between border-b border-border/40">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Question {getQuestionNumber()} of {totalQuestions}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={toggleFlag}
                  className={cn(
                    "rounded-full h-8 px-3 text-xs font-medium gap-1.5",
                    flaggedQuestions.has(currentQuestion.id) &&
                      "bg-amber-500/15 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
                  )}
                >
                  <Flag
                    className={cn(
                      "h-3.5 w-3.5",
                      flaggedQuestions.has(currentQuestion.id) && "fill-current"
                    )}
                  />
                  <span className="hidden sm:inline">
                    {flaggedQuestions.has(currentQuestion.id) ? "Belgilangan" : "Belgilash"}
                  </span>
                </Button>
              </div>

              <div className="p-4 sm:p-6 flex-1 flex flex-col">
                {currentQuestion.passage && (
                  <div className="mb-5 p-4 rounded-2xl bg-secondary/40 border border-border/40">
                    <p className="text-xs sm:text-sm leading-relaxed italic text-foreground/85">
                      {currentQuestion.passage}
                    </p>
                  </div>
                )}

                <p className="text-[15px] sm:text-base font-medium mb-5 leading-relaxed text-foreground">
                  {currentQuestion.question}
                </p>

                <div className="space-y-2 flex-1">
                  {currentQuestion.options.map((option, index) => {
                    const isSelected = answers[currentQuestion.id] === index;
                    return (
                      <button
                        key={index}
                        onClick={() => handleAnswerSelect(index)}
                        className={cn(
                          "w-full text-left p-3.5 rounded-2xl border transition-all duration-200 min-h-[52px] flex items-center gap-3",
                          isSelected
                            ? "border-transparent ring-2 ring-sky-500/50 bg-sky-500/5"
                            : "border-border/60 bg-background/60 hover:border-foreground/30 hover:bg-secondary/40"
                        )}
                      >
                        <div
                          className={cn(
                            "w-7 h-7 rounded-full border flex items-center justify-center font-semibold text-xs shrink-0 transition-all",
                            isSelected
                              ? "bg-sky-500 text-white border-transparent"
                              : "bg-background text-foreground/70 border-border"
                          )}
                        >
                          {String.fromCharCode(65 + index)}
                        </div>
                        <span className="text-sm text-foreground/90 leading-relaxed">
                          {option}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer nav */}
      <div className="sticky bottom-0 border-t border-border/60 bg-background/85 backdrop-blur-2xl">
        <div className="max-w-4xl mx-auto px-4 sm:px-5 h-14 flex items-center justify-between gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrevious}
            disabled={currentSectionIndex === 0 && currentQuestionIndex === 0}
            className="rounded-full h-9 px-4 text-xs font-medium border-border/60 bg-card/60"
          >
            <ChevronLeft className="h-3.5 w-3.5 mr-1" />
            <span className="hidden xs:inline">Oldingi</span>
          </Button>

          <div className="text-[11px] font-medium text-muted-foreground tabular-nums text-center">
            <span className="hidden xs:inline">
              {answeredCount}/{totalQuestions} javob
            </span>
            <span className="xs:hidden">
              {answeredCount}/{totalQuestions}
            </span>
            {flaggedQuestions.size > 0 && (
              <span className="ml-2 text-amber-500">⚐ {flaggedQuestions.size}</span>
            )}
          </div>

          {isLastQuestion ? (
            <Button
              onClick={handleSubmit}
              disabled={isPending}
              size="sm"
              className="rounded-full h-9 px-4 text-xs font-medium bg-emerald-500 hover:bg-emerald-600 text-white"
            >
              Topshirish
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              size="sm"
              className="rounded-full h-9 px-4 text-xs font-medium bg-foreground text-background hover:bg-foreground/90"
            >
              <span className="hidden xs:inline">Keyingi</span>
              <ChevronRight className="h-3.5 w-3.5 xs:ml-1" />
            </Button>
          )}
        </div>
      </div>

      <AlertDialog open={showExitDialog} onOpenChange={setShowExitDialog}>
        <AlertDialogContent className="rounded-3xl border border-border/60 bg-card/95 backdrop-blur-xl max-w-[90vw] sm:max-w-md">
          <AlertDialogHeader>
            <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-500/15 ring-1 ring-amber-500/30 flex items-center justify-center mb-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
            </div>
            <AlertDialogTitle className="text-center text-lg font-semibold tracking-tight">
              Testdan chiqasizmi?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-sm">
              Sizning natijangiz saqlanmaydi. Davom etishni xohlaysizmi?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2 sm:justify-center">
            <AlertDialogCancel className="w-full sm:w-auto rounded-full h-10">
              Davom etish
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={onExit}
              className="w-full sm:w-auto rounded-full h-10 bg-rose-500 hover:bg-rose-600"
            >
              Chiqish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
