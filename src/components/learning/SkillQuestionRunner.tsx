import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
} from "lucide-react";
import { NormalizedQuestion } from "@/hooks/usePineSAT";
import { useSaveMockTestResult } from "@/hooks/useMockTests";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { MathRenderer } from "@/components/learning/MathRenderer";

// Detects if a question references "underlined" text and underlines the matching portion in the passage.
// Only shows underline if we actually find the option text IN the passage.
function PassageWithUnderline({ passage, question, options }: { passage: string; question: string; options: string[] }) {
  const mentionsUnderline = /underline/i.test(question);

  if (!mentionsUnderline || options.length === 0) {
    return <>{passage}</>;
  }

  // Normalize: strip punctuation for fuzzy matching
  const normalize = (s: string) => s.replace(/[,;:'"]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  const normalizedPassage = normalize(passage);

  let bestMatch = "";
  let bestStart = -1;
  let bestEnd = -1;

  for (const opt of options) {
    const trimmed = opt.trim();
    if (trimmed.length < 5) continue;

    // Exact match
    const exactIdx = passage.indexOf(trimmed);
    if (exactIdx !== -1 && trimmed.length > bestMatch.length) {
      bestMatch = trimmed;
      bestStart = exactIdx;
      bestEnd = exactIdx + trimmed.length;
      continue;
    }

    // Fuzzy match (ignoring commas/punctuation differences)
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

  // If no match found, DON'T show any underline — avoids "choose underlined" with nothing underlined
  if (bestStart === -1 || !bestMatch) {
    return <>{passage}</>;
  }

  const before = passage.slice(0, bestStart);
  const after = passage.slice(bestEnd);

  return (
    <>
      {before}
      <span className="underline decoration-2 decoration-foreground/70 underline-offset-2 font-medium bg-yellow-brand/10 px-0.5">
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
}

export function SkillQuestionRunner({ examType, domain, skill, questions, onExit }: SkillQuestionRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [checkedQuestions, setCheckedQuestions] = useState<Set<number>>(new Set());
  const [marked, setMarked] = useState<Set<number>>(new Set());
  const [testComplete, setTestComplete] = useState(false);
  const [questionStartTime, setQuestionStartTime] = useState(Date.now());
  const [questionElapsed, setQuestionElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  const { mutate: saveResult } = useSaveMockTestResult();

  // Per-question timer: resets when currentIndex changes
  useEffect(() => {
    setQuestionStartTime(Date.now());
    setQuestionElapsed(0);
  }, [currentIndex]);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setQuestionElapsed(Math.floor((Date.now() - questionStartTime) / 1000));
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [questionStartTime]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const current = questions[currentIndex];
  const totalQuestions = questions.length;

  // When selecting an option (before checking)
  const handleSelectOption = (idx: number) => {
    if (checkedQuestions.has(currentIndex)) return; // Already checked, don't change
    setSelectedOption(idx);
  };

  // Check button: locks answer and reveals correct/wrong
  const handleCheck = () => {
    if (selectedOption === null) return;
    setAnswers((prev) => ({ ...prev, [currentIndex]: selectedOption }));
    setCheckedQuestions((prev) => new Set(prev).add(currentIndex));
  };

  // Sync selectedOption when navigating to a question
  useEffect(() => {
    if (answers[currentIndex] !== undefined) {
      setSelectedOption(answers[currentIndex]);
    } else {
      setSelectedOption(null);
    }
  }, [currentIndex]);

  const toggleMark = () => {
    setMarked((prev) => {
      const s = new Set(prev);
      s.has(currentIndex) ? s.delete(currentIndex) : s.add(currentIndex);
      return s;
    });
  };

  const jumpTo = (idx: number) => setCurrentIndex(idx);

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
        onSuccess: () => toast.success("Results saved!"),
        onError: () => toast.error("Failed to save results"),
      }
    );
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff?.toLowerCase()) {
      case "easy": return "bg-green-brand/20 text-green-brand border-green-brand/30";
      case "medium": return "bg-yellow-brand/20 text-foreground border-yellow-brand/30";
      case "hard": return "bg-coral/20 text-coral-brand border-coral/30";
      default: return "bg-secondary text-foreground border-foreground/10";
    }
  };

  const getDifficultyBorder = (diff: string) => {
    switch (diff?.toLowerCase()) {
      case "easy": return "border-green-brand";
      case "medium": return "border-yellow-brand";
      case "hard": return "border-coral";
      default: return "border-foreground/20";
    }
  };

  const getGridColor = (idx: number) => {
    const q = questions[idx];
    const diffBorder = getDifficultyBorder(q?.difficulty);

    if (testComplete) {
      if (answers[idx] === q.correct_answer) return "bg-green-brand text-white border-green-brand";
      if (answers[idx] !== undefined) return "bg-coral text-white border-coral";
      return `bg-secondary ${diffBorder}`;
    }
    if (marked.has(idx)) return `bg-yellow-brand text-foreground border-yellow-brand`;
    if (answers[idx] !== undefined) return `bg-blue-brand text-white border-blue-brand`;
    if (idx === currentIndex) return "bg-foreground text-background border-foreground";

    // Default: color border by difficulty
    switch (q?.difficulty?.toLowerCase()) {
      case "easy": return "bg-green-brand/15 text-green-brand border-green-brand/50";
      case "medium": return "bg-yellow-brand/15 text-foreground border-yellow-brand/50";
      case "hard": return "bg-coral/15 text-coral-brand border-coral/50";
      default: return "bg-secondary border-foreground/20";
    }
  };

  if (testComplete) {
    const results = calculateResults();
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto p-4 sm:p-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-2 border-foreground mb-6">
              <CardHeader className="text-center bg-secondary border-b-2 border-foreground">
                <div className="mx-auto w-16 h-16 border-2 border-foreground flex items-center justify-center mb-4">
                  {results.percentage >= 70 ? (
                    <CheckCircle2 className="h-10 w-10 text-green-brand" />
                  ) : (
                    <RotateCcw className="h-10 w-10 text-yellow-brand" />
                  )}
                </div>
                <CardTitle className="text-xl font-black uppercase tracking-tight">Test Complete</CardTitle>
                <p className="text-sm text-muted-foreground font-medium">{domain}</p>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="text-center p-4 border-2 border-foreground">
                    <p className="text-3xl font-black text-blue-brand">{results.percentage}%</p>
                    <p className="text-xs font-bold uppercase text-muted-foreground">Score</p>
                  </div>
                  <div className="text-center p-4 border-2 border-foreground">
                    <p className="text-3xl font-black text-green-brand">{results.correct}</p>
                    <p className="text-xs font-bold uppercase text-muted-foreground">Correct</p>
                  </div>
                  <div className="text-center p-4 border-2 border-foreground">
                    <p className="text-3xl font-black text-coral-brand">{results.total - results.correct}</p>
                    <p className="text-xs font-bold uppercase text-muted-foreground">Wrong</p>
                  </div>
                </div>
                <Button
                  onClick={onExit}
                  className="w-full bg-foreground text-background font-bold uppercase border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
                >
                  Back to Tests
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Answer review */}
          <Card className="border-2 border-foreground">
            <CardHeader className="border-b-2 border-foreground">
              <CardTitle className="font-black uppercase tracking-tight">Answer Review</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              {questions.map((q, idx) => {
                const userAnswer = answers[idx];
                const isCorrect = userAnswer === q.correct_answer;
                return (
                  <div
                    key={q.id}
                    className={cn(
                      "p-4 border-2",
                      isCorrect ? "border-green-brand bg-green-brand/5" : "border-coral bg-coral/5"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      {isCorrect ? (
                        <CheckCircle2 className="h-5 w-5 text-green-brand mt-0.5 shrink-0" />
                      ) : (
                        <XCircle className="h-5 w-5 text-coral-brand mt-0.5 shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm mb-1">Q{idx + 1}: <MathRenderer text={q.question_text} /></p>
                        <p className="text-xs text-green-brand font-bold">
                          Correct: <MathRenderer text={q.options[q.correct_answer]} />
                        </p>
                        {userAnswer !== undefined && userAnswer !== q.correct_answer && (
                          <p className="text-xs text-coral-brand">Your answer: <MathRenderer text={q.options[userAnswer]} /></p>
                        )}
                        {userAnswer === undefined && (
                          <p className="text-xs text-yellow-brand font-bold">Not answered</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-2 p-2 bg-secondary border border-foreground/10">
                          <MathRenderer text={q.explanation} />
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top bar */}
      <div className="border-b-2 border-foreground bg-background sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-3">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onExit}
              className="font-bold text-xs uppercase border border-foreground/20 px-2 py-1 h-auto"
            >
              <ArrowLeft className="h-3.5 w-3.5 mr-1" />
              Back
            </Button>
            <Badge variant="outline" className="font-bold text-xs uppercase">
              {examType === "sat-math" ? "SAT — Math" : "SAT — English"}
            </Badge>
            <Badge variant="outline" className="font-bold text-xs">
              Domain: <span className="font-black ml-1">{domain}</span>
            </Badge>
            {current?.difficulty && (
              <Badge className={cn("font-bold text-xs border", getDifficultyColor(current.difficulty))}>
                {current.difficulty}
              </Badge>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-foreground text-background flex items-center justify-center font-black text-sm">
                {currentIndex + 1}
              </div>
              <Button
                variant={marked.has(currentIndex) ? "default" : "ghost"}
                size="sm"
                onClick={toggleMark}
                className={cn(
                  "text-xs font-bold uppercase",
                  marked.has(currentIndex) && "bg-yellow-brand text-foreground hover:bg-yellow-brand/80"
                )}
              >
                <Bookmark className="h-3.5 w-3.5 mr-1" />
                Mark for Review
              </Button>
            </div>
            <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
              <Clock className="h-4 w-4" />
              {formatTime(questionElapsed)}
            </div>
          </div>
        </div>
      </div>

      {/* Main content: passage + question side by side */}
      <div className="flex-1 max-w-6xl mx-auto w-full px-3 sm:px-4 py-4">
        <div className={cn("grid gap-4 h-full", (current?.passage_text || current?.svg_content) ? "lg:grid-cols-2" : "")}>
          {/* Passage panel - only show if there's passage text or SVG */}
          {(current?.passage_text || current?.svg_content) ? (
            <Card className="border-2 border-foreground flex flex-col">
              <CardContent className="p-4 flex-1">
                <ScrollArea className="h-[250px] lg:h-[450px]">
                  {/* SVG visual (charts, graphs, diagrams) */}
                  {current?.svg_content && (
                    <div
                      className="mb-4 p-3 bg-white dark:bg-secondary border-2 border-foreground/10 overflow-x-auto flex justify-center [&_svg]:max-w-full [&_svg]:h-auto"
                      dangerouslySetInnerHTML={{ __html: current.svg_content }}
                    />
                  )}
                  {current?.passage_text && (
                    <div className="text-sm leading-relaxed whitespace-pre-wrap pr-4">
                      <PassageWithUnderline
                        passage={current.passage_text}
                        question={current.question_text || ""}
                        options={current.options || []}
                      />
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          ) : null}

          {/* Question panel */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col"
            >
              <Card className="border-2 border-foreground flex-1 flex flex-col">
                <CardContent className="p-4 flex-1 flex flex-col">
                  {/* SVG visual only shown here if there's no passage panel to hold it */}
                  {current?.svg_content && !current?.passage_text && (
                    <div
                      className="mb-4 p-3 bg-white dark:bg-secondary border-2 border-foreground/10 overflow-x-auto flex justify-center [&_svg]:max-w-full [&_svg]:h-auto"
                      dangerouslySetInnerHTML={{ __html: current.svg_content }}
                    />
                  )}
                  <p className="text-base font-bold mb-4"><MathRenderer text={current?.question_text || ""} /></p>
                  <div className="space-y-2 flex-1">
                    {current?.options.map((option, idx) => {
                      const isChecked = checkedQuestions.has(currentIndex);
                      const isSelected = selectedOption === idx;
                      const isCorrect = idx === current.correct_answer;
                      
                      let borderClass = "border-foreground/20 hover:border-foreground/50 hover:bg-secondary";
                      if (isChecked) {
                        if (isCorrect) borderClass = "border-green-brand bg-green-brand/10";
                        else if (isSelected) borderClass = "border-coral bg-coral/10";
                        else borderClass = "border-foreground/10";
                      } else if (isSelected) {
                        borderClass = "border-blue-brand bg-blue-brand/5";
                      }

                      let boxClass = "border-foreground/30";
                      if (isChecked) {
                        if (isCorrect) boxClass = "border-green-brand bg-green-brand text-white";
                        else if (isSelected) boxClass = "border-coral bg-coral text-white";
                      } else if (isSelected) {
                        boxClass = "border-blue-brand bg-blue-brand text-white";
                      }

                      return (
                        <button
                          key={idx}
                          onClick={() => handleSelectOption(idx)}
                          disabled={isChecked}
                          className={cn(
                            "w-full text-left p-3 border-2 transition-all min-h-[48px] flex items-center gap-3",
                            borderClass,
                            isChecked && "cursor-default"
                          )}
                        >
                          <div className={cn("w-8 h-8 border-2 flex items-center justify-center font-black text-xs shrink-0", boxClass)}>
                            {isChecked && isCorrect ? <CheckCircle2 className="h-4 w-4" /> : isChecked && isSelected && !isCorrect ? <XCircle className="h-4 w-4" /> : String.fromCharCode(65 + idx)}
                          </div>
                          <span className="text-sm"><MathRenderer text={option} /></span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Check button: appears after selecting an option, before checking */}
                  {selectedOption !== null && !checkedQuestions.has(currentIndex) && (
                    <Button
                      onClick={handleCheck}
                      className="mt-4 w-full bg-blue-brand text-white font-bold uppercase border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
                    >
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Check Answer
                    </Button>
                  )}

                  {/* Show explanation after checking */}
                  {checkedQuestions.has(currentIndex) && current?.explanation && (
                    <div className="mt-4 p-3 border-2 border-foreground/20 bg-secondary text-sm">
                      <p className="font-bold text-xs uppercase text-muted-foreground mb-1">Explanation</p>
                      <p><MathRenderer text={current.explanation} /></p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Progress grid */}
      <div className="border-t-2 border-foreground bg-background">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-4">
          <p className="text-center font-black uppercase tracking-tight text-sm mb-1">Question Progress</p>
          <p className="text-center text-xs text-muted-foreground mb-3">Click any number to jump</p>

          <div className="flex items-center justify-center gap-4 mb-3 flex-wrap">
            <div className="flex items-center gap-1 text-xs">
              <div className="w-3 h-3 bg-green-brand/15 border border-green-brand/50" />
              <span>Easy</span>
            </div>
            <div className="flex items-center gap-1 text-xs">
              <div className="w-3 h-3 bg-yellow-brand/15 border border-yellow-brand/50" />
              <span>Medium</span>
            </div>
            <div className="flex items-center gap-1 text-xs">
              <div className="w-3 h-3 bg-coral/15 border border-coral/50" />
              <span>Hard</span>
            </div>
            <div className="flex items-center gap-1 text-xs">
              <div className="w-3 h-3 bg-blue-brand border border-blue-brand" />
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-1 text-xs">
              <div className="w-3 h-3 bg-yellow-brand border border-yellow-brand" />
              <span>Marked</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 justify-center">
            {questions.map((_, idx) => (
              <button
                key={idx}
                onClick={() => jumpTo(idx)}
                className={cn(
                  "w-8 h-8 text-xs font-bold border transition-all",
                  getGridColor(idx),
                  idx === currentIndex && !testComplete && "ring-2 ring-foreground ring-offset-1"
                )}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Footer nav */}
      <div className="border-t-2 border-foreground bg-background sticky bottom-0">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-3">
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => currentIndex > 0 && setCurrentIndex((i) => i - 1)}
              disabled={currentIndex === 0}
              className="font-bold uppercase border-2 border-foreground"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous
            </Button>
            <span className="text-xs font-bold text-muted-foreground">
              {Object.keys(answers).length}/{totalQuestions} answered
            </span>
            {currentIndex === totalQuestions - 1 ? (
              <Button
                onClick={handleSubmit}
                size="sm"
                className="bg-green-brand text-white font-bold uppercase border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
              >
                Submit
              </Button>
            ) : (
              <Button
                onClick={() => setCurrentIndex((i) => i + 1)}
                size="sm"
                className="bg-foreground text-background font-bold uppercase border-2 border-foreground"
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
