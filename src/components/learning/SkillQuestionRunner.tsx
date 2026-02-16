import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ChevronLeft,
  ChevronRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Clock,
} from "lucide-react";
import { ExamQuestion, ExamPassage } from "@/hooks/useExamPassages";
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

interface SkillQuestionRunnerProps {
  examType: string;
  domain: string;
  skill: string;
  questions: Array<ExamQuestion & { exam_passages: ExamPassage }>;
  onExit: () => void;
}

export function SkillQuestionRunner({ examType, domain, skill, questions, onExit }: SkillQuestionRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [marked, setMarked] = useState<Set<number>>(new Set());
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [testComplete, setTestComplete] = useState(false);
  const [startTime] = useState(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  const { mutate: saveResult } = useSaveMockTestResult();

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [startTime]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const current = questions[currentIndex];
  const passage = current?.exam_passages;
  const totalQuestions = questions.length;
  const options = Array.isArray(current?.options) ? current.options : [];

  const handleAnswer = (idx: number) => {
    setAnswers((prev) => ({ ...prev, [currentIndex]: idx }));
  };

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
    const testType = examType.startsWith("ielts") ? "ielts" : "sat";
    saveResult(
      {
        test_type: testType as any,
        section: `${domain} > ${skill}`,
        score: results.correct,
        max_score: results.total,
        correct_answers: results.correct,
        total_questions: results.total,
        time_taken_seconds: elapsed,
      },
      {
        onSuccess: () => toast.success("Results saved!"),
        onError: () => toast.error("Failed to save results"),
      }
    );
  };

  // Difficulty color
  const getDifficultyColor = (diff: string) => {
    switch (diff?.toLowerCase()) {
      case "easy": return "bg-green-brand/20 text-green-brand border-green-brand/30";
      case "medium": return "bg-yellow-brand/20 text-foreground border-yellow-brand/30";
      case "hard": return "bg-coral/20 text-coral-brand border-coral/30";
      default: return "bg-secondary text-foreground border-foreground/10";
    }
  };

  // Progress grid button color
  const getGridColor = (idx: number) => {
    if (testComplete) {
      const q = questions[idx];
      if (answers[idx] === q.correct_answer) return "bg-green-brand text-white border-green-brand";
      if (answers[idx] !== undefined) return "bg-coral text-white border-coral";
      return "bg-secondary border-foreground/20";
    }
    if (marked.has(idx)) return "bg-yellow-brand text-foreground border-yellow-brand";
    if (answers[idx] !== undefined) return "bg-blue-brand text-white border-blue-brand";
    if (idx === currentIndex) return "bg-foreground text-background border-foreground";
    return "bg-secondary border-foreground/20";
  };

  if (testComplete) {
    const results = calculateResults();
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto p-4 sm:p-6">
          {/* Results header */}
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
                <p className="text-sm text-muted-foreground font-medium">{domain} &gt; {skill}</p>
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
                const opts = Array.isArray(q.options) ? q.options : [];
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
                        <p className="font-bold text-sm mb-1">Q{idx + 1}: {q.question_text}</p>
                        <p className="text-xs text-green-brand font-bold">
                          Correct: {opts[q.correct_answer]}
                        </p>
                        {userAnswer !== undefined && userAnswer !== q.correct_answer && (
                          <p className="text-xs text-coral-brand">Your answer: {opts[userAnswer]}</p>
                        )}
                        {userAnswer === undefined && (
                          <p className="text-xs text-yellow-brand font-bold">Not answered</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-2 p-2 bg-secondary border border-foreground/10">
                          {q.explanation}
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
          {/* Meta badges */}
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <Badge variant="outline" className="font-bold text-xs uppercase">
              {examType.startsWith("ielts") ? "IELTS" : "SAT"} — {passage?.section || "English"}
            </Badge>
            <Badge variant="outline" className="font-bold text-xs">
              Domain: <span className="font-black ml-1">{domain}</span>
            </Badge>
            <Badge variant="outline" className="font-bold text-xs">
              Skill: <span className="font-black ml-1">{skill}</span>
            </Badge>
            {current?.difficulty && (
              <Badge className={cn("font-bold text-xs border", getDifficultyColor(current.difficulty))}>
                {current.difficulty}
              </Badge>
            )}
            {current?.score_band && (
              <Badge variant="outline" className="font-bold text-xs">
                Band {current.score_band}
              </Badge>
            )}
          </div>

          {/* Question counter + timer + mark */}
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
              {formatTime(elapsed)}
            </div>
          </div>
        </div>
      </div>

      {/* Main content: passage + question side by side */}
      <div className="flex-1 max-w-6xl mx-auto w-full px-3 sm:px-4 py-4">
        <div className="grid lg:grid-cols-2 gap-4 h-full">
          {/* Passage panel */}
          <Card className="border-2 border-foreground flex flex-col">
            <CardContent className="p-4 flex-1">
              <ScrollArea className="h-[250px] lg:h-[450px]">
                <div className="text-sm leading-relaxed whitespace-pre-wrap pr-4">
                  {passage?.passage_text || "No passage available."}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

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
                  <p className="text-base font-bold mb-4">{current?.question_text}</p>
                  <div className="space-y-2 flex-1">
                    {options.map((option: string, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => handleAnswer(idx)}
                        className={cn(
                          "w-full text-left p-3 border-2 transition-all min-h-[48px] flex items-center gap-3",
                          answers[currentIndex] === idx
                            ? "border-blue-brand bg-blue-brand/5"
                            : "border-foreground/20 hover:border-foreground/50 hover:bg-secondary"
                        )}
                      >
                        <div
                          className={cn(
                            "w-8 h-8 border-2 flex items-center justify-center font-black text-xs shrink-0",
                            answers[currentIndex] === idx
                              ? "border-blue-brand bg-blue-brand text-white"
                              : "border-foreground/30"
                          )}
                        >
                          {String.fromCharCode(65 + idx)}
                        </div>
                        <span className="text-sm">{option}</span>
                      </button>
                    ))}
                  </div>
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

          {/* Legend */}
          <div className="flex items-center justify-center gap-4 mb-3 flex-wrap">
            <div className="flex items-center gap-1 text-xs">
              <div className="w-3 h-3 bg-secondary border border-foreground/20" />
              <span>Unanswered</span>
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

      <AlertDialog open={showExitDialog} onOpenChange={setShowExitDialog}>
        <AlertDialogContent className="border-2 border-foreground">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-black uppercase">Exit Test?</AlertDialogTitle>
            <AlertDialogDescription>Your progress will not be saved.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="font-bold border-2 border-foreground">Continue</AlertDialogCancel>
            <AlertDialogAction onClick={onExit} className="font-bold bg-coral text-white border-2 border-foreground">
              Exit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
