import { useState, useEffect, useMemo, memo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useNotebooks, useNotebook, useCreateNotebook, useUpdateNotebook, useDeleteNotebook, Notebook } from "@/hooks/useNotebooks";
import { useSubscription, useIncrementUsage } from "@/hooks/useSubscription";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Plus, FileText, Pin, Trash2, Save, ArrowLeft, Loader2, 
  Search, FolderOpen, ChevronRight, ChevronDown, FolderPlus,
  MoreHorizontal, Menu, Lock, Sparkles, Crown, BookOpen, PenTool
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { format } from "date-fns";
import { RichTextEditor } from "@/components/learning/RichTextEditor";
import { useIsMobile } from "@/hooks/use-mobile";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

// Memoized note item
interface NoteItemProps {
  note: Notebook;
  isActive: boolean;
  onNavigate: (id: string) => void;
  onPin: (id: string, isPinned: boolean) => void;
  onDelete: (id: string) => void;
  onMove: (id: string) => void;
}

const NoteItem = memo(function NoteItem({ 
  note, 
  isActive, 
  onNavigate, 
  onPin, 
  onDelete, 
  onMove 
}: NoteItemProps) {
  return (
    <div
      className={cn(
        "group flex items-start gap-2.5 p-3 cursor-pointer rounded-xl transition-all duration-300",
        isActive 
          ? "bg-foreground/[0.06] text-foreground" 
          : "hover:bg-foreground/[0.04] text-foreground"
      )}
      onClick={() => onNavigate(note.id)}
    >
      {note.is_pinned && (
        <Pin className="h-3 w-3 text-primary shrink-0 mt-1" strokeWidth={1.5} />
      )}
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm truncate", isActive ? "font-semibold" : "font-medium")}>{note.title}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {format(new Date(note.updated_at), "MMM d, yyyy")}
        </p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 opacity-0 group-hover:opacity-100 shrink-0 rounded-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="rounded-xl border-border/60">
          <DropdownMenuItem
            onClick={(e) => {
              e.stopPropagation();
              onPin(note.id, note.is_pinned || false);
            }}
          >
            <Pin className="h-4 w-4 mr-2" strokeWidth={1.5} />
            {note.is_pinned ? "Olib tashlash" : "Qadash"}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={(e) => {
              e.stopPropagation();
              onMove(note.id);
            }}
          >
            <FolderOpen className="h-4 w-4 mr-2" strokeWidth={1.5} />
            Papkaga ko'chirish
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(note.id);
            }}
          >
            <Trash2 className="h-4 w-4 mr-2" strokeWidth={1.5} />
            O'chirish
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
});

const DEFAULT_FOLDERS = ["Qaydlarim", "Kurs qaydlari", "Insholar", "Tadqiqot", "Shaxsiy"];

