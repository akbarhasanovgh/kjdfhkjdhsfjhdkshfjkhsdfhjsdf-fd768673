import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useNotebooks, useNotebook, useCreateNotebook, useUpdateNotebook, useDeleteNotebook } from "@/hooks/useNotebooks";
import { useSubscription } from "@/hooks/useSubscription";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Plus, Trash2, Save, Loader2, Sparkles, Crown, PenTool, ArrowLeft
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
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

  const handleAnalyseEssay = useCallback(() => {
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

    const hiddenPrompt = `You are an expert IELTS/TOEFL essay examiner and writing coach. Analyse the following essay comprehensively but in an encouraging, constructive manner.

ANALYSIS STRUCTURE:
1. **BAND DESCRIPTORS ANALYSIS** - Task Achievement/Response, estimated band score (1-9)
2. **COHERENCE & COHESION** - Paragraph structure, linking words, flow
3. **LEXICAL RESOURCE** - Vocabulary range, accuracy, collocations
4. **GRAMMATICAL RANGE & ACCURACY** - Sentence variety, grammar, punctuation
5. **STRUCTURE & PHRASING ANALYSIS** - Intro, body, conclusion effectiveness
6. **REFLECTION & ARGUMENT QUALITY** - Depth, insights, examples
7. **SPECIFIC IMPROVEMENT SUGGESTIONS** - Exact quotes, improvements, rewritten examples
8. **PRACTICE EXERCISES** - 2-3 targeted exercises
9. **NEW VOCABULARY DICTIONARY** - 5-7 advanced words with definitions
10. **NEW ESSAY THEME SUGGESTION** - Related topic for practice

Be supportive and constructive. Celebrate strengths before addressing improvements.

THE ESSAY TO ANALYSE:
---
${plainText}
---`;

    navigate("/advisor", {
      state: { initialMessage: "Please analyse my essay", hiddenContext: hiddenPrompt },
    });
  }, [content, isPremium, navigate]);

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
              >
                <Sparkles className="h-4 w-4" />
                <span className="hidden sm:inline">AI Tahlil</span>
                <span className="sm:hidden">Tahlil</span>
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

        {/* Writing area */}
        <div className="flex-1 overflow-auto p-4 sm:p-6">
          <Textarea
            value={content}
            onChange={(e) => { setContent(e.target.value); setHasChanges(true); }}
            placeholder="Inshongizni shu yerga yozing..."
            className="w-full h-full min-h-[60vh] resize-none border-2 border-foreground/10 focus:border-foreground text-base leading-relaxed font-medium p-4 sm:p-6"
          />
        </div>
      </div>
    </SidebarLayout>
  );
}
