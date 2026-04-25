import { useState, useEffect, useCallback } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useIELTSTestDetail, useSaveTestAttempt } from "@/hooks/useIELTSTests";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  ArrowLeft, BookOpen, Headphones, PenLine, Mic,
  Clock, Check, AlertCircle,
  Eye, EyeOff, Send
} from "lucide-react";
import React from "react";

const ROSE = {
  bg: "bg-rose-500/10",
  ring: "ring-rose-500/20",
  icon: "text-rose-500",
  accent: "text-rose-500",
  bar: "bg-rose-500",
};

/** Render basic markdown */
function RenderMarkdown({ text, className }: { text: string; className?: string }) {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  const elements = parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={i}>{part.slice(1, -1)}</em>;
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
  return <div className={cn("whitespace-pre-wrap", className)}>{elements}</div>;
}

type Section = "reading" | "writing" | "listening" | "speaking";

const sectionTabs: { key: Section; label: string; icon: React.ElementType }[] = [
  { key: "reading", label: "Reading", icon: BookOpen },
  { key: "listening", label: "Listening", icon: Headphones },
  { key: "writing", label: "Writing", icon: PenLine },
  { key: "speaking", label: "Speaking", icon: Mic },
];

export default function IELTSTestPage() {
  const { testId } = useParams<{ testId: string }>();
  const [searchParams] = useSearchParams();
  const { data, isLoading } = useIELTSTestDetail(testId);
  const saveAttempt = useSaveTestAttempt();

  const initialSection = (searchParams.get("section") as Section) || "reading";
  const [activeSection, setActiveSection] = useState<Section>(initialSection);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showResults, setShowResults] = useState(false);
  const [timer, setTimer] = useState(0);
  const [timerActive, setTimerActive] = useState(true);

  useEffect(() => {
    if (!timerActive) return;
    const interval = setInterval(() => setTimer((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, [timerActive]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const setAnswer = useCallback((qId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
  }, []);

  const handleSubmit = async () => {
    setTimerActive(false);
    setShowResults(true);

    if (data?.test) {
      let readingCorrect = 0, readingTotal = 0;
      data.reading?.forEach((p: any) => {
        p.questions?.forEach((q: any) => {
          readingTotal++;
          if (answers[q.id]?.toLowerCase().trim() === q.correct_answer?.toLowerCase().trim()) readingCorrect++;
        });
      });

      let listeningCorrect = 0, listeningTotal = 0;
      data.listening?.forEach((s: any) => {
        s.questions?.forEach((q: any) => {
          listeningTotal++;
          if (answers[q.id]?.toLowerCase().trim() === q.correct_answer?.toLowerCase().trim()) listeningCorrect++;
        });
      });

      const readingBand = rawToBand(readingCorrect, readingTotal);
      const listeningBand = rawToBand(listeningCorrect, listeningTotal);

      try {
        await saveAttempt.mutateAsync({
          test_id: testId,
          section: activeSection,
          status: "completed",
          answers,
          reading_score: readingBand,
          listening_score: listeningBand,
          time_taken_seconds: timer,
          completed_at: new Date().toISOString(),
        });
        toast.success("Natijalar saqlandi!");
      } catch {
        toast.error("Natijalarni saqlashda xatolik");
      }
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-12 w-64 mb-6 rounded-2xl" />
          <Skeleton className="h-[600px] rounded-2xl" />
        </div>
      </Layout>
    );
  }

  if (!data?.test) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12 text-center">
          <AlertCircle className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" />
          <h2 className="text-base font-semibold tracking-tight mb-2">Test topilmadi</h2>
          <Link to="/prepare/ielts" className="text-rose-500 underline text-sm">Ortga qaytish</Link>
        </div>
      </Layout>
    );
  }

  const availableSections = sectionTabs.filter((t) => {
    if (t.key === "reading") return data.reading?.length > 0;
    if (t.key === "writing") return data.writing?.length > 0;
    if (t.key === "listening") return data.listening?.length > 0;
    if (t.key === "speaking") return data.speaking?.length > 0;
    return false;
  });

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* Top bar */}
        <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-2xl border-b border-border/60">
          <div className="container mx-auto px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link to="/prepare/ielts" className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-foreground/5 transition-colors shrink-0">
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <span className="text-sm font-semibold tracking-tight truncate">
                {data.test.title}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 px-3 py-1.5 text-xs font-mono">
                <Clock className="h-3.5 w-3.5 text-rose-500" />
                {formatTime(timer)}
              </div>
              {!showResults && (
                <Button
                  size="sm"
                  onClick={handleSubmit}
                  className="rounded-full text-xs font-semibold h-8 bg-rose-500 hover:bg-rose-500/90 text-white"
                >
                  <Send className="h-3 w-3 mr-1.5" /> Topshirish
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Section tabs */}
        <div className="container mx-auto px-4 pt-4">
          <div className="inline-flex rounded-full bg-card/60 backdrop-blur-xl border border-border/60 p-1 overflow-x-auto max-w-full">
            {availableSections.map((tab) => {
              const Icon = tab.icon;
              const active = activeSection === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveSection(tab.key)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap",
                    active ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 py-5 pb-12">
          {activeSection === "reading" && (
            <ReadingSection passages={data.reading || []} answers={answers} setAnswer={setAnswer} showResults={showResults} />
          )}
          {activeSection === "listening" && (
            <ListeningSection sections={data.listening || []} answers={answers} setAnswer={setAnswer} showResults={showResults} />
          )}
          {activeSection === "writing" && (
            <WritingSection tasks={data.writing || []} answers={answers} setAnswer={setAnswer} showResults={showResults} />
          )}
          {activeSection === "speaking" && (
            <SpeakingSection parts={data.speaking || []} />
          )}
        </div>
      </div>
    </Layout>
  );
}

function rawToBand(correct: number, total: number): number {
  if (total === 0) return 0;
  const pct = correct / total;
  if (pct >= 0.95) return 9;
  if (pct >= 0.875) return 8.5;
  if (pct >= 0.8) return 8;
  if (pct >= 0.725) return 7.5;
  if (pct >= 0.65) return 7;
  if (pct >= 0.575) return 6.5;
  if (pct >= 0.5) return 6;
  if (pct >= 0.425) return 5.5;
  if (pct >= 0.35) return 5;
  if (pct >= 0.275) return 4.5;
  if (pct >= 0.2) return 4;
  if (pct >= 0.15) return 3.5;
  return 3;
}

function PassagePill({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all",
        active ? "bg-foreground text-background" : "bg-card/60 backdrop-blur-xl border border-border/60 text-muted-foreground hover:text-foreground"
      )}
    >
      {label}
    </button>
  );
}

// Reading
function ReadingSection({
  passages, answers, setAnswer, showResults,
}: {
  passages: any[];
  answers: Record<string, string>;
  setAnswer: (id: string, val: string) => void;
  showResults: boolean;
}) {
  const [activePassage, setActivePassage] = useState(0);
  const passage = passages[activePassage];

  if (!passage) return <div className="text-center text-sm text-muted-foreground py-12">Reading kontenti yo'q</div>;

  return (
    <div className="flex flex-col lg:flex-row gap-4">
      {/* Mobile passage tabs */}
      <div className="flex lg:hidden gap-2 mb-1 overflow-x-auto">
        {passages.map((p: any, i: number) => (
          <PassagePill key={p.id} active={activePassage === i} label={`Passage ${i + 1}`} onClick={() => setActivePassage(i)} />
        ))}
      </div>

      {/* Passage */}
      <div className="lg:w-1/2 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-border/60 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Reading Passage {activePassage + 1}
          </span>
          <span className="text-[10px] text-muted-foreground">{passage.word_count} words</span>
        </div>
        <div className="hidden lg:flex gap-1.5 px-3 py-2 border-b border-border/60">
          {passages.map((_: any, i: number) => (
            <PassagePill key={i} active={activePassage === i} label={`P${i + 1}`} onClick={() => setActivePassage(i)} />
          ))}
        </div>
        <div className="p-5 sm:p-6 overflow-y-auto max-h-[600px]">
          <h3 className="text-base font-semibold tracking-tight mb-3">{passage.title}</h3>
          <RenderMarkdown text={passage.passage_text} className="text-sm leading-relaxed text-foreground/90" />
        </div>
      </div>

      {/* Questions */}
      <div className="lg:w-1/2 overflow-y-auto max-h-[700px] pr-1">
        <div className="space-y-2">
          {(() => {
            const questions = passage.questions || [];
            const groups: { instruction: string | null; items: any[] }[] = [];
            let lastInstruction: string | null = "__INIT__";
            questions.forEach((q: any) => {
              const gi = q.group_instruction || null;
              if (gi !== lastInstruction) {
                groups.push({ instruction: gi, items: [q] });
                lastInstruction = gi;
              } else {
                groups[groups.length - 1].items.push(q);
              }
            });
            return groups.map((group, gi) => (
              <div key={gi} className="space-y-1.5">
                {group.instruction && (
                  <div className={cn("rounded-2xl p-3 ring-1 ring-inset", ROSE.bg, ROSE.ring)}>
                    <p className={cn("text-[11px] font-semibold leading-relaxed whitespace-pre-wrap", ROSE.accent)}>
                      {group.instruction}
                    </p>
                  </div>
                )}
                {group.items.map((q: any) => (
                  <QuestionCard
                    key={q.id}
                    question={{ ...q, group_instruction: null }}
                    answer={answers[q.id] || ""}
                    setAnswer={(val) => setAnswer(q.id, val)}
                    showResults={showResults}
                  />
                ))}
              </div>
            ));
          })()}
        </div>
      </div>
    </div>
  );
}

function QuestionCard({
  question, answer, setAnswer, showResults,
}: {
  question: any;
  answer: string;
  setAnswer: (val: string) => void;
  showResults: boolean;
}) {
  const isCorrect = answer?.toLowerCase().trim() === question.correct_answer?.toLowerCase().trim();
  const qType = question.question_type;

  const renderInput = () => {
    if (qType === "matching_headings") {
      const headingOptions: { value: string; text: string }[] = [];
      if (question.group_instruction) {
        const lines = question.group_instruction.split("\n");
        for (const line of lines) {
          const match = line.trim().match(/^([ivxlcdm]+)\.\s+(.+)$/i);
          if (match) headingOptions.push({ value: match[1].toLowerCase(), text: `${match[1].toLowerCase()}. ${match[2]}` });
        }
      }
      if (headingOptions.length > 0) {
        return (
          <select
            value={answer}
            onChange={(e) => !showResults && setAnswer(e.target.value)}
            disabled={showResults}
            className={cn(
              "w-full px-3 py-2 text-sm rounded-xl bg-background/60 backdrop-blur-xl border focus:outline-none transition-colors appearance-none cursor-pointer",
              showResults
                ? isCorrect
                  ? "border-emerald-500/40 bg-emerald-500/5"
                  : "border-rose-500/40 bg-rose-500/5"
                : "border-border/60 focus:border-foreground/40"
            )}
          >
            <option value="">— Heading tanlang —</option>
            {headingOptions.map((h) => <option key={h.value} value={h.value}>{h.text}</option>)}
          </select>
        );
      }
    }

    if (qType === "true_false_not_given" || qType === "yes_no_not_given") {
      const options = qType === "true_false_not_given" ? ["True", "False", "Not Given"] : ["Yes", "No", "Not Given"];
      return (
        <div className="flex gap-1.5 flex-wrap">
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => !showResults && setAnswer(opt)}
              disabled={showResults}
              className={cn(
                "px-3 py-1.5 text-xs font-semibold rounded-full transition-colors",
                answer === opt
                  ? showResults
                    ? isCorrect ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 ring-1 ring-inset ring-emerald-500/30" : "bg-rose-500/15 text-rose-700 dark:text-rose-400 ring-1 ring-inset ring-rose-500/30"
                    : "bg-foreground text-background"
                  : "bg-card/60 backdrop-blur-xl border border-border/60 text-foreground/70 hover:text-foreground",
                showResults && opt === question.correct_answer && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 ring-1 ring-inset ring-emerald-500/30"
              )}
            >
              {opt}
            </button>
          ))}
        </div>
      );
    }

    if (qType === "multiple_choice" && question.options) {
      return (
        <div className="space-y-1.5">
          {(question.options as any[]).map((opt: any) => {
            const selected = answer === opt.label;
            const correctOpt = showResults && opt.label === question.correct_answer;
            return (
              <button
                key={opt.label}
                onClick={() => !showResults && setAnswer(opt.label)}
                disabled={showResults}
                className={cn(
                  "w-full text-left px-3 py-2 text-xs rounded-xl flex items-start gap-2 transition-colors border",
                  selected
                    ? showResults
                      ? isCorrect ? "border-emerald-500/40 bg-emerald-500/5" : "border-rose-500/40 bg-rose-500/5"
                      : "border-foreground/40 bg-foreground/5"
                    : "border-border/60 bg-card/40 hover:border-border",
                  correctOpt && "border-emerald-500/40 bg-emerald-500/5"
                )}
              >
                <span className="font-bold shrink-0">{opt.label}.</span>
                <span>{opt.text}</span>
              </button>
            );
          })}
        </div>
      );
    }

    return (
      <input
        type="text"
        value={answer}
        onChange={(e) => !showResults && setAnswer(e.target.value)}
        disabled={showResults}
        placeholder="Javobingizni yozing..."
        className={cn(
          "w-full px-3 py-2 text-sm rounded-xl bg-background/60 backdrop-blur-xl border focus:outline-none transition-colors",
          showResults
            ? isCorrect ? "border-emerald-500/40 bg-emerald-500/5" : "border-rose-500/40 bg-rose-500/5"
            : "border-border/60 focus:border-foreground/40"
        )}
      />
    );
  };

  return (
    <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 p-3.5">
      {question.group_instruction && (
        <p className="text-[10px] text-muted-foreground font-semibold uppercase mb-2 italic">
          {question.group_instruction}
        </p>
      )}
      <div className="flex items-start gap-2 mb-2.5">
        <span className={cn("text-[11px] font-bold rounded-full w-6 h-6 flex items-center justify-center shrink-0 ring-1 ring-inset", ROSE.bg, ROSE.ring, ROSE.accent)}>
          {question.question_number}
        </span>
        <p className="text-xs font-medium text-foreground leading-relaxed">{question.question_text}</p>
      </div>
      {renderInput()}
      {showResults && (
        <div className="mt-2.5 flex items-start gap-2">
          {isCorrect ? (
            <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
          )}
          <div className="text-[10px]">
            {!isCorrect && <p className="text-rose-600 dark:text-rose-400 font-semibold">To'g'ri javob: {question.correct_answer}</p>}
            {question.explanation && <p className="text-muted-foreground mt-0.5">{question.explanation}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

// Listening
function ListeningSection({
  sections, answers, setAnswer, showResults,
}: {
  sections: any[];
  answers: Record<string, string>;
  setAnswer: (id: string, val: string) => void;
  showResults: boolean;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);
  const section = sections[activeIdx];

  if (!section) return <div className="text-center text-sm text-muted-foreground py-12">Listening kontenti yo'q</div>;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex gap-1.5 mb-3 overflow-x-auto">
        {sections.map((_: any, i: number) => (
          <PassagePill key={i} active={activeIdx === i} label={`Section ${i + 1}`} onClick={() => { setActiveIdx(i); setShowTranscript(false); }} />
        ))}
      </div>

      <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 mb-4 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-border/60 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{section.title}</span>
          <button
            onClick={() => setShowTranscript(!showTranscript)}
            className="text-[10px] font-medium flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
          >
            {showTranscript ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            Transkript
          </button>
        </div>
        <div className="p-4">
          <p className="text-xs text-muted-foreground mb-3 italic">{section.context_description}</p>
          {section.audio_url ? (
            <audio controls className="w-full mb-3">
              <source src={section.audio_url} />
            </audio>
          ) : (
            <div className={cn("rounded-xl p-3 mb-3 ring-1 ring-inset", ROSE.bg, ROSE.ring)}>
              <p className={cn("text-xs flex items-center gap-1.5", ROSE.accent)}>
                <Headphones className="h-3.5 w-3.5" />
                Audio: Transkriptni o'qib, savollarga javob bering
              </p>
            </div>
          )}
          {showTranscript && (
            <div className="border-t border-border/60 pt-3 max-h-[300px] overflow-y-auto">
              <RenderMarkdown text={section.transcript} className="text-xs text-foreground/80 leading-relaxed" />
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2">
        {(() => {
          const questions = section.questions || [];
          const groups: { instruction: string | null; items: any[] }[] = [];
          let lastInstruction: string | null = "__INIT__";
          questions.forEach((q: any) => {
            const gi = q.group_instruction || null;
            if (gi !== lastInstruction) {
              groups.push({ instruction: gi, items: [q] });
              lastInstruction = gi;
            } else {
              groups[groups.length - 1].items.push(q);
            }
          });
          return groups.map((group, gi) => (
            <div key={gi} className="space-y-1.5">
              {group.instruction && (
                <div className={cn("rounded-2xl p-3 ring-1 ring-inset", ROSE.bg, ROSE.ring)}>
                  <p className={cn("text-[11px] font-semibold leading-relaxed whitespace-pre-wrap", ROSE.accent)}>
                    {group.instruction}
                  </p>
                </div>
              )}
              {group.items.map((q: any) => (
                <QuestionCard
                  key={q.id}
                  question={{ ...q, group_instruction: null }}
                  answer={answers[q.id] || ""}
                  setAnswer={(val) => setAnswer(q.id, val)}
                  showResults={showResults}
                />
              ))}
            </div>
          ));
        })()}
      </div>
    </div>
  );
}

// Writing
function WritingSection({
  tasks, answers, setAnswer, showResults,
}: {
  tasks: any[];
  answers: Record<string, string>;
  setAnswer: (id: string, val: string) => void;
  showResults: boolean;
}) {
  const [activeTask, setActiveTask] = useState(0);
  const [showSample, setShowSample] = useState(false);
  const task = tasks[activeTask];

  if (!task) return <div className="text-center text-sm text-muted-foreground py-12">Writing kontenti yo'q</div>;

  const text = answers[task.id] || "";
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const wordOk = wordCount >= task.word_limit;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex gap-1.5 mb-3 overflow-x-auto">
        {tasks.map((_: any, i: number) => (
          <PassagePill key={i} active={activeTask === i} label={`Task ${i + 1}`} onClick={() => { setActiveTask(i); setShowSample(false); }} />
        ))}
      </div>

      <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 mb-4 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-border/60 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Writing Task {task.task_number} — {task.task_type}
          </span>
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
            <span>{task.time_limit_minutes} daq</span>
            <span>{task.word_limit}+ so'z</span>
          </div>
        </div>
        <div className="p-4">
          <RenderMarkdown text={task.prompt} className="text-sm text-foreground leading-relaxed" />
          {task.image_description && (
            <div className="mt-3 p-3 rounded-xl bg-foreground/5">
              <p className="text-xs text-muted-foreground italic">{task.image_description}</p>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-border/60 flex items-center justify-between">
          <span className="text-xs font-semibold">Javobingiz</span>
          <span className={cn("text-[10px] font-semibold", wordOk ? "text-emerald-500" : "text-rose-500")}>
            {wordCount}/{task.word_limit}+ so'z
          </span>
        </div>
        <textarea
          value={text}
          onChange={(e) => setAnswer(task.id, e.target.value)}
          disabled={showResults}
          placeholder="Javobingizni yozing..."
          className="w-full min-h-[300px] p-4 text-sm bg-transparent resize-none focus:outline-none leading-relaxed"
        />
      </div>

      {(showResults || showSample) && task.sample_answer && (
        <div className="mt-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/30 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-emerald-500/20">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Namuna javob (Band {task.sample_band_score})
            </span>
          </div>
          <RenderMarkdown text={task.sample_answer} className="p-4 text-sm text-foreground/80 leading-relaxed" />
        </div>
      )}

      {!showResults && !showSample && task.sample_answer && (
        <button
          onClick={() => setShowSample(true)}
          className="mt-3 text-xs text-rose-500 hover:underline font-medium"
        >
          Namuna javobni ko'rish
        </button>
      )}
    </div>
  );
}

// Speaking
function SpeakingSection({ parts }: { parts: any[] }) {
  const [activePart, setActivePart] = useState(0);
  const part = parts[activePart];

  if (!part) return <div className="text-center text-sm text-muted-foreground py-12">Speaking kontenti yo'q</div>;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex gap-1.5 mb-3 overflow-x-auto">
        {parts.map((_: any, i: number) => (
          <PassagePill key={i} active={activePart === i} label={`Part ${i + 1}`} onClick={() => setActivePart(i)} />
        ))}
      </div>

      <div className="rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-border/60">
          <h3 className="text-base font-semibold tracking-tight">
            Part {part.part_number}: {part.topic}
          </h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {part.time_limit_minutes} daqiqa
            {part.preparation_time_seconds && ` · ${part.preparation_time_seconds}s tayyorgarlik`}
          </p>
        </div>

        <div className="p-4">
          {part.cue_card && (
            <div className="mb-4 p-4 rounded-2xl bg-amber-500/10 ring-1 ring-inset ring-amber-500/20">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-2">Cue Card</p>
              <RenderMarkdown text={part.cue_card} className="text-sm" />
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Savollar</h4>
            {(part.questions as string[])?.map((q: string, i: number) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-foreground/5">
                <span className={cn("text-[11px] font-bold rounded-full w-5 h-5 flex items-center justify-center shrink-0 ring-1 ring-inset", ROSE.bg, ROSE.ring, ROSE.accent)}>
                  {i + 1}
                </span>
                <p className="text-sm text-foreground leading-relaxed">{q}</p>
              </div>
            ))}
          </div>

          {part.follow_up_questions && (part.follow_up_questions as string[]).length > 0 && (
            <div className="mt-4 space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Qo'shimcha savollar</h4>
              {(part.follow_up_questions as string[]).map((q: string, i: number) => (
                <div key={i} className="p-3 rounded-xl bg-foreground/5">
                  <p className="text-sm text-foreground/80">• {q}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
