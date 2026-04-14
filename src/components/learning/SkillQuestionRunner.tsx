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
  Bot,
  Send,
  X,
  Sparkles,
  MessageCircle,
  Loader2,
  Highlighter,
} from "lucide-react";
import { NormalizedQuestion } from "@/hooks/usePineSAT";
import { useSaveMockTestResult } from "@/hooks/useMockTests";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/hooks/useProfile";
import { useAIAdvisor } from "@/hooks/useAIAdvisor";
import { useSubscription } from "@/hooks/useSubscription";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { MathRenderer, MathBlock } from "@/components/learning/MathRenderer";
import { SelectableTextSurface } from "@/components/learning/SelectableTextSurface";
import { supabase } from "@/integrations/supabase/client";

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
  const [showAI, setShowAI] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [showGrid, setShowGrid] = useState(false);
  const [highlightMode, setHighlightMode] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval>>();
  const aiChatEndRef = useRef<HTMLDivElement>(null);

  const { user } = useAuth();
  const { profile } = useProfile();
  const { messages: aiMessages, isLoading: aiLoading, sendMessage: aiSend, clearMessages: aiClear } = useAIAdvisor(profile || null);
  const { canPerformAction, getLimits } = useSubscription();

  const { mutate: saveResult } = useSaveMockTestResult();

  // Per-question timer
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

  const handleSelectOption = (idx: number) => {
    if (checkedQuestions.has(currentIndex)) return;
    setSelectedOption(idx);
  };

  const handleCheck = () => {
    if (selectedOption === null) return;
    setAnswers((prev) => ({ ...prev, [currentIndex]: selectedOption }));
    setCheckedQuestions((prev) => new Set(prev).add(currentIndex));
  };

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

  // AI Tutor: explain current question (shares ai_requests quota)
  const handleAskAI = async (customPrompt?: string) => {
    if (!current) return;
    if (!user) {
      toast.error("Please log in to use AI Tutor");
      return;
    }

    // Check usage limit before sending
    if (!canPerformAction('ai_requests')) {
      const limits = getLimits();
      toast.error(`AI so'rovlar limiti tugadi (${limits.ai_requests.used}/${limits.ai_requests.max}). Obunangizni yangilang.`);
      return;
    }

    const questionContext = `
QUESTION CONTEXT (use this to explain, don't show raw data to the user):
Test type: ${examType === "sat-math" ? "SAT Math" : "SAT English"}
Domain: ${domain}
Difficulty: ${current.difficulty}
${current.passage_text ? `Passage: ${current.passage_text.substring(0, 500)}...` : ""}
Question: ${current.question_text}
Options: ${current.options.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join(" | ")}
Correct answer: ${String.fromCharCode(65 + current.correct_answer)}) ${current.options[current.correct_answer]}
${checkedQuestions.has(currentIndex) && selectedOption !== null ? `Student's answer: ${String.fromCharCode(65 + selectedOption)}) ${current.options[selectedOption]}` : ""}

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

  const getDifficultyColor = (diff: string) => {
    switch (diff?.toLowerCase()) {
      case "easy": return "bg-green-brand/20 text-green-brand border-green-brand/30";
      case "medium": return "bg-yellow-brand/20 text-foreground border-yellow-brand/30";
      case "hard": return "bg-coral/20 text-coral-brand border-coral/30";
      default: return "bg-secondary text-foreground border-foreground/10";
    }
  };

  const getGridColor = (idx: number) => {
    const q = questions[idx];
    if (testComplete) {
      if (answers[idx] === q.correct_answer) return "bg-green-brand text-white border-green-brand";
      if (answers[idx] !== undefined) return "bg-coral text-white border-coral";
      return "bg-secondary border-foreground/20";
    }
    if (marked.has(idx)) return "bg-yellow-brand text-foreground border-yellow-brand";
    if (answers[idx] !== undefined) return "bg-blue-brand text-white border-blue-brand";
    if (idx === currentIndex) return "bg-foreground text-background border-foreground";
    switch (q?.difficulty?.toLowerCase()) {
      case "easy": return "bg-green-brand/15 text-green-brand border-green-brand/50";
      case "medium": return "bg-yellow-brand/15 text-foreground border-yellow-brand/50";
      case "hard": return "bg-coral/15 text-coral-brand border-coral/50";
      default: return "bg-secondary border-foreground/20";
    }
  };

  // ── Results screen ──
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
                <CardTitle className="text-xl font-black uppercase tracking-tight">Test tugadi</CardTitle>
                <p className="text-sm text-muted-foreground font-medium">{domain}</p>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="text-center p-4 border-2 border-foreground">
                    <p className="text-3xl font-black text-blue-brand">{results.percentage}%</p>
                    <p className="text-xs font-bold uppercase text-muted-foreground">Ball</p>
                  </div>
                  <div className="text-center p-4 border-2 border-foreground">
                    <p className="text-3xl font-black text-green-brand">{results.correct}</p>
                    <p className="text-xs font-bold uppercase text-muted-foreground">To'g'ri</p>
                  </div>
                  <div className="text-center p-4 border-2 border-foreground">
                    <p className="text-3xl font-black text-coral-brand">{results.total - results.correct}</p>
                    <p className="text-xs font-bold uppercase text-muted-foreground">Noto'g'ri</p>
                  </div>
                </div>
                <Button
                  onClick={onExit}
                  className="w-full bg-foreground text-background font-bold uppercase border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
                >
                  Testlarga qaytish
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Answer review */}
          <Card className="border-2 border-foreground">
            <CardHeader className="border-b-2 border-foreground">
              <CardTitle className="font-black uppercase tracking-tight">Javoblar tahlili</CardTitle>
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
                          To'g'ri: <MathRenderer text={q.options[q.correct_answer]} />
                        </p>
                        {userAnswer !== undefined && userAnswer !== q.correct_answer && (
                          <p className="text-xs text-coral-brand">Sizning javob: <MathRenderer text={q.options[userAnswer]} /></p>
                        )}
                        {userAnswer === undefined && (
                          <p className="text-xs text-yellow-brand font-bold">Javob berilmagan</p>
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

  // ── Main test interface ──
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Compact top bar ── */}
      <div className="border-b-2 border-foreground bg-card sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5">
          <div className="flex items-center justify-between gap-2">
            {/* Left: back + info */}
            <div className="flex items-center gap-2 min-w-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={onExit}
                className="font-bold text-xs uppercase px-2 py-1 h-7 shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                Orqaga
              </Button>
              <Badge variant="outline" className="font-bold text-[10px] uppercase hidden sm:inline-flex">
                {examType === "sat-math" ? "SAT Math" : "SAT English"}
              </Badge>
            </div>

            {/* Center: question counter */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => currentIndex > 0 && setCurrentIndex(i => i - 1)}
                disabled={currentIndex === 0}
                className="h-7 w-7 p-0"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <button
                onClick={() => setShowGrid(!showGrid)}
                className="flex items-center gap-1.5 px-3 py-1 bg-foreground text-background font-black text-sm hover:bg-foreground/90 transition-colors"
              >
                <span>{currentIndex + 1}</span>
                <span className="text-background/60">/</span>
                <span className="text-background/60">{totalQuestions}</span>
              </button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => currentIndex < totalQuestions - 1 && setCurrentIndex(i => i + 1)}
                disabled={currentIndex === totalQuestions - 1}
                className="h-7 w-7 p-0"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            {/* Right: actions */}
            <div className="flex items-center gap-1.5">
              {current?.difficulty && (
                <Badge className={cn("font-bold text-[10px] border", getDifficultyColor(current.difficulty))}>
                  {current.difficulty}
                </Badge>
              )}
              <Button
                variant={highlightMode ? "default" : "ghost"}
                size="sm"
                onClick={() => setHighlightMode((prev) => !prev)}
                className={cn(
                  "h-7 px-2 text-[10px] font-bold uppercase gap-1",
                  highlightMode && "bg-accent text-accent-foreground hover:bg-accent/90"
                )}
                title="Highlight"
              >
                <Highlighter className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Highlight</span>
              </Button>
              <Button
                variant={marked.has(currentIndex) ? "default" : "ghost"}
                size="sm"
                onClick={toggleMark}
                className={cn(
                  "h-7 w-7 p-0",
                  marked.has(currentIndex) && "bg-yellow-brand text-foreground hover:bg-yellow-brand/80"
                )}
                title="Ko'rib chiqish uchun belgilash"
              >
                <Bookmark className="h-3.5 w-3.5" />
              </Button>
              <div className="flex items-center gap-1 text-xs font-mono text-muted-foreground">
                <Clock className="h-3 w-3" />
                {formatTime(questionElapsed)}
              </div>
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
            className="border-b-2 border-foreground bg-card overflow-hidden sticky top-[49px] z-10"
          >
            <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase text-muted-foreground">Savollar</p>
                <div className="flex items-center gap-3 text-[10px]">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-blue-brand border border-blue-brand inline-block" /> Javob berilgan</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-yellow-brand border border-yellow-brand inline-block" /> Belgilangan</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {questions.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => jumpTo(idx)}
                    className={cn(
                      "w-7 h-7 text-[10px] font-bold border transition-all",
                      getGridColor(idx),
                      idx === currentIndex && "ring-2 ring-foreground ring-offset-1"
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
        {/* Main content: passage + question */}
        <div className={cn("flex-1 overflow-y-auto", showAI ? "hidden lg:block" : "")}>
          <div className="max-w-5xl mx-auto w-full px-3 sm:px-4 py-4">
            {/* Domain info */}
            <div className="mb-3">
              <p className="text-xs font-bold uppercase text-muted-foreground tracking-wide">{domain}</p>
            </div>

            <div className={cn("grid gap-4", current?.passage_text ? "lg:grid-cols-2" : "")}>
              {/* Passage panel */}
              {current?.passage_text ? (
                <Card className="border-2 border-foreground flex flex-col">
                  <CardContent className="p-4 flex-1">
                    <ScrollArea className="h-[300px] lg:h-[calc(100vh-220px)]">
                      {current?.svg_content && (
                        <div
                          className="mb-4 p-3 bg-card border-2 border-foreground/10 overflow-x-auto flex justify-center"
                          dangerouslySetInnerHTML={{ __html: current.svg_content }}
                        />
                      )}
                      <SelectableTextSurface
                        highlightEnabled={highlightMode}
                        source={examType === "sat-math" ? "sat_math_test" : "sat_test"}
                        sourceContext={`${domain} — ${skill}`}
                        examType="sat"
                        resetKey={`${current.id}-${currentIndex}`}
                        className="text-sm leading-relaxed whitespace-pre-wrap pr-4"
                      >
                        <PassageWithUnderline
                          passage={current.passage_text}
                          question={current.question_text || ""}
                          options={current.options || []}
                        />
                      </SelectableTextSurface>
                    </ScrollArea>
                  </CardContent>
                </Card>
              ) : null}

              {/* Question panel */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentIndex}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                  className="flex flex-col"
                >
                  <Card className="border-2 border-foreground flex-1 flex flex-col">
                    <CardContent className="p-4 flex-1 flex flex-col">
                      {/* SVG for math (no passage) */}
                      {current?.svg_content && !current?.passage_text && (
                        <div
                          className="mb-4 p-3 bg-card border-2 border-foreground/10 overflow-x-auto flex justify-center"
                          dangerouslySetInnerHTML={{ __html: current.svg_content }}
                        />
                      )}
                      <p className="text-base font-bold mb-4 leading-relaxed">
                        <MathBlock text={current?.question_text || ""} />
                      </p>
                      <div className="space-y-2 flex-1">
                        {current?.options.map((option, idx) => {
                          const isChecked = checkedQuestions.has(currentIndex);
                          const isSelected = selectedOption === idx;
                          const isCorrect = idx === current.correct_answer;

                          let borderClass = "border-foreground/15 hover:border-foreground/40 hover:bg-secondary/50";
                          if (isChecked) {
                            if (isCorrect) borderClass = "border-green-brand bg-green-brand/10";
                            else if (isSelected) borderClass = "border-coral bg-coral/10";
                            else borderClass = "border-foreground/10";
                          } else if (isSelected) {
                            borderClass = "border-blue-brand bg-blue-brand/5";
                          }

                          let boxClass = "border-foreground/20 bg-background";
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
                                "w-full text-left p-3 border-2 transition-all min-h-[44px] flex items-center gap-3 group",
                                borderClass,
                                isChecked && "cursor-default"
                              )}
                            >
                              <div className={cn(
                                "w-7 h-7 border-2 flex items-center justify-center font-black text-xs shrink-0 transition-all",
                                boxClass
                              )}>
                                {isChecked && isCorrect ? <CheckCircle2 className="h-3.5 w-3.5" /> :
                                  isChecked && isSelected && !isCorrect ? <XCircle className="h-3.5 w-3.5" /> :
                                    String.fromCharCode(65 + idx)}
                              </div>
                              <span className="text-sm"><MathRenderer text={option} /></span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Check button */}
                      {selectedOption !== null && !checkedQuestions.has(currentIndex) && (
                        <Button
                          onClick={handleCheck}
                          className="mt-4 w-full bg-blue-brand text-white font-bold uppercase border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
                        >
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Javobni tekshirish
                        </Button>
                      )}

                      {/* Explanation after check */}
                      {checkedQuestions.has(currentIndex) && current?.explanation && (
                        <div className="mt-4 p-3 border-2 border-foreground/15 bg-secondary/50 text-sm">
                          <p className="font-bold text-xs uppercase text-muted-foreground mb-1">Tushuntirish</p>
                          <p className="leading-relaxed"><MathRenderer text={current.explanation} /></p>
                        </div>
                      )}

                      {/* AI Ustoz quick action after checking */}
                      {checkedQuestions.has(currentIndex) && (
                        <Button
                          onClick={() => {
                            setShowAI(true);
                            if (aiMessages.length === 0) {
                              handleAskAI();
                            }
                          }}
                          variant="outline"
                          className="mt-3 w-full border-2 border-accent/30 text-accent hover:bg-accent/5 font-bold text-xs uppercase gap-2"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Explain with AI Tutor
                        </Button>
                      )}
                    </CardContent>
                  </Card>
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
              transition={{ duration: 0.2 }}
              className="lg:max-w-[400px] lg:w-[400px] w-full border-l-0 lg:border-l-2 border-foreground bg-card flex flex-col h-[calc(100vh-120px)] max-h-[calc(100vh-120px)]"
            >
              {/* AI Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b-2 border-foreground bg-accent/5 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 bg-accent text-white flex items-center justify-center">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-black uppercase">AI Tutor</p>
                    <p className="text-[10px] text-muted-foreground">
                      {(() => { const l = getLimits(); return `${l.ai_requests.used}/${l.ai_requests.max}`; })()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => { aiClear(); }}
                    className="h-7 w-7 p-0 text-muted-foreground"
                    title="Chatni tozalash"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAI(false)}
                    className="h-7 w-7 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* AI Messages - self-contained scroll */}
              <div className="flex-1 overflow-y-auto min-h-0 px-4 py-3">
                {aiMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full py-8 text-center">
                    <div className="w-12 h-12 bg-accent/10 border-2 border-accent/20 flex items-center justify-center mb-3">
                      <Sparkles className="h-6 w-6 text-accent" />
                    </div>
                    <p className="text-sm font-bold mb-1">AI Tutor</p>
                    <p className="text-xs text-muted-foreground mb-4">Ask about the question or use a quick action below</p>
                    <div className="space-y-2 w-full">
                      <button
                        onClick={() => handleAskAI("Explain this question to me step by step")}
                        className="w-full text-left text-xs p-2.5 border-2 border-foreground/10 hover:border-accent/30 hover:bg-accent/5 transition-all"
                      >
                        📖 Explain the question
                      </button>
                      <button
                        onClick={() => handleAskAI("Analyze each answer choice and explain why the correct answer is right")}
                        className="w-full text-left text-xs p-2.5 border-2 border-foreground/10 hover:border-accent/30 hover:bg-accent/5 transition-all"
                      >
                        🔍 Analyze answer choices
                      </button>
                      <button
                        onClick={() => handleAskAI("Teach me the general strategy and approach for solving this type of question")}
                        className="w-full text-left text-xs p-2.5 border-2 border-foreground/10 hover:border-accent/30 hover:bg-accent/5 transition-all"
                      >
                        💡 Teach me the strategy
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {aiMessages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={cn(
                          "text-sm",
                          msg.role === "user" ? "flex justify-end" : ""
                        )}
                      >
                        {msg.role === "user" ? (
                          <div className="bg-foreground text-background px-3 py-2 max-w-[85%] text-xs">
                            {msg.content}
                          </div>
                        ) : (
                          <div className="bg-secondary/70 border border-foreground/10 px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap">
                            {msg.content}
                          </div>
                        )}
                      </div>
                    ))}
                    {aiLoading && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        AI Tutor is typing...
                      </div>
                    )}
                    <div ref={aiChatEndRef} />
                  </div>
                )}
              </div>

              {/* AI Input */}
              <form onSubmit={handleAISubmit} className="border-t-2 border-foreground p-3 shrink-0">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Ask a question..."
                    className="flex-1 text-sm px-3 py-2 border-2 border-foreground/20 bg-background focus:border-accent focus:outline-none transition-colors"
                    disabled={aiLoading}
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!aiInput.trim() || aiLoading}
                    className="bg-accent text-white border-2 border-foreground h-[38px] w-[38px] p-0"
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
      <div className="border-t-2 border-foreground bg-card sticky bottom-0 z-10">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => currentIndex > 0 && setCurrentIndex((i) => i - 1)}
                disabled={currentIndex === 0}
                className="font-bold uppercase border-2 border-foreground h-8 text-xs"
              >
                <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                Oldingi
              </Button>
              {/* AI toggle button (mobile-friendly) */}
              <Button
                variant={showAI ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setShowAI(!showAI);
                  if (!showAI && aiMessages.length === 0 && checkedQuestions.has(currentIndex)) {
                    handleAskAI();
                  }
                }}
                className={cn(
                  "h-8 text-xs font-bold uppercase border-2 gap-1",
                  showAI
                    ? "bg-accent text-white border-accent"
                    : "border-foreground/30 text-accent"
                )}
              >
                <Bot className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">AI Tutor</span>
              </Button>
            </div>
            <span className="text-[10px] font-bold text-muted-foreground">
              {Object.keys(answers).length}/{totalQuestions}
            </span>
            {currentIndex === totalQuestions - 1 ? (
              <Button
                onClick={handleSubmit}
                size="sm"
                className="bg-green-brand text-white font-bold uppercase border-2 border-foreground shadow-brutal-sm hover:shadow-brutal h-8 text-xs"
              >
                Topshirish
              </Button>
            ) : (
              <Button
                onClick={() => setCurrentIndex((i) => i + 1)}
                size="sm"
                className="bg-foreground text-background font-bold uppercase border-2 border-foreground h-8 text-xs"
              >
                Keyingi
                <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
