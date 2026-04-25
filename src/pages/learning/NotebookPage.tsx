import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import {
  useNotebooks,
  useNotebook,
  useCreateNotebook,
  useUpdateNotebook,
  useDeleteNotebook,
} from "@/hooks/useNotebooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Trash2,
  Save,
  Loader2,
  Sparkles,
  PenTool,
  ArrowLeft,
  X,
  FileText,
  Search,
  CheckCircle2,
  Type,
  Hash,
  Clock,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { format, formatDistanceToNow } from "date-fns";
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

const stripHtml = (s: string) =>
  s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

const countWords = (s: string) => {
  const t = stripHtml(s);
  if (!t) return 0;
  return t.split(/\s+/).filter((w) => w.length > 0).length;
};

export default function NotebookPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: notebooks, isLoading: loadingList } = useNotebooks();
  const { data: currentNotebook } = useNotebook(id || "");
  const { mutate: createNotebook, isPending: creating } = useCreateNotebook();
  const { mutate: updateNotebook, isPending: updating } = useUpdateNotebook();
  const { mutate: deleteNotebook } = useDeleteNotebook();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [hasChanges, setHasChanges] = useState(false);
  const [search, setSearch] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // AI Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisText, setAnalysisText] = useState("");
  const [showAnalysis, setShowAnalysis] = useState(false);
  const analysisRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentNotebook) {
      setTitle(currentNotebook.title);
      setContent(currentNotebook.content || "");
      setHasChanges(false);
    }
  }, [currentNotebook]);

  const wordCount = useMemo(() => countWords(content), [content]);
  const charCount = useMemo(() => stripHtml(content).length, [content]);
  const readMinutes = Math.max(1, Math.ceil(wordCount / 200));
  const canAnalyze = wordCount >= 100 && !isAnalyzing;

  const handleCreate = () => {
    createNotebook(
      { title: "Yangi insho", folder: "Insholar" },
      {
        onSuccess: (notebook) => {
          navigate(`/learning/notebook/${notebook.id}`);
          toast.success("Insho yaratildi");
        },
      }
    );
  };

  const handleSave = () => {
    if (!id) return;
    updateNotebook(
      { id, title, content },
      {
        onSuccess: () => {
          setHasChanges(false);
          toast.success("Saqlandi");
        },
      }
    );
  };

  const confirmDelete = () => {
    if (!deleteId) return;
    const target = deleteId;
    deleteNotebook(target, {
      onSuccess: () => {
        if (target === id) navigate("/learning/notebook");
        toast.success("Insho o'chirildi");
      },
    });
    setDeleteId(null);
  };

  const handleAnalyseEssay = useCallback(async () => {
    if (wordCount < 100) {
      toast.error("Avval inshongizni yozing (kamida 100 so'z)");
      return;
    }

    const plainText = stripHtml(content);
    setIsAnalyzing(true);
    setAnalysisText("");
    setShowAnalysis(true);

    try {
      const {
        data: { session },
      } = await (await import("@/integrations/supabase/client")).supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error("Tizimga kiring");
        setIsAnalyzing(false);
        setShowAnalysis(false);
        return;
      }

      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/essay-analyze`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ essayText: plainText, essayTitle: title }),
        }
      );

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Unknown error" }));
        toast.error(err.error || "Tahlil xatolik yuz berdi");
        setIsAnalyzing(false);
        setShowAnalysis(false);
        return;
      }

      if (!resp.body) {
        toast.error("Streaming qo'llab-quvvatlanmaydi");
        setIsAnalyzing(false);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;

          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              fullText += delta;
              setAnalysisText(fullText);
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }

      if (buffer.trim()) {
        for (let raw of buffer.split("\n")) {
          if (!raw) continue;
          if (raw.endsWith("\r")) raw = raw.slice(0, -1);
          if (raw.startsWith(":") || raw.trim() === "") continue;
          if (!raw.startsWith("data: ")) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              fullText += delta;
              setAnalysisText(fullText);
            }
          } catch {
            /* ignore */
          }
        }
      }
    } catch (e) {
      console.error("Essay analysis error:", e);
      toast.error("Tahlil xatolik yuz berdi. Qayta urinib ko'ring.");
      setShowAnalysis(false);
    } finally {
      setIsAnalyzing(false);
      queryClient.invalidateQueries({ queryKey: ["usage"] });
    }
  }, [content, title, queryClient, wordCount]);

  // Auto-scroll analysis panel
  useEffect(() => {
    if (analysisRef.current && isAnalyzing) {
      analysisRef.current.scrollTop = analysisRef.current.scrollHeight;
    }
  }, [analysisText, isAnalyzing]);

  // Filter notebooks
  const filteredNotebooks = useMemo(() => {
    if (!notebooks) return [];
    const q = search.trim().toLowerCase();
    if (!q) return notebooks;
    return notebooks.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        stripHtml(n.content || "").toLowerCase().includes(q)
    );
  }, [notebooks, search]);

  // ── Auth gate ──
  if (!user) {
    return (
      <SidebarLayout>
        <div className="px-6 text-center py-24">
          <div className="relative w-20 h-20 mx-auto mb-6">
            <div className="absolute inset-0 rounded-3xl bg-amber-500/30 blur-2xl opacity-60" />
            <div className="relative w-full h-full rounded-3xl bg-amber-500/10 ring-1 ring-amber-500/20 flex items-center justify-center">
              <PenTool className="h-9 w-9 text-amber-500" strokeWidth={2.2} />
            </div>
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight mb-2">
            Insho yozish uchun tizimga kiring
          </h2>
          <p className="text-muted-foreground mb-6">
            Insholaringizni yozing va AI bilan tahlil qiling
          </p>
          <Link to="/auth">
            <Button className="rounded-full h-11 px-6 bg-foreground text-background hover:bg-foreground/90 font-medium">
              Kirish
            </Button>
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  // ── Essay list view ──
  if (!id) {
    return (
      <SidebarLayout>
        <div className="min-h-[calc(100vh-3.5rem)]">
          {/* Hero */}
          <div className="relative overflow-hidden border-b border-border/60">
            <div className="absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full bg-amber-500/30 blur-3xl opacity-30" />
            <div className="absolute -top-20 right-12 w-[320px] h-[320px] rounded-full bg-pink-500/25 blur-3xl opacity-30" />
            <div className="absolute top-10 left-1/2 w-[280px] h-[280px] rounded-full bg-violet-500/20 blur-3xl opacity-30" />

            <div className="relative max-w-5xl mx-auto px-6 py-10 md:py-14">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="flex flex-col md:flex-row md:items-end md:justify-between gap-6"
              >
                <div className="max-w-xl">
                  <div className="inline-flex items-center gap-2 h-7 px-3 rounded-full bg-card/70 border border-border/60 backdrop-blur-sm text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground mb-4">
                    <PenTool className="h-3.5 w-3.5 text-amber-500" />
                    AI bilan yozish
                  </div>
                  <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-[1.05] mb-3">
                    Insho
                  </h1>
                  <p className="text-base md:text-lg text-muted-foreground leading-relaxed">
                    Insholaringizni yozing va paragraf bo'yicha batafsil AI tahlil oling.
                  </p>
                </div>
                <Button
                  onClick={handleCreate}
                  disabled={creating}
                  className="rounded-full h-11 px-5 bg-foreground text-background hover:bg-foreground/90 font-medium gap-2 self-start md:self-end"
                >
                  {creating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Yangi insho
                </Button>
              </motion.div>
            </div>
          </div>

          {/* List */}
          <div className="max-w-5xl mx-auto px-6 py-8">
            {/* Search */}
            <div className="mb-6">
              <div className="relative max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Insho qidirish…"
                  className="w-full h-11 pl-11 pr-4 rounded-full bg-secondary/60 border border-border/60 text-sm focus:outline-none focus:bg-background focus:border-foreground/30 transition-colors placeholder:text-muted-foreground"
                />
              </div>
            </div>

            {loadingList ? (
              <div className="flex items-center justify-center py-16 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                <span className="text-sm">Yuklanmoqda…</span>
              </div>
            ) : !filteredNotebooks.length ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl border border-border/60 bg-card/60 backdrop-blur-xl text-center py-16 px-6"
              >
                <div className="relative w-16 h-16 mx-auto mb-5">
                  <div className="absolute inset-0 rounded-2xl bg-amber-500/20 blur-xl opacity-50" />
                  <div className="relative w-full h-full rounded-2xl bg-amber-500/10 ring-1 ring-amber-500/20 flex items-center justify-center">
                    <PenTool className="h-7 w-7 text-amber-500" strokeWidth={2.2} />
                  </div>
                </div>
                <p className="text-lg font-semibold tracking-tight mb-1">
                  {search ? "Hech narsa topilmadi" : "Hali insho yo'q"}
                </p>
                <p className="text-sm text-muted-foreground mb-6">
                  {search
                    ? "Qidiruv shartlarini o'zgartirib ko'ring"
                    : "Birinchi inshongizni yozing va AI tahlilidan foydalaning"}
                </p>
                {!search && (
                  <Button
                    onClick={handleCreate}
                    disabled={creating}
                    className="rounded-full h-11 px-5 bg-foreground text-background hover:bg-foreground/90 font-medium gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Insho yaratish
                  </Button>
                )}
              </motion.div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {filteredNotebooks.map((note, idx) => {
                  const preview = stripHtml(note.content || "");
                  const wc = countWords(note.content || "");
                  return (
                    <motion.div
                      key={note.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      onClick={() => navigate(`/learning/notebook/${note.id}`)}
                      className="group relative rounded-3xl border border-border/60 bg-card/70 backdrop-blur-xl p-5 cursor-pointer hover:border-border hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-20px_hsl(var(--foreground)/0.15)] transition-all duration-200"
                    >
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/10 ring-1 ring-amber-500/20 flex items-center justify-center shrink-0">
                          <FileText
                            className="h-5 w-5 text-amber-500"
                            strokeWidth={2.2}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm tracking-tight truncate">
                            {note.title || "Nomsiz insho"}
                          </p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {formatDistanceToNow(new Date(note.updated_at), {
                              addSuffix: true,
                            })}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteId(note.id);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 mb-4 min-h-[2.4em]">
                        {preview || "Bo'sh insho — bosib yozishni boshlang"}
                      </p>

                      <div className="flex items-center gap-3 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Hash className="h-3 w-3" /> {wc}
                          <span className="normal-case tracking-normal">so'z</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {format(new Date(note.updated_at), "MMM d")}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
          <AlertDialogContent className="rounded-3xl border border-border/60 bg-card/95 backdrop-blur-xl max-w-md">
            <AlertDialogHeader>
              <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-500/15 ring-1 ring-rose-500/30 flex items-center justify-center mb-2">
                <Trash2 className="h-5 w-5 text-rose-500" />
              </div>
              <AlertDialogTitle className="text-center text-lg font-semibold tracking-tight">
                Inshoni o'chirasizmi?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-center text-sm">
                Bu amalni qaytarib bo'lmaydi. Insho butunlay o'chiriladi.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-col sm:flex-row gap-2 sm:justify-center">
              <AlertDialogCancel className="w-full sm:w-auto rounded-full h-10">
                Bekor qilish
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                className="w-full sm:w-auto rounded-full h-10 bg-rose-500 hover:bg-rose-600 text-white"
              >
                O'chirish
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SidebarLayout>
    );
  }

  // ── Essay editor view ──
  return (
    <SidebarLayout>
      <div className="flex flex-col h-[calc(100vh-3.5rem)]">
        {/* Editor top bar */}
        <div className="sticky top-0 z-10 border-b border-border/60 bg-background/85 backdrop-blur-2xl">
          <div className="max-w-7xl mx-auto px-3 sm:px-5 h-14 flex items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full h-9 w-9 shrink-0"
              onClick={() => navigate("/learning/notebook")}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>

            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 ring-1 ring-amber-500/20 flex items-center justify-center shrink-0">
                <FileText className="h-4 w-4 text-amber-500" strokeWidth={2.2} />
              </div>
              <Input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setHasChanges(true);
                }}
                className="text-base sm:text-lg font-semibold border-none shadow-none focus-visible:ring-0 px-0 flex-1 min-w-0 h-10 tracking-tight bg-transparent"
                placeholder="Insho nomi…"
              />
              {hasChanges && (
                <span className="hidden sm:inline-flex items-center h-6 px-2 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/30 text-[10px] font-semibold uppercase tracking-wider shrink-0">
                  Saqlanmagan
                </span>
              )}
              {!hasChanges && currentNotebook && (
                <span className="hidden sm:inline-flex items-center gap-1 h-6 px-2 rounded-full bg-secondary/70 text-muted-foreground text-[10px] font-medium shrink-0">
                  <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                  Saqlangan
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full h-9 w-9 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                onClick={() => setDeleteId(id)}
                title="O'chirish"
              >
                <Trash2 className="h-4 w-4" />
              </Button>

              <Button
                onClick={handleAnalyseEssay}
                disabled={!canAnalyze}
                className={cn(
                  "rounded-full h-9 px-3 sm:px-4 text-xs font-medium gap-1.5",
                  "bg-violet-500/10 ring-1 ring-violet-500/30 text-violet-600 dark:text-violet-400 hover:bg-violet-500/15",
                  "disabled:opacity-50"
                )}
              >
                {isAnalyzing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">
                  {isAnalyzing ? "Tahlil…" : "AI Tahlil"}
                </span>
              </Button>

              <Button
                onClick={handleSave}
                disabled={!hasChanges || updating}
                className="rounded-full h-9 px-3 sm:px-4 text-xs font-medium gap-1.5 bg-foreground text-background hover:bg-foreground/90 disabled:opacity-50"
              >
                {updating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">Saqlash</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Main content area */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* Writing area */}
          <div
            className={cn(
              "flex-1 overflow-auto transition-all duration-300",
              showAnalysis ? "lg:w-1/2" : "w-full"
            )}
          >
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6">
              <div className="rounded-3xl border border-border/60 bg-card/70 backdrop-blur-xl overflow-hidden">
                <Textarea
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    setHasChanges(true);
                  }}
                  placeholder="Inshongizni shu yerga yozing…&#10;&#10;Kamida 100 so'z yozing va AI tahlilidan foydalaning."
                  className="w-full min-h-[60vh] resize-none border-none focus-visible:ring-0 shadow-none text-[15px] leading-[1.75] font-normal p-6 sm:p-8 bg-transparent placeholder:text-muted-foreground/60"
                />
              </div>

              {/* Stats footer */}
              <div className="mt-4 flex items-center justify-between flex-wrap gap-3 px-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-secondary/60 border border-border/60 text-[11px] font-medium text-foreground/80">
                    <Hash className="h-3 w-3 text-muted-foreground" />
                    <span className="tabular-nums">{wordCount}</span>
                    <span className="text-muted-foreground">so'z</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-secondary/60 border border-border/60 text-[11px] font-medium text-foreground/80">
                    <Type className="h-3 w-3 text-muted-foreground" />
                    <span className="tabular-nums">{charCount}</span>
                    <span className="text-muted-foreground">belgi</span>
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-secondary/60 border border-border/60 text-[11px] font-medium text-foreground/80">
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    <span className="tabular-nums">{readMinutes}</span>
                    <span className="text-muted-foreground">daq o'qish</span>
                  </span>
                </div>
                {wordCount < 100 && (
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    AI tahlil uchun {100 - wordCount} so'z qoldi
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* AI Analysis Panel */}
          <AnimatePresence>
            {showAnalysis && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "100%", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="border-l-0 lg:border-l border-border/60 flex flex-col overflow-hidden lg:max-w-[50%] lg:w-1/2 absolute inset-0 lg:relative bg-background/95 backdrop-blur-xl z-20"
              >
                {/* Analysis header */}
                <div className="border-b border-border/60 px-5 h-14 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative w-9 h-9 shrink-0">
                      <div className="absolute inset-0 rounded-2xl bg-violet-500/30 blur-md opacity-60" />
                      <div className="relative w-full h-full rounded-2xl bg-violet-500/15 ring-1 ring-violet-500/30 flex items-center justify-center">
                        <Sparkles
                          className="h-4 w-4 text-violet-500"
                          strokeWidth={2.2}
                        />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold tracking-tight">AI Tahlil</p>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {isAnalyzing
                          ? "Paragraf bo'yicha tahlil tayyorlanmoqda…"
                          : "Paragraf bo'yicha tahlil"}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full h-8 w-8 shrink-0"
                    onClick={() => setShowAnalysis(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                {/* Analysis content */}
                <div ref={analysisRef} className="flex-1 overflow-auto px-5 py-5">
                  {isAnalyzing && !analysisText && (
                    <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
                      <div className="relative w-14 h-14">
                        <div className="absolute inset-0 rounded-3xl bg-violet-500/30 blur-xl opacity-60 animate-pulse" />
                        <div className="relative w-full h-full rounded-2xl bg-violet-500/10 ring-1 ring-violet-500/30 flex items-center justify-center">
                          <Loader2 className="h-6 w-6 animate-spin text-violet-500" />
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-semibold tracking-tight mb-1">
                          Inshongiz tahlil qilinmoqda
                        </p>
                        <p className="text-xs text-muted-foreground max-w-[280px]">
                          Paragraf bo'yicha batafsil sharh, mustahkam va zaif tomonlar
                          tayyorlanmoqda
                        </p>
                      </div>
                    </div>
                  )}

                  {analysisText && (
                    <div className="rounded-3xl border border-border/60 bg-card/60 backdrop-blur-xl p-5">
                      <div className="text-[14px] leading-[1.75] whitespace-pre-wrap text-foreground/90">
                        {analysisText}
                        {isAnalyzing && (
                          <span className="inline-block w-1.5 h-4 bg-violet-500 animate-pulse ml-0.5 align-middle rounded-sm" />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Delete confirm */}
        <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
          <AlertDialogContent className="rounded-3xl border border-border/60 bg-card/95 backdrop-blur-xl max-w-md">
            <AlertDialogHeader>
              <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-500/15 ring-1 ring-rose-500/30 flex items-center justify-center mb-2">
                <Trash2 className="h-5 w-5 text-rose-500" />
              </div>
              <AlertDialogTitle className="text-center text-lg font-semibold tracking-tight">
                Inshoni o'chirasizmi?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-center text-sm">
                Bu amalni qaytarib bo'lmaydi. Insho butunlay o'chiriladi.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-col sm:flex-row gap-2 sm:justify-center">
              <AlertDialogCancel className="w-full sm:w-auto rounded-full h-10">
                Bekor qilish
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                className="w-full sm:w-auto rounded-full h-10 bg-rose-500 hover:bg-rose-600 text-white"
              >
                O'chirish
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </SidebarLayout>
  );
}
