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
  MoreHorizontal, Menu, Lock, Sparkles, Crown, BookOpen, PenTool,
  Volume2, Square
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

// Memoized note item to prevent unnecessary re-renders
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
        "group flex items-start gap-2 p-3 cursor-pointer border-2 transition-all",
        isActive 
          ? "bg-yellow-brand/20 border-yellow-brand" 
          : "border-transparent hover:border-foreground hover:bg-secondary"
      )}
      onClick={() => onNavigate(note.id)}
    >
      {note.is_pinned && (
        <Pin className="h-3 w-3 text-yellow-brand shrink-0 mt-1" />
      )}
      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm truncate">{note.title}</p>
        <p className="text-xs text-muted-foreground font-medium">
          {format(new Date(note.updated_at), "MMM d, yyyy")}
        </p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 sm:h-6 sm:w-6 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="border-2 border-foreground">
          <DropdownMenuItem
            onClick={(e) => {
              e.stopPropagation();
              onPin(note.id, note.is_pinned || false);
            }}
            className="font-medium"
          >
            <Pin className="h-4 w-4 mr-2" />
            {note.is_pinned ? "Unpin" : "Pin"}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={(e) => {
              e.stopPropagation();
              onMove(note.id);
            }}
            className="font-medium"
          >
            <FolderOpen className="h-4 w-4 mr-2" />
            Move to folder
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-coral-brand font-medium"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(note.id);
            }}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
});

