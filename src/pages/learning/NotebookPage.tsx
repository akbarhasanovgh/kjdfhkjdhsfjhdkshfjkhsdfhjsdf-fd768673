import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useNotebooks, useNotebook, useCreateNotebook, useUpdateNotebook, useDeleteNotebook } from "@/hooks/useNotebooks";
import { useSubscription } from "@/hooks/useSubscription";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Plus, Trash2, Save, Loader2, Sparkles, Crown, PenTool, ArrowLeft, X
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export default function NotebookPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: notebooks, isLoading: loadingList } = useNotebooks();
  const { data: currentNotebook } = useNotebook(id || "");
  const { mutate: createNotebook, isPending: creating } = useCreateNotebook();
  const { mutate: updateNotebook, isPending: updating } = useUpdateNotebook();
  const { mutate: deleteNotebook } = useDeleteNotebook();
  const { tier } = useSubscription();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [hasChanges, setHasChanges] = useState(false);

  // AI Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisText, setAnalysisText] = useState("");
  const [showAnalysis, setShowAnalysis] = useState(false);
  const analysisRef = useRef<HTMLDivElement>(null);

  const isPremium = tier === "premium" || tier === "elite";

  useEffect(() => {
    if (currentNotebook) {
      setTitle(currentNotebook.title);
      setContent(currentNotebook.content || "");
      setHasChanges(false);
    }
  }, [currentNotebook]);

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

  const handleDelete = (noteId: string) => {
    if (!confirm("Bu inshoni o'chirasizmi?")) return;
    deleteNotebook(noteId, {
      onSuccess: () => {
        if (noteId === id) navigate("/learning/notebook");
        toast.success("Insho o'chirildi");
      },
    });
  };

  const handleAnalyseEssay = useCallback(async () => {
    if (!isPremium) {
      toast.error("Insho tahlili Premium funksiya. Tahlil uchun obuna oling!");
      return;
    }
    if (!content || content.trim().length < 100) {
      toast.error("Avval inshongizni yozing (kamida 100 belgi)");
      return;
    }

    const plainText = content.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
    if (plainText.length < 100) {
      toast.error("Tahlildan oldin inshoga ko'proq matn yozing");
      return;
    }

    setIsAnalyzing(true);
    setAnalysisText("");
    setShowAnalysis(true);

    try {
      const { data: { session } } = await (await import("@/integrations/supabase/client")).supabase.auth.getSession();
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
        toast.error("Streaming not supported");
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

      // Flush remaining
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
          } catch { /* ignore */ }
        }
      }
    } catch (e) {
      console.error("Essay analysis error:", e);
      toast.error("Tahlil xatolik yuz berdi. Qayta urinib ko'ring.");
      setShowAnalysis(false);
    } finally {
      setIsAnalyzing(false);
    }
  }, [content, title, isPremium]);

  // Auto-scroll analysis panel
  useEffect(() => {
    if (analysisRef.current && isAnalyzing) {
      analysisRef.current.scrollTop = analysisRef.current.scrollHeight;
    }
  }, [analysisText, isAnalyzing]);

  if (!user) {
    return (
      <SidebarLayout>
        <div className="p-6 text-center py-20">
          <div className="w-20 h-20 bg-yellow-brand border-2 border-foreground mx-auto mb-6 flex items-center justify-center">
            <PenTool className="h-10 w-10 text-foreground" />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tight mb-2">Insho yozish uchun tizimga kiring</h2>
          <p className="text-muted-foreground font-medium">Insholaringizni yozing va AI bilan tahlil qiling</p>
          <Link to="/auth">
            <Button className="mt-6 bg-foreground text-background font-bold uppercase tracking-wide border-2 border-foreground shadow-brutal-sm hover:shadow-brutal">
              Kirish
            </Button>
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  // Essay list view (no id selected)
  if (!id) {
    return (
      <SidebarLayout>
        <div className="max-w-3xl mx-auto p-4 sm:p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">Insho</h1>
              <p className="text-muted-foreground font-medium text-sm mt-1">Insholaringizni yozing va AI bilan tahlil qiling</p>
            </div>
            <Button
              onClick={handleCreate}
              disabled={creating}
              className="gap-2 bg-foreground text-background font-bold uppercase tracking-wide border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
            >
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Yangi insho
            </Button>
          </div>

          {loadingList ? (
            <div className="text-center py-12 text-muted-foreground font-medium">Yuklanmoqda...</div>
          ) : !notebooks?.length ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-16"
            >
              <div className="w-16 h-16 bg-secondary border-2 border-foreground/10 mx-auto mb-6 flex items-center justify-center">
                <PenTool className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-lg font-black uppercase tracking-tight mb-2">Hali insho yo'q</p>
              <p className="text-sm text-muted-foreground mb-6 font-medium">Birinchi inshongizni yozing!</p>
              <Button
                onClick={handleCreate}
                disabled={creating}
                className="gap-2 bg-foreground text-background font-bold uppercase"
              >
                <Plus className="h-4 w-4" />
                Insho yaratish
              </Button>
            </motion.div>
          ) : (
            <div className="space-y-2">
              {notebooks.map((note) => (
                <div
                  key={note.id}
                  onClick={() => navigate(`/learning/notebook/${note.id}`)}
                  className="p-4 border-2 border-foreground/10 hover:border-foreground cursor-pointer transition-all bg-background hover:bg-secondary/50 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm truncate">{note.title}</p>
                    <p className="text-xs text-muted-foreground font-medium mt-1">
                      {format(new Date(note.updated_at), "MMM d, yyyy")}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-coral-brand hover:text-coral-brand"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(note.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </SidebarLayout>
    );
  }

  // Essay editor view
  return (
    <SidebarLayout>
      <div className="flex flex-col h-[calc(100vh-3.5rem)]">
        {/* Header */}
        <div className="border-b-2 border-foreground p-3 sm:p-4 flex items-center gap-2 sm:gap-3 bg-secondary/50">
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 sm:h-9 sm:w-9 shrink-0 border-2 border-foreground"
            onClick={() => navigate("/learning/notebook")}
          >
            <ArrowLeft className="h-5 w-5 sm:h-4 sm:w-4" />
          </Button>

          <Input
            value={title}
            onChange={(e) => { setTitle(e.target.value); setHasChanges(true); }}
            className="text-base sm:text-lg font-black border-none shadow-none focus-visible:ring-0 px-0 flex-1 min-w-0 h-10 uppercase tracking-tight"
            placeholder="Insho nomi..."
          />

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {isPremium ? (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 h-10 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm border-2 border-pink-brand text-pink-brand hover:bg-pink-brand/10 font-bold uppercase"
                onClick={handleAnalyseEssay}
                disabled={isAnalyzing}
              >
                {isAnalyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">{isAnalyzing ? "Tahlil qilmoqda..." : "AI Tahlil"}</span>
                <span className="sm:hidden">{isAnalyzing ? "..." : "Tahlil"}</span>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 h-10 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm border-2 border-yellow-brand text-yellow-brand hover:bg-yellow-brand/10 font-bold uppercase"
                onClick={() => navigate("/pricing")}
              >
                <Crown className="h-4 w-4" />
                <span className="hidden sm:inline">OBUNA BO'LISH</span>
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 sm:h-9 sm:w-9 border-2 border-coral-brand"
              onClick={() => handleDelete(id)}
            >
              <Trash2 className="h-5 w-5 sm:h-4 sm:w-4 text-coral-brand" />
            </Button>

            <Button
              onClick={handleSave}
              disabled={!hasChanges || updating}
              className="gap-2 h-10 sm:h-9 px-3 sm:px-4 bg-green-brand text-white font-bold uppercase border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
            >
              {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span className="hidden sm:inline">Saqlash</span>
            </Button>
          </div>
        </div>

        {/* Main content area */}
        <div className="flex-1 flex overflow-hidden">
          {/* Writing area */}
          <div className={cn(
            "flex-1 overflow-auto p-4 sm:p-6 transition-all duration-300",
            showAnalysis ? "lg:w-1/2" : "w-full"
          )}>
            <Textarea
              value={content}
              onChange={(e) => { setContent(e.target.value); setHasChanges(true); }}
              placeholder="Inshongizni shu yerga yozing..."
              className="w-full h-full min-h-[60vh] resize-none border-2 border-foreground/10 focus:border-foreground text-base leading-relaxed font-medium p-4 sm:p-6"
            />
          </div>

          {/* AI Analysis Panel */}
          <AnimatePresence>
            {showAnalysis && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "100%", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="border-l-2 border-foreground flex flex-col overflow-hidden lg:max-w-[50%] absolute inset-0 lg:relative bg-background z-20"
              >
                {/* Analysis header */}
                <div className="border-b-2 border-foreground p-3 sm:p-4 flex items-center justify-between bg-pink-brand/5 shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-pink-brand/20 border-2 border-pink-brand flex items-center justify-center">
                      <Sparkles className="h-4 w-4 text-pink-brand" />
                    </div>
                    <div>
                      <h3 className="font-black text-sm uppercase tracking-tight">AI Tahlil</h3>
                      <p className="text-[10px] text-muted-foreground font-medium">
                        {isAnalyzing ? "Tahlil qilmoqda..." : "Paragraf bo'yicha tahlil"}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 border border-foreground/20"
                    onClick={() => setShowAnalysis(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                {/* Analysis content */}
                <div
                  ref={analysisRef}
                  className="flex-1 overflow-auto p-4 sm:p-6"
                >
                  {isAnalyzing && !analysisText && (
                    <div className="flex flex-col items-center justify-center py-12 gap-3">
                      <div className="w-12 h-12 border-2 border-pink-brand bg-pink-brand/10 flex items-center justify-center">
                        <Loader2 className="h-6 w-6 animate-spin text-pink-brand" />
                      </div>
                      <p className="text-sm font-bold text-muted-foreground uppercase tracking-tight">
                        Inshongiz tahlil qilinmoqda...
                      </p>
                      <p className="text-xs text-muted-foreground font-medium">
                        Paragraf bo'yicha batafsil tahlil tayyorlanmoqda
                      </p>
                    </div>
                  )}

                  {analysisText && (
                    <div className="prose prose-sm max-w-none">
                      <div className="text-sm leading-relaxed font-medium whitespace-pre-wrap text-foreground">
                        {analysisText}
                      </div>
                      {isAnalyzing && (
                        <span className="inline-block w-2 h-4 bg-pink-brand animate-pulse ml-0.5" />
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </SidebarLayout>
  );
}
