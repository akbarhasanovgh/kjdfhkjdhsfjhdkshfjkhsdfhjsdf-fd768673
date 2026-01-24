import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  Flag, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle,
  RotateCcw
} from "lucide-react";
import { MockTest, TestQuestion } from "@/data/mockTestQuestions";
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
  const [timeRemaining, setTimeRemaining] = useState(test.sections[0].timeLimit);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [testComplete, setTestComplete] = useState(false);
  const [startTime] = useState(Date.now());

  const { mutate: saveResult, isPending } = useSaveMockTestResult();

  const currentSection = test.sections[currentSectionIndex];
  const currentQuestion = currentSection.questions[currentQuestionIndex];
  const totalQuestions = test.sections.reduce((acc, s) => acc + s.questions.length, 0);
  const answeredCount = Object.keys(answers).length;

  // Timer
  useEffect(() => {
    if (testComplete) return;
    
    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          // Move to next section or complete test
          if (currentSectionIndex < test.sections.length - 1) {
            setCurrentSectionIndex((s) => s + 1);
            setCurrentQuestionIndex(0);
            return test.sections[currentSectionIndex + 1].timeLimit;
          } else {
            handleSubmit();
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentSectionIndex, testComplete]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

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
      setTimeRemaining(test.sections[currentSectionIndex + 1].timeLimit);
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
        onSuccess: () => {
          toast.success("Test results saved!");
        },
        onError: () => {
          toast.error("Failed to save results");
        },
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

  if (testComplete) {
    const results = calculateResults();
    const allQuestions = test.sections.flatMap((s) => s.questions);

    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <Card className="mb-6">
              <CardHeader className="text-center">
                <div className="mx-auto w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  {results.percentage >= 70 ? (
                    <CheckCircle2 className="h-10 w-10 text-green-500" />
                  ) : (
                    <RotateCcw className="h-10 w-10 text-amber-500" />
                  )}
                </div>
                <CardTitle className="text-2xl">Test Complete!</CardTitle>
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
                  <Button variant="outline" onClick={onComplete}>
                    View All Results
                  </Button>
                  <Button onClick={onExit}>
                    Back to Tests
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Answer Review */}
            <Card>
              <CardHeader>
                <CardTitle>Answer Review</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {allQuestions.map((q, idx) => {
                  const userAnswer = answers[q.id];
                  const isCorrect = userAnswer === q.correctAnswer;

                  return (
                    <div 
                      key={q.id} 
                      className={`p-4 rounded-lg border ${
                        isCorrect ? 'border-green-200 bg-green-50 dark:bg-green-950/20' : 'border-red-200 bg-red-50 dark:bg-red-950/20'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {isCorrect ? (
                          <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 shrink-0" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
                        )}
                        <div className="flex-1">
                          <p className="font-medium mb-2">Q{idx + 1}: {q.question}</p>
                          {q.passage && (
                            <p className="text-sm text-muted-foreground mb-2 italic">"{q.passage.slice(0, 100)}..."</p>
                          )}
                          <div className="grid gap-1 text-sm">
                            <p className="text-green-600 dark:text-green-400">
                              ✓ Correct: {q.options[q.correctAnswer]}
                            </p>
                            {userAnswer !== undefined && userAnswer !== q.correctAnswer && (
                              <p className="text-red-600 dark:text-red-400">
                                ✗ Your answer: {q.options[userAnswer]}
                              </p>
                            )}
                            {userAnswer === undefined && (
                              <p className="text-amber-600 dark:text-amber-400">
                                ⚠ Not answered
                              </p>
                            )}
                          </div>
                          {q.explanation && (
                            <p className="text-sm text-muted-foreground mt-2 p-2 bg-background rounded">
                              💡 {q.explanation}
                            </p>
                          )}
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

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="border-b bg-card sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={() => setShowExitDialog(true)}>
                <ChevronLeft className="h-4 w-4 mr-1" />
                Exit
              </Button>
              <Badge variant="outline" className="uppercase">{test.type}</Badge>
              <span className="text-sm font-medium">{currentSection.name}</span>
            </div>
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${
              timeRemaining < 60 ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-muted'
            }`}>
              <Clock className="h-4 w-4" />
              <span className="font-mono font-semibold">{formatTime(timeRemaining)}</span>
            </div>
          </div>
          <Progress 
            value={(getQuestionNumber() / totalQuestions) * 100} 
            className="mt-2 h-1"
          />
        </div>
      </div>

      {/* Question Content */}
      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            <Card className="min-h-[400px] flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Question {getQuestionNumber()} of {totalQuestions}
                  </span>
                  <Button
                    variant={flaggedQuestions.has(currentQuestion.id) ? "destructive" : "ghost"}
                    size="sm"
                    onClick={toggleFlag}
                  >
                    <Flag className="h-4 w-4 mr-1" />
                    {flaggedQuestions.has(currentQuestion.id) ? "Flagged" : "Flag"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                {currentQuestion.passage && (
                  <div className="mb-4 p-4 bg-muted rounded-lg">
                    <p className="text-sm leading-relaxed italic">{currentQuestion.passage}</p>
                  </div>
                )}

                <p className="text-lg font-medium mb-6">{currentQuestion.question}</p>

                <div className="space-y-3 flex-1">
                  {currentQuestion.options.map((option, index) => (
                    <button
                      key={index}
                      onClick={() => handleAnswerSelect(index)}
                      className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                        answers[currentQuestion.id] === index
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50 hover:bg-muted/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-semibold text-sm ${
                          answers[currentQuestion.id] === index
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-muted-foreground/30'
                        }`}>
                          {String.fromCharCode(65 + index)}
                        </div>
                        <span>{option}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer Navigation */}
      <div className="border-t bg-card sticky bottom-0">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentSectionIndex === 0 && currentQuestionIndex === 0}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous
            </Button>

            <div className="text-sm text-muted-foreground">
              {answeredCount} of {totalQuestions} answered
              {flaggedQuestions.size > 0 && (
                <span className="ml-2 text-amber-500">• {flaggedQuestions.size} flagged</span>
              )}
            </div>

            {isLastQuestion ? (
              <Button onClick={handleSubmit} disabled={isPending}>
                Submit Test
              </Button>
            ) : (
              <Button onClick={handleNext}>
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Exit Confirmation Dialog */}
      <AlertDialog open={showExitDialog} onOpenChange={setShowExitDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Exit Test?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Your progress will not be saved. Are you sure you want to exit?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continue Test</AlertDialogCancel>
            <AlertDialogAction onClick={onExit}>Exit</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