const DEFAULT_FOLDERS = ["General", "Study Notes", "Essays", "Research", "Personal"];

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
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(["General"]));
  const [showNewFolderDialog, setShowNewFolderDialog] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [showMoveDialog, setShowMoveDialog] = useState(false);
  const [noteToMove, setNoteToMove] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // TTS Essay Analysis state
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioRef, setAudioRef] = useState<HTMLAudioElement | null>(null);

  const limits = getLimits();
  const canCreateNote = canPerformAction("notes_created");

  useEffect(() => {
    if (currentNotebook) {
      setTitle(currentNotebook.title);
      setContent(currentNotebook.content || "");
      setHasChanges(false);
    }
  }, [currentNotebook]);

  // Close mobile menu when note is selected
  useEffect(() => {
    if (id && isMobile) {
      setMobileMenuOpen(false);
    }
  }, [id, isMobile]);

  // Get unique folders from notebooks
  const folders = useMemo(() => {
    const folderSet = new Set(DEFAULT_FOLDERS);
    notebooks?.forEach(note => {
      if (note.folder) folderSet.add(note.folder);
    });
    return Array.from(folderSet).sort();
  }, [notebooks]);

  // Group and filter notebooks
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
      const folder = note.folder || "General";
      if (!grouped[folder]) grouped[folder] = [];
      grouped[folder].push(note);
    });

    // Sort notes within each folder: pinned first, then by updated_at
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
      toast.error(`You've reached your monthly note limit (${limits.notes_created.max}). Upgrade to create more notes!`);
      return;
    }

    createNotebook(
      { title: "Untitled Note", folder: folder || "General" },
      {
        onSuccess: (notebook) => {
          incrementUsage("notes_created");
          navigate(`/learning/notebook/${notebook.id}`);
          toast.success("Note created");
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
          toast.success(`Moved to ${newFolder}`);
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
          toast.success("Saved");
        },
      }
    );
  };

  const handleDelete = (noteId: string) => {
    if (!confirm("Delete this note?")) return;
    deleteNotebook(noteId, {
      onSuccess: () => {
        if (noteId === id) {
          navigate("/learning/notebook");
        }
        toast.success("Note deleted");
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

  // Check if user is premium/elite for essay analysis
  const isPremium = tier === "premium" || tier === "elite";

  // Handle essay analysis - navigate to AI Advisor with hidden expert prompt
  const handleAnalyseEssay = useCallback(() => {
    if (!isPremium) {
      toast.error("Essay analysis is a Premium feature. Upgrade to analyse your essays!");
      return;
    }

    if (!content || content.trim().length < 100) {
      toast.error("Please write your essay first (at least 100 characters)");
      return;
    }

    // Strip HTML tags for plain text essay
    const plainTextEssay = content
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (plainTextEssay.length < 100) {
      toast.error("Please write more content in your essay before analysing");
      return;
    }

    // Hidden expert prompt for comprehensive essay analysis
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

  // Handle TTS Essay Analysis
  const handleListenToAnalysis = useCallback(async () => {
    if (!isPremium) {
      toast.error("Essay analysis is a Premium feature. Upgrade to listen to feedback!");
      return;
    }

    if (!content || content.trim().length < 100) {
      toast.error("Please write your essay first (at least 100 characters)");
      return;
    }

    // Strip HTML tags for plain text essay
    const plainTextEssay = content
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (plainTextEssay.length < 100) {
      toast.error("Please write more content in your essay before analysing");
      return;
    }

    // If already playing, stop the audio
    if (isPlaying && audioRef) {
      audioRef.pause();
      audioRef.currentTime = 0;
      setIsPlaying(false);
      return;
    }

    setIsAnalysing(true);
    toast.info("Generating voice analysis... This may take a moment.");

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/elevenlabs-essay-analysis`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ essayText: plainTextEssay }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Request failed: ${response.status}`);
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      
      audio.onplay = () => setIsPlaying(true);
      audio.onended = () => {
        setIsPlaying(false);
        URL.revokeObjectURL(audioUrl);
      };
      audio.onerror = () => {
        setIsPlaying(false);
        toast.error("Error playing audio");
        URL.revokeObjectURL(audioUrl);
      };

      setAudioRef(audio);
      await audio.play();
      toast.success("Playing essay analysis!");
      
    } catch (error) {
      console.error('TTS analysis error:', error);
      toast.error(error instanceof Error ? error.message : "Failed to generate voice analysis");
    } finally {
      setIsAnalysing(false);
    }
  }, [content, isPremium, isPlaying, audioRef]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef) {
        audioRef.pause();
        audioRef.currentTime = 0;
      }
    };
  }, [audioRef]);

  const totalNotes = notebooks?.length || 0;
  const matchingNotes = Object.values(groupedNotebooks).flat().length;

  // Sidebar content - shared between desktop and mobile
  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-secondary/50">
      {/* Header */}
      <div className="p-4 border-b-2 border-foreground bg-yellow-brand">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-foreground flex items-center justify-center">
              <BookOpen className="h-4 w-4 text-yellow-brand" />
            </div>
            <h2 className="font-black text-lg uppercase tracking-tight text-foreground">Notes</h2>
          </div>
          <div className="flex items-center gap-1">
            <Button 
              size="icon" 
              variant="ghost" 
              className="h-9 w-9 border-2 border-foreground bg-white hover:bg-secondary"
              onClick={() => setShowNewFolderDialog(true)}
              title="New Folder"
            >
              <FolderPlus className="h-4 w-4" />
            </Button>
            <Button 
              size="icon" 
              variant={canCreateNote ? "ghost" : "outline"}
              className={cn(
                "h-9 w-9 border-2 border-foreground bg-white hover:bg-secondary",
                !canCreateNote && "opacity-50"
              )}
              onClick={() => handleCreate()} 
              disabled={creating || !canCreateNote}
              title={canCreateNote ? "New Note" : "Limit reached"}
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : !canCreateNote ? (
                <Lock className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Usage indicator */}
        <div className="p-3 bg-white border-2 border-foreground">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-muted-foreground font-bold uppercase">Monthly notes</span>
            <span className="font-black">
              {limits.notes_created.used}/{limits.notes_created.max}
            </span>
          </div>
          <Progress 
            value={(limits.notes_created.used / limits.notes_created.max) * 100} 
            className="h-2" 
          />
          {!canCreateNote && (
            <Link to="/pricing" className="block mt-3">
              <Button size="sm" className="w-full text-xs h-8 bg-foreground text-background font-bold uppercase">
                Upgrade for more
              </Button>
            </Link>
          )}
        </div>
      </div>
      
      {/* Search */}
      <div className="p-4 border-b-2 border-foreground">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes..."
            className="pl-9 h-11 text-base border-2 border-foreground font-medium"
          />
        </div>
        {searchQuery && (
          <p className="text-xs text-muted-foreground mt-2 font-medium">
            Found {matchingNotes} of {totalNotes} notes
          </p>
        )}
      </div>

      {/* Folder List */}
      <div className="flex-1 overflow-y-auto p-3 scrollbar-thin">
        {loadingList ? (
          <div className="text-center py-4 text-muted-foreground font-medium">Loading...</div>
        ) : (
          <div className="space-y-1">
            {folders.map((folder) => {
              const notes = groupedNotebooks[folder] || [];
              const isExpanded = expandedFolders.has(folder);
              const hasNotes = notes.length > 0;

              return (
                <div key={folder}>
                  {/* Folder Header */}
                  <button
                    onClick={() => toggleFolder(folder)}
                    className="w-full flex items-center gap-2 px-3 py-3 border-2 border-transparent hover:border-foreground hover:bg-white text-sm font-bold uppercase tracking-tight transition-all"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    )}
                    <FolderOpen className="h-4 w-4 text-yellow-brand shrink-0" />
                    <span className="flex-1 text-left truncate">{folder}</span>
                    {hasNotes && (
                      <Badge className="h-5 px-2 text-xs font-black bg-foreground text-background shrink-0">
                        {notes.length}
                      </Badge>
                    )}
                  </button>

                  {/* Notes in Folder - CSS transition instead of framer-motion */}
                  <div 
                    className={cn(
                      "overflow-hidden transition-all duration-200 ease-out",
                      isExpanded ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0"
                    )}
                  >
                    <div className="ml-4 pl-3 border-l-2 border-foreground space-y-1 py-1">
                      {notes.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-3 px-2 font-medium">
                          No notes in this folder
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
                      <Button
                        variant="ghost"
                        size="sm"
                        className={cn(
                          "w-full justify-start text-xs text-muted-foreground h-9 font-bold uppercase",
                          !canCreateNote && "opacity-50"
                        )}
                        onClick={() => handleCreate(folder)}
                        disabled={!canCreateNote}
                      >
                        {canCreateNote ? (
                          <>
                            <Plus className="h-3 w-3 mr-1" />
                            Add note
                          </>
                        ) : (
                          <>
                            <Lock className="h-3 w-3 mr-1" />
                            Limit reached
                          </>
                        )}
                      </Button>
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
        <div className="p-6 text-center py-20">
          <div className="w-20 h-20 bg-yellow-brand border-2 border-foreground mx-auto mb-6 flex items-center justify-center">
            <PenTool className="h-10 w-10 text-foreground" />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tight mb-2">Sign in to use Notebook</h2>
          <p className="text-muted-foreground font-medium">Save notes and study materials</p>
          <Link to="/auth">
            <Button className="mt-6 bg-foreground text-background font-bold uppercase tracking-wide border-2 border-foreground shadow-brutal-sm hover:shadow-brutal">
              Sign In
            </Button>
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="flex h-[calc(100vh-3.5rem)] overflow-hidden">
        {/* Desktop Sidebar */}
        {!isMobile && (
          <div className="w-72 lg:w-80 border-r-2 border-foreground flex flex-col shrink-0">
            <SidebarContent />
          </div>
        )}

        {/* Mobile Menu Button + Sheet */}
        {isMobile && (
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetContent side="left" className="w-[85vw] max-w-[320px] p-0 border-r-2 border-foreground">
              <SidebarContent />
            </SheetContent>
          </Sheet>
        )}

        {/* Editor */}
        <div className="flex-1 flex flex-col min-w-0">
          {id && currentNotebook ? (
            <>
              {/* Editor Header */}
              <div className="border-b-2 border-foreground p-3 sm:p-4 flex items-center gap-2 sm:gap-3 bg-secondary/50">
                {isMobile && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 shrink-0 border-2 border-foreground"
                    onClick={() => setMobileMenuOpen(true)}
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                )}
                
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
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setHasChanges(true);
                  }}
                  className="text-base sm:text-lg font-black border-none shadow-none focus-visible:ring-0 px-0 flex-1 min-w-0 h-10 uppercase tracking-tight"
                  placeholder="Note title..."
                />

                <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                  {!isMobile && (
                    <Badge className="gap-1 hidden sm:flex bg-yellow-brand text-foreground font-bold border-2 border-foreground">
                      <FolderOpen className="h-3 w-3" />
                      {currentNotebook.folder || "General"}
                    </Badge>
                  )}
                  
                  {/* Essay Analysis buttons - only for Essays folder */}
                  {currentNotebook.folder === "Essays" && (
                    isPremium ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 h-10 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm border-2 border-pink-brand text-pink-brand hover:bg-pink-brand/10 font-bold uppercase"
                          onClick={handleAnalyseEssay}
                        >
                          <Sparkles className="h-4 w-4" />
                          <span className="hidden sm:inline">Analyse</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className={cn(
                            "gap-1.5 h-10 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm font-bold uppercase",
                            isPlaying 
                              ? "border-2 border-coral-brand text-coral-brand hover:bg-coral-brand/10"
                              : "border-2 border-blue-brand text-blue-brand hover:bg-blue-brand/10"
                          )}
                          onClick={handleListenToAnalysis}
                          disabled={isAnalysing}
                        >
                          {isAnalysing ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : isPlaying ? (
                            <Square className="h-4 w-4" />
                          ) : (
                            <Volume2 className="h-4 w-4" />
                          )}
                          <span className="hidden sm:inline">
                            {isAnalysing ? "Loading..." : isPlaying ? "Stop" : "Listen"}
                          </span>
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 h-10 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm border-2 border-yellow-brand text-yellow-brand hover:bg-yellow-brand/10 font-bold uppercase"
                        onClick={() => navigate("/pricing")}
                      >
                        <Crown className="h-4 w-4" />
                        <span className="hidden sm:inline">Upgrade</span>
                      </Button>
                    )
                  )}
                  
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 sm:h-9 sm:w-9 border-2 border-foreground"
                    onClick={() => handlePin(currentNotebook.id, currentNotebook.is_pinned || false)}
                  >
                    <Pin className={cn(
                      "h-5 w-5 sm:h-4 sm:w-4",
                      currentNotebook.is_pinned && "text-yellow-brand fill-current"
                    )} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 sm:h-9 sm:w-9 border-2 border-coral-brand"
                    onClick={() => handleDelete(currentNotebook.id)}
                  >
                    <Trash2 className="h-5 w-5 sm:h-4 sm:w-4 text-coral-brand" />
                  </Button>
                  <Button 
                    onClick={handleSave} 
                    disabled={!hasChanges || updating} 
                    className="gap-2 h-10 sm:h-9 px-3 sm:px-4 bg-green-brand text-white font-bold uppercase border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
                  >
                    {updating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span className="hidden sm:inline">Save</span>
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
                placeholder="Start writing..."
                className="flex-1 border-none"
              />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground p-6 bg-secondary/30">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="text-center max-w-sm"
              >
                {isMobile && (
                  <Button
                    variant="outline"
                    size="lg"
                    className="mb-6 gap-2 border-2 border-foreground font-bold uppercase"
                    onClick={() => setMobileMenuOpen(true)}
                  >
                    <Menu className="h-5 w-5" />
                    Open Notes
                  </Button>
                )}
                <div className="w-24 h-24 bg-yellow-brand border-2 border-foreground mx-auto mb-6 flex items-center justify-center">
                  <FileText className="h-12 w-12 text-foreground" />
                </div>
                <p className="text-lg font-black uppercase tracking-tight mb-2 text-foreground">
                  Select a note or create a new one
                </p>
                <p className="text-sm text-muted-foreground mb-6 font-medium">
                  {limits.notes_created.used}/{limits.notes_created.max} notes used this month
                </p>
                {canCreateNote ? (
                  <Button 
                    onClick={() => handleCreate()} 
                    disabled={creating} 
                    className="gap-2 bg-foreground text-background font-bold uppercase tracking-wide border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
                  >
                    {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    Create Note
                  </Button>
                ) : (
                  <Link to="/pricing">
                    <Button className="gap-2 bg-yellow-brand text-foreground font-bold uppercase tracking-wide border-2 border-foreground shadow-brutal-sm hover:shadow-brutal">
                      <Lock className="h-4 w-4" />
                      Upgrade to create more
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
        <DialogContent className="sm:max-w-md border-2 border-foreground">
          <DialogHeader>
            <DialogTitle className="font-black uppercase tracking-tight">Create New Folder</DialogTitle>
          </DialogHeader>
          <Input
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Folder name..."
            className="h-11 sm:h-10 border-2 border-foreground font-medium"
            onKeyDown={(e) => e.key === "Enter" && handleCreateFolder()}
          />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={() => setShowNewFolderDialog(false)} 
              className="h-11 sm:h-10 border-2 border-foreground font-bold uppercase"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCreateFolder} 
              disabled={!newFolderName.trim()} 
              className="h-11 sm:h-10 bg-foreground text-background font-bold uppercase border-2 border-foreground"
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Move to Folder Dialog */}
      <Dialog open={showMoveDialog} onOpenChange={setShowMoveDialog}>
        <DialogContent className="sm:max-w-md border-2 border-foreground">
          <DialogHeader>
            <DialogTitle className="font-black uppercase tracking-tight">Move to Folder</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {folders.map((folder) => (
              <Button
                key={folder}
                variant="outline"
                className="w-full justify-start gap-2 h-11 sm:h-10 border-2 border-foreground font-bold hover:bg-yellow-brand/20"
                onClick={() => noteToMove && handleMoveNote(noteToMove, folder)}
              >
                <FolderOpen className="h-4 w-4 text-yellow-brand" />
                {folder}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </SidebarLayout>
  );
}
