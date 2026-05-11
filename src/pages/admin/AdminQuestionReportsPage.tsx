import { sanitizeSvg, sanitizeHtml } from "@/lib/sanitizeHtml";
import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Check, Trash2, Loader2, Inbox, Flag, X, CheckCircle2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { MathRenderer, MathBlock } from "@/components/learning/MathRenderer";
import { cn } from "@/lib/utils";

interface QuestionSnapshot {
  question_text?: string;
  passage_text?: string;
  options?: string[];
  correct_answer?: number;
  explanation?: string;
  svg_content?: string;
  difficulty?: string;
}

interface ReportRow {
  id: string;
  user_id: string;
  question_id: string;
  source: string;
  exam_type: string;
  domain: string | null;
  skill: string | null;
  reason: string | null;
  status: string;
  admin_notes: string | null;
  question_snapshot: QuestionSnapshot;
  screenshot_path: string | null;
  rendered_html: string | null;
  created_at: string;
}

type FilterMode = "open" | "resolved" | "dismissed" | "all";

const STATUS_STYLES: Record<string, string> = {
  open: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
  resolved: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  dismissed: "bg-muted text-muted-foreground border-border",
};

export default function AdminQuestionReportsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterMode>("open");
  const [busy, setBusy] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("question_reports")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) {
      toast.error(error.message);
    } else {
      setItems((data as unknown as ReportRow[]) ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = items.filter((r) => (filter === "all" ? true : r.status === filter));

  const counts = {
    open: items.filter((r) => r.status === "open").length,
    resolved: items.filter((r) => r.status === "resolved").length,
    dismissed: items.filter((r) => r.status === "dismissed").length,
    all: items.length,
  };

  const updateStatus = async (id: string, status: "resolved" | "dismissed" | "open") => {
    setBusy(id);
    const { error } = await supabase
      .from("question_reports")
      .update({
        status,
        admin_notes: notesDraft[id] ?? null,
        resolved_by: status === "open" ? null : user?.id,
        resolved_at: status === "open" ? null : new Date().toISOString(),
      })
      .eq("id", id);
    setBusy(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Yangilandi");
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Hisobotni o'chirib tashlash?")) return;
    setBusy(id);
    const { error } = await supabase.from("question_reports").delete().eq("id", id);
    setBusy(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    setItems((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <AdminLayout title="Test hisobotlari (Question Reports)">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {(["open", "resolved", "dismissed", "all"] as FilterMode[]).map((f) => (
            <Button
              key={f}
              variant={filter === f ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(f)}
              className="rounded-full capitalize"
            >
              {f === "open" ? "Ochiq" : f === "resolved" ? "Hal qilingan" : f === "dismissed" ? "Rad etilgan" : "Hammasi"}
              <Badge variant="secondary" className="ml-2">
                {counts[f]}
              </Badge>
            </Button>
          ))}
          <Button variant="ghost" size="sm" onClick={load} className="ml-auto">
            Yangilash
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <Inbox className="h-10 w-10 mx-auto mb-3 opacity-50" />
            <p>Hisobotlar yo'q</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((r) => {
              const snap = r.question_snapshot || {};
              const correctIdx = snap.correct_answer ?? -1;
              return (
                <Card key={r.id} className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Flag className="h-4 w-4 text-rose-500" />
                    <Badge variant="outline" className={cn("border", STATUS_STYLES[r.status])}>
                      {r.status}
                    </Badge>
                    <Badge variant="secondary" className="uppercase text-[10px]">
                      {r.exam_type}
                    </Badge>
                    {r.domain && <Badge variant="outline">{r.domain}</Badge>}
                    {snap.difficulty && <Badge variant="outline">{snap.difficulty}</Badge>}
                    <span className="text-xs text-muted-foreground ml-auto">
                      {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}
                    </span>
                  </div>

                  <div className="text-xs text-muted-foreground font-mono break-all">
                    Question ID: {r.question_id} · Source: {r.source}
                  </div>

                  {r.reason && (
                    <div className="rounded-lg bg-rose-500/5 border border-rose-500/20 p-3 text-sm whitespace-pre-wrap">
                      <p className="text-[10px] uppercase font-semibold text-rose-500 mb-1">Foydalanuvchi izohi</p>
                      {r.reason}
                    </div>
                  )}

                  {r.screenshot_path && <ReportScreenshot path={r.screenshot_path} />}

                  {r.rendered_html && (
                    <details className="rounded-xl border border-border bg-muted/30 p-3 text-xs">
                      <summary className="cursor-pointer font-semibold text-muted-foreground uppercase tracking-wider text-[10px]">
                        Render holati (HTML)
                      </summary>
                      <div
                        className="mt-3 p-3 bg-background rounded-lg overflow-auto max-h-[500px]"
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(r.rendered_html) }}
                      />
                    </details>
                  )}

                  {/* Question rendering — exactly what the user saw */}
                  <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
                    <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">
                      Savol ko'rinishi
                    </p>
                    {snap.svg_content && (
                      <div
                        className="cb-diagram bg-background rounded-lg p-2 overflow-auto"
                        dangerouslySetInnerHTML={{ __html: sanitizeSvg(snap.svg_content) }}
                      />
                    )}
                    {snap.passage_text && (
                      <div className="text-sm leading-relaxed whitespace-pre-wrap p-3 bg-background rounded-lg">
                        {snap.passage_text}
                      </div>
                    )}
                    {snap.question_text && (
                      <div className="text-sm font-medium">
                        <MathBlock text={snap.question_text} />
                      </div>
                    )}
                    {snap.options && (
                      <div className="space-y-1.5">
                        {snap.options.map((opt, idx) => (
                          <div
                            key={idx}
                            className={cn(
                              "p-2.5 rounded-lg text-sm border flex gap-2",
                              idx === correctIdx
                                ? "border-emerald-500/40 bg-emerald-500/5"
                                : "border-border bg-background"
                            )}
                          >
                            <span className="font-mono text-xs text-muted-foreground">
                              {String.fromCharCode(65 + idx)}.
                            </span>
                            <div className="flex-1">
                              <MathRenderer text={opt} />
                            </div>
                            {idx === correctIdx && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {snap.explanation && (
                      <details className="text-xs text-muted-foreground">
                        <summary className="cursor-pointer font-semibold">Tushuntirish</summary>
                        <div className="mt-2 p-2 bg-background rounded">
                          <MathRenderer text={snap.explanation} />
                        </div>
                      </details>
                    )}
                  </div>

                  <Textarea
                    placeholder="Admin izohi (ixtiyoriy)..."
                    defaultValue={r.admin_notes ?? ""}
                    onChange={(e) => setNotesDraft((p) => ({ ...p, [r.id]: e.target.value }))}
                    rows={2}
                    className="rounded-xl text-sm"
                  />

                  <div className="flex flex-wrap gap-2">
                    {r.status !== "resolved" && (
                      <Button
                        size="sm"
                        onClick={() => updateStatus(r.id, "resolved")}
                        disabled={busy === r.id}
                        className="rounded-full bg-emerald-500 hover:bg-emerald-600 text-white"
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Hal qilindi
                      </Button>
                    )}
                    {r.status !== "dismissed" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateStatus(r.id, "dismissed")}
                        disabled={busy === r.id}
                        className="rounded-full"
                      >
                        <X className="h-4 w-4 mr-1" />
                        Rad etish
                      </Button>
                    )}
                    {r.status !== "open" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => updateStatus(r.id, "open")}
                        disabled={busy === r.id}
                        className="rounded-full"
                      >
                        Qayta ochish
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => remove(r.id)}
                      disabled={busy === r.id}
                      className="rounded-full text-rose-500 hover:text-rose-600 ml-auto"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

function ReportScreenshot({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    supabase.storage
      .from("question-report-shots")
      .createSignedUrl(path, 3600)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setError(error.message);
        else setUrl(data?.signedUrl ?? null);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  return (
    <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2">
      <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">
        Screenshot (foydalanuvchi ko'rgani)
      </p>
      {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
      {error && <p className="text-xs text-rose-500">{error}</p>}
      {url && (
        <>
          <button onClick={() => setOpen(true)} className="block w-full">
            <img
              src={url}
              alt="Question screenshot"
              className="w-full rounded-lg border border-border bg-background hover:opacity-90 transition-opacity cursor-zoom-in"
              loading="lazy"
            />
          </button>
          {open && (
            <div
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-6 cursor-zoom-out"
            >
              <img src={url} alt="Question screenshot full" className="max-w-full max-h-full rounded-lg" />
            </div>
          )}
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-muted-foreground hover:text-foreground underline"
          >
            Yangi oynada ochish
          </a>
        </>
      )}
    </div>
  );
}
