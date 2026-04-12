import { useState, useEffect, useCallback } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useIELTSTestDetail, useSaveTestAttempt } from "@/hooks/useIELTSTests";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

import React from "react";
import { ArrowLeft, BookOpen, CaretLeft, CaretRight, Check, Clock, Eye, EyeSlash, Headphones, Layout, Microphone, PaperPlaneRight, PenNib, WarningCircle } from "@phosphor-icons/react";

/** Render basic markdown: **bold**, *italic*, and preserve line breaks */
function RenderMarkdown({ text, className }: { text: string; className?: string }) {
  if (!text) return null;
  
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  const elements = parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });

  return <div className={cn("whitespace-pre-wrap", className)}>{elements}</div>;
}

type Section = "reading" | "writing" | "listening" | "speaking";

const sectionTabs: { key: Section; label: string; icon: React.ElementType }[] = [
  { key: "reading", label: "Reading", icon: BookOpen },
  { key: "listening", label: "Listening", icon: Headphones },
  { key: "writing", label: "Writing", icon: PenNib },
  { key: "speaking", label: "Speaking", icon: Microphone },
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

  // Timer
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
      // Calculate reading score
      let readingCorrect = 0;
      let readingTotal = 0;
      data.reading?.forEach((p: any) => {
        p.questions?.forEach((q: any) => {
          readingTotal++;
          if (answers[q.id]?.toLowerCase().trim() === q.correct_answer?.toLowerCase().trim()) {
            readingCorrect++;
          }
        });
      });

      // Calculate listening score
      let listeningCorrect = 0;
      let listeningTotal = 0;
      data.listening?.forEach((s: any) => {
        s.questions?.forEach((q: any) => {
          listeningTotal++;
          if (answers[q.id]?.toLowerCase().trim() === q.correct_answer?.toLowerCase().trim()) {
            listeningCorrect++;
          }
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
          <Skeleton className="h-12 w-64 mb-6 rounded-none" />
          <Skeleton className="h-[600px] rounded-none" />
        </div>
      </Layout>
    );
  }

  if (!data?.test) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12 text-center">
          <WarningCircle className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <h2 className="text-xl font-black uppercase mb-2">Test topilmadi</h2>
          <Link to="/prepare/ielts" className="text-primary underline text-sm">
            Ortga qaytish
          </Link>
        </div>
      </Layout>
    );
  }

  // Determine which sections have content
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
        <div className="sticky top-0 z-30 bg-foreground text-background border-b-2 border-foreground">
          <div className="container mx-auto px-4 py-2 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/prepare/ielts" className="hover:opacity-70 transition-opacity">
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <span className="text-sm font-black uppercase tracking-wide">
                {data.test.title}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 text-xs font-mono">
                <Clock className="w-3.5 h-3.5" />
                {formatTime(timer)}
              </div>
              {!showResults && (
                <Button
                  size="sm"
                  onClick={handleSubmit}
                  className="rounded-none text-xs font-bold uppercase h-7 bg-background text-foreground hover:bg-background/80"
                >
                  <PaperPlaneRight className="w-3 h-3 mr-1" /> Topshirish
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Section tabs */}
        <div className="border-b border-border bg-secondary/30">
          <div className="container mx-auto px-4 flex gap-0 overflow-x-auto">
            {availableSections.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveSection(tab.key)}
                  className={cn(
                    "px-4 py-3 text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 border-b-2 -mb-px transition-colors whitespace-nowrap",
                    activeSection === tab.key
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 py-6">
          {activeSection === "reading" && (
            <ReadingSection
              passages={data.reading || []}
              answers={answers}
              setAnswer={setAnswer}
              showResults={showResults}
            />
          )}
          {activeSection === "listening" && (
            <ListeningSection
              sections={data.listening || []}
              answers={answers}
              setAnswer={setAnswer}
              showResults={showResults}
            />
          )}
          {activeSection === "writing" && (
            <WritingSection
              tasks={data.writing || []}
              answers={answers}
              setAnswer={setAnswer}
              showResults={showResults}
            />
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

// Reading Section Component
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

  if (!passage) return <div className="text-center text-muted-foreground">Reading kontenti yo'q</div>;

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Passage tabs */}
      <div className="flex lg:hidden gap-2 mb-2">
        {passages.map((p: any, i: number) => (
          <button
            key={p.id}
            onClick={() => setActivePassage(i)}
            className={cn(
              "flex-1 py-2 text-xs font-bold uppercase border-2 transition-colors",
              activePassage === i
                ? "border-foreground bg-foreground text-background"
                : "border-foreground/20 hover:border-foreground/50"
            )}
          >
            Passage {i + 1}
          </button>
        ))}
      </div>

      {/* Left: Passage text */}
      <div className="lg:w-1/2 border-2 border-foreground/10 overflow-hidden">
        <div className="bg-foreground text-background px-4 py-2 flex items-center justify-between">
          <span className="text-xs font-black uppercase">Reading Passage {activePassage + 1}</span>
          <span className="text-[10px] opacity-70">{passage.word_count} words</span>
        </div>
        <div className="hidden lg:flex gap-1 p-2 border-b border-foreground/10">
          {passages.map((_: any, i: number) => (
            <button
              key={i}
              onClick={() => setActivePassage(i)}
              className={cn(
                "px-3 py-1 text-[10px] font-bold uppercase border transition-colors",
                activePassage === i
                  ? "border-foreground bg-foreground text-background"
                  : "border-foreground/20 hover:border-foreground/50"
              )}
            >
              P{i + 1}
            </button>
          ))}
        </div>
        <div className="p-4 sm:p-6 overflow-y-auto max-h-[600px]">
          <h3 className="text-base font-black mb-4">{passage.title}</h3>
          <RenderMarkdown text={passage.passage_text} className="text-sm leading-relaxed text-foreground/90" />
        </div>
      </div>

      {/* Right: Questions */}
      <div className="lg:w-1/2 overflow-y-auto max-h-[700px]">
        <div className="space-y-1">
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
              <div key={gi}>
                {group.instruction && (
                  <div className="bg-foreground/5 border-2 border-foreground/10 p-3 mb-1">
                    <p className="text-[11px] text-foreground/80 font-bold uppercase leading-relaxed whitespace-pre-wrap">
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

// Question Card Component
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
      // Parse heading options from group_instruction (e.g. "i. Some heading\nii. Another heading")
      const headingOptions: { value: string; text: string }[] = [];
      if (question.group_instruction) {
        const lines = question.group_instruction.split("\n");
        for (const line of lines) {
          const match = line.trim().match(/^([ivxlcdm]+)\.\s+(.+)$/i);
          if (match) {
            headingOptions.push({ value: match[1].toLowerCase(), text: `${match[1].toLowerCase()}. ${match[2]}` });
          }
        }
      }
      if (headingOptions.length > 0) {
        return (
          <select
            value={answer}
            onChange={(e) => !showResults && setAnswer(e.target.value)}
            disabled={showResults}
            className={cn(
              "w-full px-3 py-2 text-sm border-2 bg-transparent focus:outline-none transition-colors appearance-none cursor-pointer",
              showResults
                ? isCorrect
                  ? "border-green-500 bg-green-500/5"
                  : "border-red-500 bg-red-500/5"
                : "border-foreground/20 focus:border-foreground"
            )}
          >
            <option value="">— Heading tanlang —</option>
            {headingOptions.map((h) => (
              <option key={h.value} value={h.value}>{h.text}</option>
            ))}
          </select>
        );
      }
    }

    if (qType === "true_false_not_given" || qType === "yes_no_not_given") {
      const options = qType === "true_false_not_given"
        ? ["True", "False", "Not Given"]
        : ["Yes", "No", "Not Given"];
      return (
        <div className="flex gap-2 flex-wrap">
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => !showResults && setAnswer(opt)}
              disabled={showResults}
              className={cn(
                "px-3 py-1.5 text-xs font-bold border-2 transition-colors",
                answer === opt
                  ? showResults
                    ? isCorrect ? "border-green-500 bg-green-500/10 text-green-700" : "border-red-500 bg-red-500/10 text-red-700"
                    : "border-foreground bg-foreground text-background"
                  : "border-foreground/20 hover:border-foreground/50",
                showResults && opt === question.correct_answer && "border-green-500 bg-green-500/10"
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
        <div className="space-y-2">
          {(question.options as any[]).map((opt: any) => (
            <button
              key={opt.label}
              onClick={() => !showResults && setAnswer(opt.label)}
              disabled={showResults}
              className={cn(
                "w-full text-left px-3 py-2 text-xs border-2 flex items-start gap-2 transition-colors",
                answer === opt.label
                  ? showResults
                    ? isCorrect ? "border-green-500 bg-green-500/10" : "border-red-500 bg-red-500/10"
                    : "border-foreground bg-secondary"
                  : "border-foreground/10 hover:border-foreground/30",
                showResults && opt.label === question.correct_answer && "border-green-500 bg-green-500/10"
              )}
            >
              <span className="font-black shrink-0">{opt.label}.</span>
              <span>{opt.text}</span>
            </button>
          ))}
        </div>
      );
    }

    // Default: text input for completion/short answer
    return (
      <input
        type="text"
        value={answer}
        onChange={(e) => !showResults && setAnswer(e.target.value)}
        disabled={showResults}
        placeholder="Javobingizni yozing..."
        className={cn(
          "w-full px-3 py-2 text-sm border-2 bg-transparent focus:outline-none transition-colors",
          showResults
            ? isCorrect
              ? "border-green-500 bg-green-500/5"
              : "border-red-500 bg-red-500/5"
            : "border-foreground/20 focus:border-foreground"
        )}
      />
    );
  };

  return (
    <div className="border-2 border-foreground/10 p-3">
      {question.group_instruction && (
        <p className="text-[10px] text-muted-foreground font-bold uppercase mb-2 italic">
          {question.group_instruction}
        </p>
      )}
      <div className="flex items-start gap-2 mb-2">
        <span className="text-xs font-black bg-foreground text-background w-6 h-6 flex items-center justify-center shrink-0">
          {question.question_number}
        </span>
        <p className="text-xs font-medium text-foreground">{question.question_text}</p>
      </div>
      {renderInput()}
      {showResults && (
        <div className="mt-2 flex items-start gap-2">
          {isCorrect ? (
            <Check className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
          ) : (
            <WarningCircle className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
          )}
          <div className="text-[10px]">
            {!isCorrect && (
              <p className="text-red-600 font-bold">To'g'ri javob: {question.correct_answer}</p>
            )}
            {question.explanation && (
              <p className="text-muted-foreground mt-0.5">{question.explanation}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Listening Section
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

  if (!section) return <div className="text-center text-muted-foreground">Listening kontenti yo'q</div>;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Section tabs */}
      <div className="flex gap-2 mb-4">
        {sections.map((_: any, i: number) => (
          <button
            key={i}
            onClick={() => { setActiveIdx(i); setShowTranscript(false); }}
            className={cn(
              "px-4 py-2 text-xs font-bold uppercase border-2 transition-colors",
              activeIdx === i
                ? "border-foreground bg-foreground text-background"
                : "border-foreground/20 hover:border-foreground/50"
            )}
          >
            Section {i + 1}
          </button>
        ))}
      </div>

      <div className="border-2 border-foreground/10 mb-4">
        <div className="bg-foreground text-background px-4 py-2 flex items-center justify-between">
          <span className="text-xs font-black uppercase">{section.title}</span>
          <button
            onClick={() => setShowTranscript(!showTranscript)}
            className="text-[10px] flex items-center gap-1 opacity-70 hover:opacity-100"
          >
            {showTranscript ? <EyeSlash className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            Transkript
          </button>
        </div>
        <div className="p-4">
          <p className="text-xs text-muted-foreground mb-3 italic">{section.context_description}</p>
          {section.audio_url && (
            <audio controls className="w-full mb-3">
              <source src={section.audio_url} />
            </audio>
          )}
          {!section.audio_url && (
            <div className="bg-secondary/50 p-3 rounded mb-3">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Headphones className="w-3.5 h-3.5" />
                Audio: Transkriptni o'qib, savollarga javob bering
              </p>
            </div>
          )}
          {showTranscript && (
            <div className="border-t border-foreground/10 pt-3 max-h-[300px] overflow-y-auto">
              <RenderMarkdown text={section.transcript} className="text-xs text-foreground/80 leading-relaxed" />
            </div>
          )}
        </div>
      </div>

      <div className="space-y-1">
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
            <div key={gi}>
              {group.instruction && (
                <div className="bg-foreground/5 border-2 border-foreground/10 p-3 mb-1">
                  <p className="text-[11px] text-foreground/80 font-bold uppercase leading-relaxed whitespace-pre-wrap">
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

// Writing Section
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

  if (!task) return <div className="text-center text-muted-foreground">Writing kontenti yo'q</div>;

  const text = answers[task.id] || "";
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex gap-2 mb-4">
        {tasks.map((_: any, i: number) => (
          <button
            key={i}
            onClick={() => { setActiveTask(i); setShowSample(false); }}
            className={cn(
              "px-4 py-2 text-xs font-bold uppercase border-2 transition-colors",
              activeTask === i
                ? "border-foreground bg-foreground text-background"
                : "border-foreground/20 hover:border-foreground/50"
            )}
          >
            Task {i + 1}
          </button>
        ))}
      </div>

      <div className="border-2 border-foreground/10 mb-4">
        <div className="bg-foreground text-background px-4 py-2 flex items-center justify-between">
          <span className="text-xs font-black uppercase">
            Writing Task {task.task_number} — {task.task_type}
          </span>
          <div className="flex items-center gap-3 text-[10px] opacity-70">
            <span>{task.time_limit_minutes} daqiqa</span>
            <span>{task.word_limit}+ so'z</span>
          </div>
        </div>
        <div className="p-4">
          <RenderMarkdown text={task.prompt} className="text-sm text-foreground leading-relaxed" />
          {task.image_description && (
            <div className="mt-3 p-3 bg-secondary/50 border border-foreground/10">
              <p className="text-xs text-muted-foreground italic">{task.image_description}</p>
            </div>
          )}
        </div>
      </div>

      <div className="border-2 border-foreground/10">
        <div className="px-4 py-2 border-b border-foreground/10 flex items-center justify-between bg-secondary/30">
          <span className="text-xs font-bold">Javobingiz</span>
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
            <span className={cn(wordCount < task.word_limit ? "text-red-500" : "text-green-500")}>
              {wordCount}/{task.word_limit}+ so'z
            </span>
          </div>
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
        <div className="mt-4 border-2 border-green-500/30 bg-green-500/5">
          <div className="px-4 py-2 border-b border-green-500/20 flex items-center justify-between">
            <span className="text-xs font-black text-green-700 uppercase">
              Namuna javob (Band {task.sample_band_score})
            </span>
          </div>
          <RenderMarkdown text={task.sample_answer} className="p-4 text-sm text-foreground/80 leading-relaxed" />
        </div>
      )}

      {!showResults && !showSample && task.sample_answer && (
        <button
          onClick={() => setShowSample(true)}
          className="mt-3 text-xs text-primary underline hover:no-underline"
        >
          Namuna javobni ko'rish
        </button>
      )}
    </div>
  );
}

// Speaking Section
function SpeakingSection({ parts }: { parts: any[] }) {
  const [activePart, setActivePart] = useState(0);
  const part = parts[activePart];

  if (!part) return <div className="text-center text-muted-foreground">Speaking kontenti yo'q</div>;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex gap-2 mb-4">
        {parts.map((_: any, i: number) => (
          <button
            key={i}
            onClick={() => setActivePart(i)}
            className={cn(
              "px-4 py-2 text-xs font-bold uppercase border-2 transition-colors",
              activePart === i
                ? "border-foreground bg-foreground text-background"
                : "border-foreground/20 hover:border-foreground/50"
            )}
          >
            Part {i + 1}
          </button>
        ))}
      </div>

      <div className="border-2 border-foreground/10">
        <div className="bg-foreground text-background px-4 py-3">
          <h3 className="text-sm font-black uppercase">
            Part {part.part_number}: {part.topic}
          </h3>
          <p className="text-[10px] opacity-70 mt-1">
            {part.time_limit_minutes} daqiqa
            {part.preparation_time_seconds && ` • ${part.preparation_time_seconds}s tayyorgarlik`}
          </p>
        </div>

        <div className="p-4">
          {part.cue_card && (
            <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-500/10 border-2 border-yellow-500/30">
              <p className="text-xs font-bold uppercase text-yellow-700 dark:text-yellow-500 mb-2">Cue Card</p>
              <RenderMarkdown text={part.cue_card} className="text-sm" />
            </div>
          )}

          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase text-muted-foreground">Savollar</h4>
            {(part.questions as string[])?.map((q: string, i: number) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-secondary/30 border border-foreground/5">
                <span className="text-xs font-black bg-foreground text-background w-5 h-5 flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <p className="text-sm text-foreground">{q}</p>
              </div>
            ))}
          </div>

          {part.follow_up_questions && (part.follow_up_questions as string[]).length > 0 && (
            <div className="mt-4 space-y-3">
              <h4 className="text-xs font-black uppercase text-muted-foreground">Qo'shimcha savollar</h4>
              {(part.follow_up_questions as string[]).map((q: string, i: number) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-secondary/20 border border-foreground/5">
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