export default function NotebookPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isMobile = useIsMobile();

  const { data: notebooks, isLoading: loadingList } = useNotebooks();
  const { data: currentNotebook, isLoading: loadingNote } = useNotebook(id || "");
  const { mutate: createNotebook, isPending: creating } = useCreateNotebook();
  const { mutate: updateNotebook, isPending: updating } = useUpdateNotebook();
  const { mutate: deleteNotebook } = useDeleteNotebook();
  const { getLimits, canPerformAction, tier } = useSubscription();
  const { mutate: incrementUsage } = useIncrementUsage();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [hasChanges, setHasChanges] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(["Qaydlarim"]));
  const [showNewFolderDialog, setShowNewFolderDialog] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [showMoveDialog, setShowMoveDialog] = useState(false);
  const [noteToMove, setNoteToMove] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const limits = getLimits();
  const canCreateNote = canPerformAction("notes_created");

  useEffect(() => {
    if (currentNotebook) {
      setTitle(currentNotebook.title);
      setContent(currentNotebook.content || "");
      setHasChanges(false);
    }
  }, [currentNotebook]);

  useEffect(() => {
    if (id && isMobile) {
      setMobileMenuOpen(false);
    }
  }, [id, isMobile]);

  const folders = useMemo(() => {
    const folderSet = new Set(DEFAULT_FOLDERS);
    notebooks?.forEach(note => {
      if (note.folder) folderSet.add(note.folder);
    });
    return Array.from(folderSet).sort();
  }, [notebooks]);

  const groupedNotebooks = useMemo(() => {
    const filtered = notebooks?.filter(note => {
      if (!searchQuery) return true;
      const query = searchQuery.toLowerCase();
      return (
        note.title.toLowerCase().includes(query) ||
        note.content?.toLowerCase().includes(query) ||
        note.folder?.toLowerCase().includes(query)
      );
    }) || [];

    const grouped: Record<string, typeof filtered> = {};
    folders.forEach(folder => {
      grouped[folder] = [];
    });

    filtered.forEach(note => {
      const folder = note.folder || "Qaydlarim";
      if (!grouped[folder]) grouped[folder] = [];
      grouped[folder].push(note);
    });

    Object.keys(grouped).forEach(folder => {
      grouped[folder].sort((a, b) => {
        if (a.is_pinned && !b.is_pinned) return -1;
        if (!a.is_pinned && b.is_pinned) return 1;
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      });
    });

    return grouped;
  }, [notebooks, searchQuery, folders]);

  const toggleFolder = (folder: string) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(folder)) {
        newSet.delete(folder);
      } else {
        newSet.add(folder);
      }
      return newSet;
    });
  };

  const handleCreate = (folder?: string) => {
    if (!canCreateNote) {
      toast.error(`Oylik qayd chekloviga yetdingiz (${limits.notes_created.max}). Ko'proq qayd yaratish uchun yangilang!`);
      return;
    }

    createNotebook(
      { title: "Yangi qayd", folder: folder || "Qaydlarim" },
      {
        onSuccess: (notebook) => {
          incrementUsage("notes_created");
          navigate(`/learning/notebook/${notebook.id}`);
          toast.success("Qayd yaratildi");
          if (folder) {
            setExpandedFolders(prev => new Set([...prev, folder]));
          }
          setMobileMenuOpen(false);
        },
      }
    );
  };

  const handleCreateFolder = () => {
    if (!newFolderName.trim()) return;
    setExpandedFolders(prev => new Set([...prev, newFolderName.trim()]));
    handleCreate(newFolderName.trim());
    setNewFolderName("");
    setShowNewFolderDialog(false);
  };

  const handleMoveNote = (noteId: string, newFolder: string) => {
    updateNotebook(
      { id: noteId, folder: newFolder },
      {
        onSuccess: () => {
          toast.success(`${newFolder} papkasiga ko'chirildi`);
          setExpandedFolders(prev => new Set([...prev, newFolder]));
        },
      }
    );
    setShowMoveDialog(false);
    setNoteToMove(null);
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
    if (!confirm("Bu qaydni o'chirasizmi?")) return;
    deleteNotebook(noteId, {
      onSuccess: () => {
        if (noteId === id) {
          navigate("/learning/notebook");
        }
        toast.success("Qayd o'chirildi");
      },
    });
  };

  const handlePin = useCallback((noteId: string, isPinned: boolean) => {
    updateNotebook({ id: noteId, is_pinned: !isPinned });
  }, [updateNotebook]);

  const handleNavigate = useCallback((noteId: string) => {
    navigate(`/learning/notebook/${noteId}`);
  }, [navigate]);

  const handleMoveClick = useCallback((noteId: string) => {
    setNoteToMove(noteId);
    setShowMoveDialog(true);
  }, []);

  const isPremium = tier === "premium" || tier === "elite";

  const handleAnalyseEssay = useCallback(() => {
    if (!isPremium) {
      toast.error("Insho tahlili Premium funksiya. Insholaringizni tahlil qilish uchun yangilang!");
      return;
    }

    if (!content || content.trim().length < 100) {
      toast.error("Avval inshongizni yozing (kamida 100 belgi)");
      return;
    }

    const plainTextEssay = content
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (plainTextEssay.length < 100) {
      toast.error("Tahlildan oldin inshoga ko'proq matn yozing");
      return;
    }

    const hiddenPrompt = `You are an expert IELTS/TOEFL essay examiner and writing coach. Analyse the following essay comprehensively but in an encouraging, constructive manner. Do NOT be restrictive or limit creativity - instead, nurture the writer's unique voice while helping them improve.

ANALYSIS STRUCTURE:

1. **BAND DESCRIPTORS ANALYSIS**
   - Task Achievement/Response (How well does the essay address the topic?)
   - Provide estimated band score (1-9) with specific justification

2. **COHERENCE & COHESION**
   - Paragraph structure and logical flow
   - Use of linking words and transitions
   - Ideas progression and clarity

3. **LEXICAL RESOURCE**
   - Vocabulary range and accuracy
   - Word choice appropriateness
   - Collocations and idiomatic expressions

4. **GRAMMATICAL RANGE & ACCURACY**
   - Sentence structure variety
   - Grammar accuracy
   - Punctuation usage

5. **STRUCTURE & PHRASING ANALYSIS**
   - Introduction effectiveness
   - Body paragraph development
   - Conclusion strength
   - Overall phrasing and style

6. **REFLECTION & ARGUMENT QUALITY**
   - Depth of analysis
   - Personal insights
   - Supporting examples

7. **SPECIFIC IMPROVEMENT SUGGESTIONS**
   For each issue found, provide:
   - The exact quote from the essay
   - What could be improved
   - A rewritten example
   (Be encouraging, not critical)

8. **PRACTICE EXERCISES**
   - 2-3 targeted exercises to improve weak areas
   - Focus on the most impactful improvements

9. **NEW VOCABULARY DICTIONARY**
   - 5-7 advanced words relevant to the essay topic
   - Include definition, example sentence, and usage tips

10. **NEW ESSAY THEME SUGGESTION**
    - Suggest a related topic for practice
    - Include brief guidance on approach

Remember: Be supportive and constructive. Celebrate strengths before addressing areas for improvement. The goal is to help the writer grow while maintaining their authentic voice.

THE ESSAY TO ANALYSE:
---
${plainTextEssay}
---`;

    navigate("/advisor", {
      state: {
        initialMessage: "Please analyse my essay",
        hiddenContext: hiddenPrompt,
      },
    });
  }, [content, isPremium, navigate]);

  const totalNotes = notebooks?.length || 0;
  const matchingNotes = Object.values(groupedNotebooks).flat().length;

  // Sidebar content
  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border/40">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
              <BookOpen className="h-4 w-4 text-primary" strokeWidth={1.5} />
            </div>
            <h2 className="font-semibold text-sm tracking-tight">Qaydlar</h2>
          </div>
          <div className="flex items-center gap-1">
            <button 
              className="w-8 h-8 rounded-lg bg-secondary/60 hover:bg-secondary flex items-center justify-center transition-colors"
              onClick={() => setShowNewFolderDialog(true)}
              title="Yangi papka"
            >
              <FolderPlus className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <button 
              className={cn(
                "w-8 h-8 rounded-lg bg-secondary/60 hover:bg-secondary flex items-center justify-center transition-colors",
                !canCreateNote && "opacity-40"
              )}
              onClick={() => handleCreate()} 
              disabled={creating || !canCreateNote}
              title={canCreateNote ? "Yangi qayd" : "Cheklovga yetildi"}
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
              ) : !canCreateNote ? (
                <Lock className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Plus className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        {/* Usage indicator */}
        <div className="p-3 rounded-xl bg-secondary/30">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-muted-foreground font-medium">Oylik qaydlar</span>
            <span className="font-semibold tabular-nums">
              {limits.notes_created.used}/{limits.notes_created.max}
            </span>
          </div>
          <Progress 
            value={(limits.notes_created.used / limits.notes_created.max) * 100} 
            className="h-1.5" 
          />
          {!canCreateNote && (
            <Link to="/pricing" className="block mt-3">
              <Button size="sm" className="w-full text-xs h-8 rounded-lg">
                OBUNA BO'LISH
              </Button>
            </Link>
          )}
        </div>
      </div>
      
      {/* Search */}
      <div className="p-4 border-b border-border/40">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.5} />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Qidirish..."
            className="pl-9 h-9 text-sm rounded-lg bg-secondary/40 border-border/40"
          />
        </div>
        {searchQuery && (
          <p className="text-[11px] text-muted-foreground mt-2">
            {matchingNotes} / {totalNotes} qayd
          </p>
        )}
      </div>

      {/* Folder List */}
      <div className="flex-1 overflow-y-auto p-3 scrollbar-thin">
        {loadingList ? (
          <div className="text-center py-8">
            <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" strokeWidth={1.5} />
          </div>
        ) : (
          <div className="space-y-0.5">
            {folders.map((folder) => {
              const notes = groupedNotebooks[folder] || [];
              const isExpanded = expandedFolders.has(folder);
              const hasNotes = notes.length > 0;

              return (
                <div key={folder}>
                  {/* Folder Header */}
                  <button
                    onClick={() => toggleFolder(folder)}
                    className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg hover:bg-foreground/[0.04] text-sm transition-all duration-300"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.5} />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.5} />
                    )}
                    <FolderOpen className="h-3.5 w-3.5 text-primary/60 shrink-0" strokeWidth={1.5} />
                    <span className="flex-1 text-left truncate font-medium text-[13px]">{folder}</span>
                    {hasNotes && (
                      <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                        {notes.length}
                      </span>
                    )}
                  </button>

                  {/* Notes in Folder */}
                  <div 
                    className={cn(
                      "overflow-hidden transition-all duration-300 ease-out",
                      isExpanded ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0"
                    )}
                  >
                    <div className="ml-5 pl-3 border-l border-border/40 space-y-0.5 py-0.5">
                      {notes.length === 0 ? (
                        <p className="text-[11px] text-muted-foreground py-3 px-2">
                          Bu papkada qaydlar yo'q
                        </p>
                      ) : (
                        notes.map((note) => (
                          <NoteItem
                            key={note.id}
                            note={note}
                            isActive={note.id === id}
                            onNavigate={handleNavigate}
                            onPin={handlePin}
                            onDelete={handleDelete}
                            onMove={handleMoveClick}
                          />
                        ))
                      )}
                      <button
                        className={cn(
                          "w-full flex items-center gap-1.5 px-3 py-2 text-[11px] text-muted-foreground hover:text-foreground rounded-lg transition-colors",
                          !canCreateNote && "opacity-40"
                        )}
                        onClick={() => handleCreate(folder)}
                        disabled={!canCreateNote}
                      >
                        {canCreateNote ? (
                          <>
                            <Plus className="h-3 w-3" strokeWidth={1.5} />
                            Qayd qo'shish
                          </>
                        ) : (
                          <>
                            <Lock className="h-3 w-3" strokeWidth={1.5} />
                            Cheklovga yetildi
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  if (!user) {
    return (
      <SidebarLayout>
        <div className="flex items-center justify-center min-h-[60vh] p-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-sm"
          >
            <div className="w-16 h-16 rounded-3xl bg-secondary/60 flex items-center justify-center mx-auto mb-5">
              <PenTool className="h-7 w-7 text-muted-foreground/50" strokeWidth={1.5} />
            </div>
            <h2 className="text-xl font-semibold tracking-tight mb-2">Daftardan foydalanish uchun tizimga kiring</h2>
            <p className="text-sm text-muted-foreground">Qaydlar va o'quv materiallarini saqlang</p>
            <Link to="/auth">
              <Button className="mt-6 rounded-full px-8">Kirish</Button>
            </Link>
          </motion.div>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="flex h-[calc(100vh-3.5rem)] overflow-hidden">
        {/* Desktop Sidebar */}
        {!isMobile && (
          <div className="w-72 lg:w-80 border-r border-border/40 flex flex-col shrink-0 bg-background">
            <SidebarContent />
          </div>
        )}

        {/* Mobile Menu */}
        {isMobile && (
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetContent side="left" className="w-[85vw] max-w-[320px] p-0 border-r border-border/40">
              <SidebarContent />
            </SheetContent>
          </Sheet>
        )}

        {/* Editor */}
        <div className="flex-1 flex flex-col min-w-0">
          {id && currentNotebook ? (
            <>
              {/* Editor Header */}
              <div className="border-b border-border/40 p-3 sm:p-4 flex items-center gap-2 sm:gap-3 bg-background/80 backdrop-blur-xl">
                {isMobile && (
                  <button
                    className="w-9 h-9 rounded-xl bg-secondary/60 flex items-center justify-center hover:bg-secondary transition-colors shrink-0"
                    onClick={() => setMobileMenuOpen(true)}
                  >
                    <Menu className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                )}
                
                <button
                  className="w-9 h-9 rounded-xl bg-secondary/60 flex items-center justify-center hover:bg-secondary transition-colors shrink-0"
                  onClick={() => navigate("/learning/notebook")}
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                </button>
                
                <Input
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setHasChanges(true);
                  }}
                  className="text-base sm:text-lg font-semibold border-none shadow-none focus-visible:ring-0 px-0 flex-1 min-w-0 h-9 tracking-tight bg-transparent"
                  placeholder="Qayd nomi..."
                />

                <div className="flex items-center gap-1.5 shrink-0">
                  {!isMobile && (
                    <span className="text-[11px] text-muted-foreground font-medium px-2.5 py-1 rounded-full bg-secondary/60">
                      {currentNotebook.folder || "Qaydlarim"}
                    </span>
                  )}
                  
                  {/* Analyse My Essay button */}
                  {currentNotebook.folder === "Insholar" && (
                    isPremium ? (
                      <button
                        className="flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-full bg-primary/10 text-primary hover:bg-primary/15 transition-colors"
                        onClick={handleAnalyseEssay}
                      >
                        <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span className="hidden sm:inline">Insho tahlili</span>
                        <span className="sm:hidden">Tahlil</span>
                      </button>
                    ) : (
                      <button
                        className="flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-full bg-accent/60 hover:bg-accent transition-colors"
                        onClick={() => navigate("/pricing")}
                      >
                        <Crown className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span className="hidden sm:inline">OBUNA OLISH</span>
                      </button>
                    )
                  )}
                  
                  <button
                    className="w-8 h-8 rounded-lg hover:bg-secondary/60 flex items-center justify-center transition-colors"
                    onClick={() => handlePin(currentNotebook.id, currentNotebook.is_pinned || false)}
                  >
                    <Pin className={cn(
                      "h-4 w-4",
                      currentNotebook.is_pinned && "text-primary fill-current"
                    )} strokeWidth={1.5} />
                  </button>
                  <button
                    className="w-8 h-8 rounded-lg hover:bg-destructive/10 flex items-center justify-center transition-colors"
                    onClick={() => handleDelete(currentNotebook.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive/70" strokeWidth={1.5} />
                  </button>
                  <Button 
                    onClick={handleSave} 
                    disabled={!hasChanges || updating} 
                    size="sm"
                    className="gap-1.5 h-8 px-3.5 rounded-full text-xs"
                  >
                    {updating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                    ) : (
                      <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
                    )}
                    <span className="hidden sm:inline">Saqlash</span>
                  </Button>
                </div>
              </div>

              {/* Editor Content */}
              <RichTextEditor
                value={content}
                onChange={(val) => {
                  setContent(val);
                  setHasChanges(true);
                }}
                placeholder="Yozishni boshlang..."
                className="flex-1 border-none"
              />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground p-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-center max-w-sm"
              >
                {isMobile && (
                  <Button
                    variant="outline"
                    size="lg"
                    className="mb-6 gap-2 rounded-full"
                    onClick={() => setMobileMenuOpen(true)}
                  >
                    <Menu className="h-4 w-4" strokeWidth={1.5} />
                    Qaydlarni ochish
                  </Button>
                )}
                <div className="w-20 h-20 rounded-3xl bg-secondary/60 mx-auto mb-6 flex items-center justify-center">
                  <FileText className="h-9 w-9 text-muted-foreground/40" strokeWidth={1.5} />
                </div>
                <p className="text-lg font-semibold tracking-tight mb-1.5 text-foreground">
                  Qayd tanlang yoki yangi yarating
                </p>
                <p className="text-sm text-muted-foreground mb-6">
                  {limits.notes_created.used}/{limits.notes_created.max} qayd ishlatilgan
                </p>
                {canCreateNote ? (
                  <Button 
                    onClick={() => handleCreate()} 
                    disabled={creating} 
                    className="gap-2 rounded-full px-6"
                  >
                    {creating ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> : <Plus className="h-4 w-4" strokeWidth={1.5} />}
                    Qayd yaratish
                  </Button>
                ) : (
                  <Link to="/pricing">
                    <Button className="gap-2 rounded-full px-6">
                      <Lock className="h-4 w-4" strokeWidth={1.5} />
                      KO'PROQ YARATISH UCHUN OBUNA BO'LING!
                    </Button>
                  </Link>
                )}
              </motion.div>
            </div>
          )}
        </div>
      </div>

      {/* New Folder Dialog */}
      <Dialog open={showNewFolderDialog} onOpenChange={setShowNewFolderDialog}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border/60">
          <DialogHeader>
            <DialogTitle className="font-semibold tracking-tight">Yangi papka yaratish</DialogTitle>
          </DialogHeader>
          <Input
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Papka nomi..."
            className="h-11 rounded-xl bg-secondary/40 border-border/40"
            onKeyDown={(e) => e.key === "Enter" && handleCreateFolder()}
          />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={() => setShowNewFolderDialog(false)} 
              className="rounded-full"
            >
              Bekor qilish
            </Button>
            <Button 
              onClick={handleCreateFolder} 
              disabled={!newFolderName.trim()} 
              className="rounded-full"
            >
              Yaratish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Move to Folder Dialog */}
      <Dialog open={showMoveDialog} onOpenChange={setShowMoveDialog}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border/60">
          <DialogHeader>
            <DialogTitle className="font-semibold tracking-tight">Papkaga ko'chirish</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {folders.map((folder) => (
              <button
                key={folder}
                className="w-full flex items-center gap-2.5 px-4 py-3 rounded-xl hover:bg-secondary/60 transition-colors text-left"
                onClick={() => noteToMove && handleMoveNote(noteToMove, folder)}
              >
                <FolderOpen className="h-4 w-4 text-primary/60" strokeWidth={1.5} />
                <span className="text-sm font-medium">{folder}</span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </SidebarLayout>
  );
}
