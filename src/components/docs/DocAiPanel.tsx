import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  FileText,
  Lightbulb,
  ListChecks,
  Loader2,
  MessageSquare,
  PencilRuler,
  RotateCcw,
  Sigma,
  Workflow,
  X,
} from "lucide-react";
import { MathBlock } from "@/components/learning/MathRenderer";
import { GraphCard } from "./GraphCard";
import { DiagramCard } from "./DiagramCard";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  useAdhocInsight,
  useDocChat,
  useDocQuiz,
  useDocSummary,
  type Doc,
  type DiagramSpec,
  type GraphSpec,
  type InsightKind,
} from "@/hooks/useDocs";

type Tab = "chat" | "summary" | "quiz";

const TABS: { id: Tab; label: string; icon: typeof MessageSquare }[] = [
  { id: "chat", label: "Suhbat", icon: MessageSquare },
  { id: "summary", label: "Konspekt", icon: FileText },
  { id: "quiz", label: "Test", icon: ListChecks },
];

const SNIPPET_ACTIONS: { kind: InsightKind; label: string; icon: typeof Lightbulb }[] = [
  { kind: "explain", label: "Tushuntir", icon: Lightbulb },
  { kind: "example", label: "Misol", icon: PencilRuler },
  { kind: "graph", label: "Grafik", icon: Sigma },
  { kind: "diagram", label: "Sxema", icon: Workflow },
];

interface Props {
  doc: Doc;
  snippet: string | null;
  onClearSnippet: () => void;
  className?: string;
}

