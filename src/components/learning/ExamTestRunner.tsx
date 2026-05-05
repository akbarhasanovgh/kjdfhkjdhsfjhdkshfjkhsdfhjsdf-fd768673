import { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RotateCcw,
  BookOpen,
  Highlighter,
  Brain,
} from "lucide-react";
import { SelectableTextSurface } from "./SelectableTextSurface";
import { StorySelectionLookup } from "@/components/experiments/StorySelectionLookup";
import { FocusToolFloating } from "@/components/focus/FocusTool";
import { ExamPassage, ExamQuestion } from "@/hooks/useExamPassages";
import { useSaveMockTestResult } from "@/hooks/useMockTests";
import { toast } from "sonner";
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

interface ExamTestRunnerProps {
  passage: ExamPassage;
  questions: ExamQuestion[];
  onComplete: () => void;
  onExit: () => void;
}

export function ExamTestRunner({ passage, questions, onComplete, onExit }: ExamTestRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [testComplete, setTestComplete] = useState(false);
  const [startTime] = useState(Date.now());
  const [highlightMode, setHighlightMode] = useState(false);
  const passageLookupRef = useRef<HTMLDivElement>(null);
  const [focusOpen, setFocusOpen] = useState(false);
  
  const { mutate: saveResult, isPending } = useSaveMockTestResult();

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).length;

  const handleAnswer = (answerIndex: number) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: answerIndex }));
  };

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) setCurrentIndex((i) => i + 1);
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex((i) => i - 1);
  };

  const toggleFlag = () => {
    setFlagged((prev) => {
      const s = new Set(prev);
      s.has(currentQuestion.id) ? s.delete(currentQuestion.id) : s.add(currentQuestion.id);
      return s;
    });
  };

  const calculateResults = useCallback(() => {
    let correct = 0;
    questions.forEach((q) => {
      if (answers[q.id] === q.correct_answer) correct++;
    });
    return {
      correct,
      total: totalQuestions,
      percentage: Math.round((correct / totalQuestions) * 100),
    };
  }, [answers, questions, totalQuestions]);

  const handleSubmit = () => {
    setTestComplete(true);
    const results = calculateResults();
    const timeTaken = Math.floor((Date.now() - startTime) / 1000);

    const testType = passage.exam_type.startsWith("ielts") ? "ielts" : "sat";
    saveResult(
      {
        test_type: testType as any,
        section: passage.title,
        score: results.correct,
        max_score: results.total,
        correct_answers: results.correct,
        total_questions: results.total,
        time_taken_seconds: timeTaken,
        answers: Object.fromEntries(
          Object.entries(answers).map(([k, v]) => [k, v])
        ) as Record<string, number>,
      },
      {
        onSuccess: () => toast.success("Natijalar saqlandi!"),
        onError: () => toast.error("Natijalarni saqlashda xatolik"),
      }
    );
  };

  if (testComplete) {
    const results = calculateResults();
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto p-4 sm:p-6">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
            <Card className="mb-6">
              <CardHeader className="text-center">
                <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  {results.percentage >= 70 ? (
                    <CheckCircle2 className="h-10 w-10 text-green-500" />
                  ) : (
                    <RotateCcw className="h-10 w-10 text-amber-500" />
                  )}
                </div>
                <CardTitle className="text-xl sm:text-2xl">Test Complete!</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">{passage.title}</p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="text-center p-4 bg-muted rounded-lg">
                    <p className="text-3xl font-bold text-primary">{results.percentage}%</p>
                    <p className="text-sm text-muted-foreground">Score</p>
                  </div>
                  <div className="text-center p-4 bg-muted rounded-lg">
                    <p className="text-3xl font-bold text-green-500">{results.correct}</p>
                    <p className="text-sm text-muted-foreground">Correct</p>
                  </div>
                  <div className="text-center p-4 bg-muted rounded-lg">
                    <p className="text-3xl font-bold text-red-500">{results.total - results.correct}</p>
                    <p className="text-sm text-muted-foreground">Incorrect</p>
                  </div>
                </div>
                <div className="flex gap-4 justify-center">
                  <Button variant="outline" onClick={onComplete}>View All Results</Button>
                  <Button onClick={onExit}>Back to Tests</Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Answer Review</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {questions.map((q, idx) => {
                  const userAnswer = answers[q.id];
                  const isCorrect = userAnswer === q.correct_answer;
                  const options = Array.isArray(q.options) ? q.options : [];

                  return (
                    <div
                      key={q.id}
                      className={`p-4 rounded-lg border ${
                        isCorrect
                          ? "border-green-200 bg-green-50 dark:bg-green-950/20"
                          : "border-red-200 bg-red-50 dark:bg-red-950/20"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {isCorrect ? (
                          <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 shrink-0" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
                        )}
                        <div className="flex-1">
                          <p className="font-medium mb-2">Q{idx + 1}: {q.question_text}</p>
                          <p className="text-sm text-green-600 dark:text-green-400">
                            Correct: {options[q.correct_answer]}
                          </p>
                          {userAnswer !== undefined && userAnswer !== q.correct_answer && (
                            <p className="text-sm text-red-600 dark:text-red-400">
                              Your answer: {options[userAnswer]}
                            </p>
                          )}
                          {userAnswer === undefined && (
                            <p className="text-sm text-amber-600">Not answered</p>
                          )}
                          <p className="text-sm text-muted-foreground mt-2 p-2 bg-background rounded">
                            {q.explanation}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    );
  }

  const options = Array.isArray(currentQuestion.options) ? currentQuestion.options : [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="border-b bg-card sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => setShowExitDialog(true)}>
                <ChevronLeft className="h-4 w-4 sm:mr-1" />
                <span className="hidden sm:inline">Exit</span>
              </Button>
              <Badge variant="outline" className="uppercase text-xs">
                {passage.exam_type.replace("_", " ")}
              </Badge>
              <span className="text-sm font-medium hidden sm:block truncate">{passage.title}</span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant={focusOpen ? "default" : "ghost"}
                size="sm"
                onClick={() => setFocusOpen(!focusOpen)}
                title="Fokus rejimi"
                className="gap-1.5"
              >
                <Brain className="h-4 w-4" />
                <span className="hidden sm:inline text-xs">Fokus</span>
              </Button>
              {passage.exam_type !== "ielts_writing" && (
                <Button
                  variant={highlightMode ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setHighlightMode(!highlightMode)}
                  title="Highlight text"
                  className="gap-1.5"
                >
                  <Highlighter className="h-4 w-4" />
                  <span className="hidden sm:inline text-xs">
                    {highlightMode ? "ON" : "Highlight"}
                  </span>
                </Button>
              )}
            </div>
          </div>
          <Progress value={((currentIndex + 1) / totalQuestions) * 100} className="mt-2 h-1" />
        </div>
      </div>

      {/* Content - passage + question side by side on desktop */}
      <div className="flex-1 max-w-6xl mx-auto w-full px-3 sm:px-4 py-4">
        <div className="grid md:grid-cols-2 gap-4 h-full">
          {/* Passage */}
          {passage.exam_type !== "ielts_writing" && (
            <Card className="flex flex-col">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  <CardTitle className="text-base">Reading Passage</CardTitle>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Badge variant="secondary">{passage.word_count} words</Badge>
                  <Badge variant="secondary">~{passage.estimated_reading_time_minutes} min</Badge>
                  <Badge variant="secondary">{passage.vocabulary_level}</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 relative">
                <ScrollArea className="h-[300px] md:h-[calc(100vh-280px)] lg:h-[500px]">
                  <div className="relative pr-4">
                    <div ref={passageLookupRef} className="relative">
                      <SelectableTextSurface
                        highlightEnabled={highlightMode}
                        source="sat_test"
                        sourceContext={passage.title}
                        examType={passage.exam_type.includes("ielts") ? "ielts" : "sat"}
                        resetKey={passage.id}
                        disableVocab
                        className="text-sm leading-relaxed whitespace-pre-wrap"
                      >
                        {passage.passage_text}
                      </SelectableTextSurface>
                      {!highlightMode && (
                        <StorySelectionLookup
                          containerRef={passageLookupRef}
                          examType={passage.exam_type.includes("ielts") ? "ielts" : "sat"}
                          sourceContext={passage.title}
                        />
                      )}
                    </div>
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* Writing prompt */}
          {passage.exam_type === "ielts_writing" && (
            <Card className="flex flex-col">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  Writing {passage.writing_task_type === "task1" ? "Task 1" : "Task 2"}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1">
                <ScrollArea className="h-[300px] md:h-[calc(100vh-280px)] lg:h-[500px]">
                  <div className="space-y-4 pr-4">
                    <div className="text-sm leading-relaxed whitespace-pre-wrap">
                      {passage.passage_text}
                    </div>
                    {passage.writing_prompt && (
                      <div className="p-3 bg-muted rounded-lg">
                        <p className="font-medium text-sm mb-1">Prompt:</p>
                        <p className="text-sm">{passage.writing_prompt}</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* Question */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col"
            >
              <Card className="flex-1 flex flex-col">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Question {currentIndex + 1} of {totalQuestions}
                    </span>
                    <Button
                      variant={flagged.has(currentQuestion.id) ? "destructive" : "ghost"}
                      size="sm"
                      onClick={toggleFlag}
                    >
                      <Flag className="h-3.5 w-3.5 sm:mr-1" />
                      <span className="hidden sm:inline">
                        {flagged.has(currentQuestion.id) ? "Flagged" : "Flag"}
                      </span>
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col pb-4">
                  <Badge variant="outline" className="self-start mb-3 text-xs">
                    {currentQuestion.reasoning_type}
                  </Badge>
                  <p className="text-base font-medium mb-4">{currentQuestion.question_text}</p>
                  <div className="space-y-2 flex-1">
                    {options.map((option: string, index: number) => (
                      <button
                        key={index}
                        onClick={() => handleAnswer(index)}
                        className={`w-full text-left p-3 rounded-lg border-2 transition-all min-h-[48px] ${
                          answers[currentQuestion.id] === index
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50 hover:bg-muted/50"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-7 h-7 rounded-full border-2 flex items-center justify-center font-semibold text-xs shrink-0 ${
                              answers[currentQuestion.id] === index
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-muted-foreground/30"
                            }`}
                          >
                            {String.fromCharCode(65 + index)}
                          </div>
                          <span className="text-sm">{option}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t bg-card sticky bottom-0">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-3">
          <div className="flex items-center justify-between">
            <Button variant="outline" size="sm" onClick={handlePrev} disabled={currentIndex === 0}>
              <ChevronLeft className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">Previous</span>
            </Button>
            <span className="text-sm text-muted-foreground">
              {answeredCount}/{totalQuestions} answered
              {flagged.size > 0 && <span className="ml-2 text-amber-500">({flagged.size} flagged)</span>}
            </span>
            {currentIndex === totalQuestions - 1 ? (
              <Button onClick={handleSubmit} disabled={isPending} size="sm">Submit</Button>
            ) : (
              <Button onClick={handleNext} size="sm">
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-4 w-4 sm:ml-1" />
              </Button>
            )}
          </div>
        </div>
      </div>

      <AlertDialog open={showExitDialog} onOpenChange={setShowExitDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Exit Test?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Your progress will not be saved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continue</AlertDialogCancel>
            <AlertDialogAction onClick={onExit}>Exit</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Focus mode (Pomodoro + binaural / lofi) */}
      {focusOpen && <FocusToolFloating onClose={() => setFocusOpen(false)} />}
    </div>
  );
}
