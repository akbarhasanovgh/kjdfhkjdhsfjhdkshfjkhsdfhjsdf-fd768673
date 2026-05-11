import { sanitizeSvg } from "@/lib/sanitizeHtml";
import { useState, useCallback } from "react";
import { useBoardStore } from "@/stores/boardStore";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Loader2,
  GraduationCap,
  ArrowLeft,
  Filter,
} from "lucide-react";
import { useCBLookup, useCBQuestionsWithProgress, type CBDomain } from "@/hooks/useCollegeBoard";
import type { NormalizedQuestion } from "@/hooks/usePineSAT";
import { MathRenderer, MathBlock } from "@/components/learning/MathRenderer";
import { SkillQuestionRunner } from "@/components/learning/SkillQuestionRunner";
import { cn } from "@/lib/utils";

type Phase = "select" | "loading" | "test" | "results";
type DifficultyFilter = "E" | "M" | "H" | null;

function MiniQuestionRunner({
  questions,
  onExit,
  domain,
  examType,
}: {
  questions: NormalizedQuestion[];
  onExit: () => void;
  domain: string;
  examType: string;
}) {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [selected, setSelected] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [showGrid, setShowGrid] = useState(false);

  const current = questions[idx];
  const total = questions.length;

  const handleSelect = (i: number) => {
    if (checked.has(idx)) return;
    setSelected(i);
  };

  const handleCheck = () => {
    if (selected === null) return;
    setAnswers((p) => ({ ...p, [idx]: selected }));
    setChecked((p) => new Set(p).add(idx));
  };

  const goTo = (i: number) => {
    setIdx(i);
    setSelected(answers[i] ?? null);
    setShowGrid(false);
  };

  if (done) {
    let correct = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.correct_answer) correct++;
    });
    const pct = Math.round((correct / total) * 100);
    return (
      <div className="flex flex-col h-full p-3">
        <div className="text-center mb-4">
          <div className="w-12 h-12 mx-auto border-2 border-foreground flex items-center justify-center mb-2">
            {pct >= 70 ? <CheckCircle2 className="h-7 w-7 text-green-brand" /> : <RotateCcw className="h-7 w-7 text-yellow-brand" />}
          </div>
          <p className="font-black text-lg">{pct}%</p>
          <p className="text-xs text-muted-foreground">{correct}/{total} to'g'ri</p>
        </div>
        <ScrollArea className="flex-1 mb-3">
          <div className="space-y-2 pr-2">
            {questions.map((q, i) => {
              const isCorrect = answers[i] === q.correct_answer;
              return (
                <div key={q.id} className={cn("p-2 border text-xs", isCorrect ? "border-green-brand/50 bg-green-brand/5" : "border-destructive/50 bg-destructive/5")}>
                  <div className="flex items-start gap-1.5">
                    {isCorrect ? <CheckCircle2 className="h-3.5 w-3.5 text-green-brand mt-0.5 shrink-0" /> : <XCircle className="h-3.5 w-3.5 text-destructive mt-0.5 shrink-0" />}
                    <div className="min-w-0">
                      <p className="font-bold line-clamp-1"><MathRenderer text={q.question_text} /></p>
                      <p className="text-green-brand">✓ <MathRenderer text={q.options[q.correct_answer]} /></p>
                      {answers[i] !== undefined && answers[i] !== q.correct_answer && (
                        <p className="text-destructive">✗ <MathRenderer text={q.options[answers[i]]} /></p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
        <Button onClick={onExit} size="sm" className="w-full bg-foreground text-background font-bold text-xs">
          Qaytish
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-foreground/10 bg-secondary/30 shrink-0">
        <Button variant="ghost" size="sm" onClick={onExit} className="h-6 px-1.5 text-[10px] font-bold uppercase">
          <ArrowLeft className="h-3 w-3 mr-1" /> Orqaga
        </Button>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => idx > 0 && goTo(idx - 1)} disabled={idx === 0} className="h-6 w-6 p-0">
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <button
            onClick={() => setShowGrid(!showGrid)}
            className="px-2 py-0.5 bg-foreground text-background text-xs font-black hover:bg-foreground/90 transition-colors"
          >
            {idx + 1}<span className="text-background/50">/{total}</span>
          </button>
          <Button variant="ghost" size="sm" onClick={() => idx < total - 1 && goTo(idx + 1)} disabled={idx === total - 1} className="h-6 w-6 p-0">
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
        {current?.difficulty && (
          <Badge variant="outline" className="text-[9px] font-bold uppercase">{current.difficulty}</Badge>
        )}
      </div>

      {/* Question grid */}
      {showGrid && (
        <div className="border-b border-foreground/10 bg-secondary/50 p-1.5 shrink-0">
          <div className="flex items-center gap-2 mb-1.5 px-0.5">
            <span className="flex items-center gap-1 text-[8px] text-muted-foreground"><span className="w-2 h-2 rounded-sm bg-green-brand inline-block" />Easy</span>
            <span className="flex items-center gap-1 text-[8px] text-muted-foreground"><span className="w-2 h-2 rounded-sm bg-yellow-brand inline-block" />Medium</span>
            <span className="flex items-center gap-1 text-[8px] text-muted-foreground"><span className="w-2 h-2 rounded-sm bg-destructive inline-block" />Hard</span>
          </div>
          <ScrollArea className="max-h-48">
            <div className="flex flex-wrap gap-[3px]">
              {questions.map((q, i) => {
                const answered = answers[i] !== undefined;
                const isCorrect = checked.has(i) && answers[i] === q.correct_answer;
                const isWrong = checked.has(i) && answers[i] !== q.correct_answer;
                const diffColor = !answered && !checked.has(i)
                  ? q.difficulty === "easy"
                    ? "bg-green-brand/15 border-green-brand/40 text-green-brand hover:bg-green-brand/25"
                    : q.difficulty === "hard"
                    ? "bg-destructive/15 border-destructive/40 text-destructive hover:bg-destructive/25"
                    : "bg-yellow-brand/15 border-yellow-brand/40 text-foreground hover:bg-yellow-brand/25"
                  : "";
                return (
                  <button
                    key={i}
                    onClick={() => goTo(i)}
                    className={cn(
                      "w-5 h-5 text-[7px] font-bold border rounded-sm transition-all shrink-0",
                      i === idx && "ring-1 ring-primary ring-offset-1",
                      isCorrect && "bg-green-brand text-white border-green-brand",
                      isWrong && "bg-destructive text-white border-destructive",
                      !checked.has(i) && answered && "bg-primary text-primary-foreground border-primary",
                      !answered && !checked.has(i) && diffColor
                    )}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        </div>
      )}

      {/* Content */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-3 space-y-3">
          {current?.passage_text && (
            <div className="p-2.5 bg-secondary/50 border border-foreground/10 text-xs leading-relaxed max-h-40 overflow-y-auto">
              <MathBlock text={current.passage_text} />
            </div>
          )}
          {current?.svg_content && (
            <div className="cb-diagram" dangerouslySetInnerHTML={{ __html: sanitizeSvg(current.svg_content) }} />
          )}
          <p className="text-sm font-bold"><MathBlock text={current?.question_text || ""} /></p>
          <div className="space-y-1.5">
            {current?.options.map((opt, i) => {
              const isChecked = checked.has(idx);
              const isCorrect = i === current.correct_answer;
              const isSelected = selected === i;
              const wasWrong = isChecked && isSelected && !isCorrect;
              return (
                <button
                  key={i}
                  onClick={() => handleSelect(i)}
                  className={cn(
                    "w-full text-left p-2.5 border-2 text-xs transition-all flex gap-2",
                    isChecked && isCorrect && "border-green-brand bg-green-brand/10",
                    wasWrong && "border-destructive bg-destructive/10",
                    !isChecked && isSelected && "border-foreground bg-secondary",
                    !isChecked && !isSelected && "border-foreground/15 hover:border-foreground/40"
                  )}
                >
                  <span className="font-black shrink-0">{String.fromCharCode(65 + i)}.</span>
                  <MathRenderer text={opt} />
                </button>
              );
            })}
          </div>
          {isChecked(idx) && current?.explanation && (
            <div className="p-2 bg-secondary border border-foreground/10 text-xs">
              <p className="font-bold mb-1">Tushuntirish:</p>
              <MathRenderer text={current.explanation} />
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Bottom actions */}
      <div className="flex gap-2 p-3 border-t border-foreground/10 shrink-0">
        {!checked.has(idx) ? (
          <Button onClick={handleCheck} disabled={selected === null} size="sm" className="flex-1 bg-foreground text-background font-bold text-xs h-8">
            Tekshirish
          </Button>
        ) : idx < total - 1 ? (
          <Button onClick={() => goTo(idx + 1)} size="sm" className="flex-1 bg-foreground text-background font-bold text-xs h-8">
            Keyingi <ChevronRight className="h-3 w-3 ml-1" />
          </Button>
        ) : (
          <Button onClick={() => setDone(true)} size="sm" className="flex-1 bg-green-brand text-white font-bold text-xs h-8">
            Tugatish
          </Button>
        )}
      </div>
    </div>
  );

  function isChecked(i: number) {
    return checked.has(i);
  }
}

export function SATTestWidget({ widgetId }: { widgetId: string }) {
  const config = useBoardStore((s) => s.widgets.find((w) => w.id === widgetId)?.config || {});

  const [phase, setPhase] = useState<Phase>(config.testSection ? "select" : "select");
  const [testSection, setTestSection] = useState<"rw" | "math">(config.testSection || "rw");
  const [domainName, setDomainName] = useState("");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>(null);

  const { data: cbLookup, isLoading: lookupLoading } = useCBLookup();
  const { questions, progress, fetchQuestions, reset } = useCBQuestionsWithProgress();

  const isLoading = progress.phase === "listing" || progress.phase === "details";
  const isDone = progress.phase === "done" && questions.length > 0;
  const progressPct = progress.total > 0 ? Math.round((progress.loaded / progress.total) * 100) : 0;

  const startDomain = useCallback((test: "rw" | "math", domainId: string, name: string) => {
    setTestSection(test);
    setDomainName(name);
    setPhase("loading");
    fetchQuestions(test, domainId, difficulty);
  }, [fetchQuestions, difficulty]);

  const exitTest = useCallback(() => {
    reset();
    setPhase("select");
    setDomainName("");
  }, [reset]);

  // When questions loaded, go to test
  if (phase === "loading" && isDone) {
    setPhase("test");
  }

  // Test runner
  if (phase === "test" && questions.length > 0) {
    return (
      <SkillQuestionRunner
        questions={questions}
        onExit={exitTest}
        domain={domainName}
        skill={domainName}
        examType={testSection === "math" ? "sat-math" : "sat"}
      />
    );
  }

  // Loading
  if (phase === "loading" && isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 p-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-xs font-bold uppercase text-muted-foreground">
          {progress.phase === "listing" ? "Savollar qidirilmoqda..." : `Yuklanmoqda ${progress.loaded}/${progress.total}`}
        </p>
        {progress.total > 0 && <Progress value={progressPct} className="w-full max-w-48 h-2" />}
      </div>
    );
  }

  // Domain selection
  const rwDomains: CBDomain[] = cbLookup?.lookupData?.domain?.["R&W"] || [];
  const mathDomains: CBDomain[] = cbLookup?.lookupData?.domain?.Math || [];

  const diffOptions: { label: string; code: DifficultyFilter; color: string }[] = [
    { label: "All", code: null, color: "bg-foreground text-background" },
    { label: "E", code: "E", color: "bg-green-brand text-white" },
    { label: "M", code: "M", color: "bg-yellow-brand text-foreground" },
    { label: "H", code: "H", color: "bg-destructive text-white" },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Section tabs */}
      <div className="flex border-b border-foreground/10 shrink-0">
        <button
          onClick={() => setTestSection("rw")}
          className={cn("flex-1 py-2 text-xs font-bold uppercase transition-colors",
            testSection === "rw" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"
          )}
        >
          <BookOpen className="h-3.5 w-3.5 inline mr-1" /> English
        </button>
        <button
          onClick={() => setTestSection("math")}
          className={cn("flex-1 py-2 text-xs font-bold uppercase transition-colors",
            testSection === "math" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"
          )}
        >
          <GraduationCap className="h-3.5 w-3.5 inline mr-1" /> Math
        </button>
      </div>

      {/* Difficulty filter */}
      <div className="flex items-center gap-1 px-3 py-2 border-b border-foreground/5 shrink-0">
        <Filter className="h-3 w-3 text-muted-foreground" />
        {diffOptions.map((opt) => (
          <button
            key={opt.label}
            onClick={() => setDifficulty(opt.code)}
            className={cn(
              "px-2 py-0.5 text-[10px] font-bold uppercase border transition-all",
              difficulty === opt.code ? `${opt.color} border-foreground` : "bg-secondary/50 text-muted-foreground border-foreground/10"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Domains list */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-3 space-y-1.5">
          {lookupLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            (testSection === "rw" ? rwDomains : mathDomains).map((domain) => (
              <button
                key={domain.id}
                onClick={() => startDomain(testSection, domain.primaryClassCd, domain.text)}
                className="w-full text-left p-2.5 border-2 border-foreground/10 hover:border-foreground hover:bg-secondary/50 transition-all flex items-center justify-between group"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{domain.text}</p>
                  <p className="text-[10px] text-muted-foreground">{domain.skill?.length || 0} skills</p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground shrink-0 transition-colors" />
              </button>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