export function DocAiPanel({ doc, snippet, onClearSnippet, className }: Props) {
  const [tab, setTab] = useState<Tab>("chat");
  const [input, setInput] = useState("");
  const [visual, setVisual] = useState<{
    label: string;
    content: string | null;
    graph: (GraphSpec & DiagramSpec) | null;
    kind: InsightKind;
  } | null>(null);

  const chat = useDocChat(doc.id);
  const summary = useDocSummary(doc.id);
  const quiz = useDocQuiz(doc.id);
  const adhoc = useAdhocInsight();
  const scrollRef = useRef<HTMLDivElement>(null);

  const messages = chat.messages.data ?? [];

  useEffect(() => {
    if (tab === "chat") scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, tab, chat.send.isPending, visual]);

  useEffect(() => {
    if (snippet) setTab("chat");
  }, [snippet]);

  const send = () => {
    const question = input.trim();
    if (!question || chat.send.isPending) return;
    setInput("");
    chat.send.mutate(
      { question, snippet },
      {
        onSuccess: () => onClearSnippet(),
        onError: (e) =>
          toast({
            title: "Javob olinmadi",
            description: e instanceof Error ? e.message : undefined,
            variant: "destructive",
          }),
      },
    );
  };

  const runSnippetAction = (kind: InsightKind, label: string) => {
    if (!snippet || adhoc.isPending) return;
    setVisual(null);
    adhoc.mutate(
      { kind, text: snippet },
      {
        onSuccess: (res) => setVisual({ label, content: res.content, graph: res.graph, kind }),
        onError: () => toast({ title: "Javob olinmadi", variant: "destructive" }),
      },
    );
  };

  return (
    <div className={cn("flex h-full flex-col bg-card", className)}>
      {/* tabs */}
      <div className="flex items-center gap-1 border-b border-border px-3 py-2.5">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-150",
              tab === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4">
        {tab === "chat" && (
          <div className="space-y-4">
            {messages.length === 0 && !chat.send.isPending && !visual && (
              <div className="pt-6 text-center">
                <p className="text-[14px] font-medium tracking-[-0.01em]">Hujjat bo'yicha so'rang</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                  Matndan biror joyni belgilang yoki savolingizni yozing.
                </p>
              </div>
            )}

            {messages.map((m) => (
              <div key={m.id} className={cn(m.role === "user" && "flex justify-end")}>
                {m.role === "user" ? (
                  <div className="max-w-[85%] rounded-2xl bg-primary px-3.5 py-2 text-[14px] leading-[1.6] text-primary-foreground">
                    {m.snippet && (
                      <p className="mb-1.5 border-l-2 border-primary-foreground/40 pl-2 text-[12px] opacity-80">
                        “{m.snippet.slice(0, 140)}”
                      </p>
                    )}
                    {m.content}
                  </div>
                ) : (
                  <MathBlock text={m.content} className="text-[14.5px] leading-[1.75]" />
                )}
              </div>
            ))}

            {visual && (
              <div className="space-y-2 rounded-2xl border border-border p-3">
                <p className="text-[11.5px] uppercase tracking-wide text-muted-foreground">{visual.label}</p>
                {visual.graph && visual.kind === "diagram" ? (
                  <DiagramCard spec={visual.graph} />
                ) : visual.graph ? (
                  <GraphCard spec={visual.graph} />
                ) : (
                  <MathBlock text={visual.content ?? ""} className="text-[14.5px] leading-[1.75]" />
                )}
              </div>
            )}

            {(chat.send.isPending || adhoc.isPending) && (
              <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                O'ylanmoqda...
              </div>
            )}
          </div>
        )}

        {tab === "summary" && (
          <div className="space-y-3">
            {doc.summary ? (
              <>
                <MathBlock text={doc.summary} className="text-[14.5px] leading-[1.8]" />
                <button
                  onClick={() => summary.mutate()}
                  disabled={summary.isPending}
                  className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Qayta tuzish
                </button>
              </>
            ) : (
              <div className="pt-6 text-center">
                <p className="text-[14px] font-medium tracking-[-0.01em]">Konspekt</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                  Butun hujjatning asosiy nuqtalari bir sahifada.
                </p>
                <Button
                  onClick={() =>
                    summary.mutate(undefined, {
                      onError: (e) =>
                        toast({
                          title: "Tuzib bo'lmadi",
                          description: e instanceof Error ? e.message : undefined,
                          variant: "destructive",
                        }),
                    })
                  }
                  disabled={summary.isPending}
                  className="mt-4 h-10 rounded-full px-5 text-[13.5px]"
                >
                  {summary.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Konspekt tuzish
                </Button>
              </div>
            )}
          </div>
        )}

        {tab === "quiz" && (
          <QuizTab
            doc={doc}
            pending={quiz.isPending}
            onGenerate={() =>
              quiz.mutate(undefined, {
                onError: (e) =>
                  toast({
                    title: "Test tuzilmadi",
                    description: e instanceof Error ? e.message : undefined,
                    variant: "destructive",
                  }),
              })
            }
          />
        )}
      </div>

      {tab === "chat" && (
        <div className="border-t border-border p-3">
          {snippet && (
            <div className="mb-2.5 space-y-2">
              <div className="flex items-start gap-2 rounded-xl bg-secondary px-3 py-2">
                <p className="line-clamp-2 flex-1 text-[12.5px] leading-relaxed text-muted-foreground">“{snippet}”</p>
                <button onClick={onClearSnippet} className="text-muted-foreground hover:text-foreground" aria-label="Bekor qilish">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SNIPPET_ACTIONS.map(({ kind, label, icon: Icon }) => (
                  <button
                    key={kind}
                    onClick={() => runSnippetAction(kind, label)}
                    disabled={adhoc.isPending}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:border-primary hover:text-foreground disabled:opacity-50"
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-end gap-2 rounded-2xl border border-border p-1.5 focus-within:border-primary transition-colors">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              placeholder="Savolingizni yozing..."
              className="max-h-32 flex-1 resize-none bg-transparent px-2.5 py-2 text-[14px] outline-none placeholder:text-muted-foreground"
            />
            <button
              onClick={send}
              disabled={!input.trim() || chat.send.isPending}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-40"
              aria-label="Yuborish"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function QuizTab({ doc, pending, onGenerate }: { doc: Doc; pending: boolean; onGenerate: () => void }) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const questions = doc.quiz?.questions ?? [];

  if (!questions.length) {
    return (
      <div className="pt-6 text-center">
        <p className="text-[14px] font-medium tracking-[-0.01em]">O'zingizni sinab ko'ring</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
          Hujjat bo'yicha 5 ta savol — tushunganingizni tekshiring.
        </p>
        <Button onClick={onGenerate} disabled={pending} className="mt-4 h-10 rounded-full px-5 text-[13.5px]">
          {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Test tuzish
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {questions.map((q, i) => {
        const picked = answers[i];
        return (
          <div key={i} className="space-y-2">
            <p className="text-[14px] font-medium leading-[1.6]">
              {i + 1}. {q.q}
            </p>
            <div className="space-y-1.5">
              {q.options.map((opt, oi) => {
                const isPicked = picked === oi;
                const isCorrect = oi === q.answer;
                const answered = picked !== undefined;
                return (
                  <button
                    key={oi}
                    onClick={() => picked === undefined && setAnswers((a) => ({ ...a, [i]: oi }))}
                    className={cn(
                      "w-full rounded-xl border px-3 py-2 text-left text-[13.5px] leading-[1.5] transition-colors",
                      !answered && "border-border hover:border-primary",
                      answered && isCorrect && "border-primary bg-primary/[0.07] text-foreground",
                      answered && isPicked && !isCorrect && "border-destructive/60 bg-destructive/[0.06]",
                      answered && !isPicked && !isCorrect && "border-border text-muted-foreground",
                    )}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {picked !== undefined && q.why && (
              <p className="text-[12.5px] leading-relaxed text-muted-foreground">{q.why}</p>
            )}
          </div>
        );
      })}

      <button
        onClick={() => {
          setAnswers({});
          onGenerate();
        }}
        disabled={pending}
        className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground hover:text-foreground"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Yangi test
      </button>
    </div>
  );
}
