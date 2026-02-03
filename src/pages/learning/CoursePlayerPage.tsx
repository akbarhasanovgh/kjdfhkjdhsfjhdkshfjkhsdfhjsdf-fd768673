import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Play,
  CheckCircle2,
  Clock,
  ChevronUp,
  ChevronDown,
  FileText,
  Save,
  Trash2,
  Loader2,
  BookOpen,
  List,
  Circle,
  NotebookPen,
  Lock,
  Crown,
  Bot,
  Code,
  X,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useSubscription } from "@/hooks/useSubscription";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  useLearningCourse,
  useLearningProgress,
  useUpdateProgress,
  useLearningNotes,
  useSaveLearningNote,
  useDeleteLearningNote,
} from "@/hooks/useLearningCourses";
import { useSyncNoteToNotebook } from "@/hooks/useSyncNotesToNotebook";
import { CodeCompiler } from "@/components/learning/CodeCompiler";
import { CourseAIHelper } from "@/components/learning/CourseAIHelper";
import { cn } from "@/lib/utils";
import { useResponsive, useSwipeGesture } from "@/hooks/useResponsive";

// Declare global YT type for YouTube iframe API
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

export default function CoursePlayerPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canAccessCodeCompiler, tier } = useSubscription();
  const { isMobile, isTablet, isLandscape } = useResponsive();
  
  const notesRef = useRef<HTMLTextAreaElement>(null);
  const playerRef = useRef<any>(null);
  const watchTimeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const accumulatedWatchTimeRef = useRef<number>(0);
  const baseWatchTimeRef = useRef<number>(0);
  const currentVideoIdRef = useRef<string | null>(null);
  const courseIdRef = useRef<string | null>(null);
  const updateProgressRef = useRef<any>(null);

  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [showPlaylist, setShowPlaylist] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const [activeBottomTab, setActiveBottomTab] = useState<"notes" | "ai" | "code">("notes");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTools, setShowTools] = useState(true);

  // Fetch course and videos from database
  const { data: courseData, isLoading, error } = useLearningCourse(courseId || "");
  const course = courseData?.course;
  const videos = courseData?.videos || [];

  const { data: progress } = useLearningProgress(courseId || "");
  const { mutate: updateProgress } = useUpdateProgress();
  const { data: notes } = useLearningNotes(courseId || "", videos[currentVideoIndex]?.id);
  const { mutate: saveNote, isPending: savingNote } = useSaveLearningNote();
  const { mutate: deleteNote } = useDeleteLearningNote();
  const syncToNotebook = useSyncNoteToNotebook();

  const currentVideo = videos[currentVideoIndex];
  
  // Check if this course has code compiler AND user can access it
  const showCodeCompiler = course?.has_code_compiler && canAccessCodeCompiler;

  // Swipe gestures for mobile video navigation
  const swipeHandlers = useSwipeGesture(
    () => handleNextVideo(), // Swipe left = next
    () => handlePrevVideo()  // Swipe right = previous
  );

  // Keep refs updated with latest values
  useEffect(() => {
    updateProgressRef.current = updateProgress;
  }, [updateProgress]);

  useEffect(() => {
    courseIdRef.current = courseId || null;
  }, [courseId]);

  useEffect(() => {
    currentVideoIdRef.current = currentVideo?.id || null;
  }, [currentVideo?.id]);

  // Update base watch time when progress data loads
  useEffect(() => {
    if (currentVideo && progress) {
      const videoProgress = progress.find(p => p.video_id === currentVideo.id);
      baseWatchTimeRef.current = videoProgress?.watched_seconds || 0;
    }
  }, [progress, currentVideo?.id]);

  // Stable save function using refs
  const saveWatchTime = useCallback(() => {
    const cId = courseIdRef.current;
    const vId = currentVideoIdRef.current;
    const mutate = updateProgressRef.current;
    
    if (!cId || !vId || !mutate) return;
    
    const totalWatchedSeconds = baseWatchTimeRef.current + accumulatedWatchTimeRef.current;
    
    if (accumulatedWatchTimeRef.current >= 5) {
      mutate({
        courseId: cId,
        videoId: vId,
        watchedSeconds: totalWatchedSeconds,
      });
      baseWatchTimeRef.current = totalWatchedSeconds;
      accumulatedWatchTimeRef.current = 0;
    }
  }, []);

  // Initialize YouTube Player API
  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName("script")[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
    }

    window.onYouTubeIframeAPIReady = () => {
      setIsPlayerReady(true);
    };

    if (window.YT && window.YT.Player) {
      setIsPlayerReady(true);
    }

    return () => {
      if (watchTimeIntervalRef.current) {
        clearInterval(watchTimeIntervalRef.current);
      }
    };
  }, []);

  // Create/recreate player when video ID changes
  useEffect(() => {
    if (!isPlayerReady || !currentVideo?.youtube_video_id) return;

    accumulatedWatchTimeRef.current = 0;

    if (playerRef.current) {
      try {
        playerRef.current.destroy();
      } catch (e) {}
      playerRef.current = null;
    }

    if (watchTimeIntervalRef.current) {
      clearInterval(watchTimeIntervalRef.current);
      watchTimeIntervalRef.current = null;
    }

    playerRef.current = new window.YT.Player("youtube-player", {
      videoId: currentVideo.youtube_video_id,
      playerVars: {
        rel: 0,
        modestbranding: 1,
        playsinline: 1, // Better mobile experience
      },
      events: {
        onStateChange: (event: any) => {
          if (event.data === 1) {
            if (!watchTimeIntervalRef.current) {
              watchTimeIntervalRef.current = setInterval(() => {
                accumulatedWatchTimeRef.current += 1;
                if (accumulatedWatchTimeRef.current >= 30) {
                  saveWatchTime();
                }
              }, 1000);
            }
          } else {
            if (watchTimeIntervalRef.current) {
              clearInterval(watchTimeIntervalRef.current);
              watchTimeIntervalRef.current = null;
            }
            saveWatchTime();
          }
        },
      },
    });

    return () => {
      if (watchTimeIntervalRef.current) {
        clearInterval(watchTimeIntervalRef.current);
        watchTimeIntervalRef.current = null;
      }
    };
  }, [isPlayerReady, currentVideo?.youtube_video_id, saveWatchTime]);

  useEffect(() => {
    return () => {
      saveWatchTime();
    };
  }, [currentVideoIndex, saveWatchTime]);

  const handleSaveToNotebook = (noteContent: string) => {
    if (!course) return;
    
    const sourceName = currentVideo 
      ? `${course.title} - ${currentVideo.title}`
      : course.title;
    
    syncToNotebook.mutate({
      type: "course",
      sourceName,
      content: noteContent,
    }, {
      onSuccess: () => toast.success("Note saved to Notebook!"),
      onError: () => toast.error("Failed to save to Notebook")
    });
  };

  const getVideoProgress = (videoId: string) => {
    return progress?.find((p) => p.video_id === videoId);
  };

  const completedCount = progress?.filter((p) => p.is_completed).length || 0;
  const progressPercent = videos.length > 0 ? Math.round((completedCount / videos.length) * 100) : 0;

  const handleVideoComplete = () => {
    if (!currentVideo || !courseId) return;
    updateProgress({
      courseId,
      videoId: currentVideo.id,
      isCompleted: true,
    });
    toast.success("Video completed!");
  };

  const handleNextVideo = () => {
    if (currentVideoIndex < videos.length - 1) {
      setCurrentVideoIndex(currentVideoIndex + 1);
      setNoteContent("");
      setEditingNoteId(null);
    }
  };

  const handlePrevVideo = () => {
    if (currentVideoIndex > 0) {
      setCurrentVideoIndex(currentVideoIndex - 1);
      setNoteContent("");
      setEditingNoteId(null);
    }
  };

  const handleSaveNote = () => {
    if (!noteContent.trim() || !courseId || !currentVideo) return;

    saveNote(
      {
        id: editingNoteId || undefined,
        courseId,
        videoId: currentVideo.id,
        content: noteContent,
      },
      {
        onSuccess: () => {
          toast.success(editingNoteId ? "Note updated" : "Note saved");
          setNoteContent("");
          setEditingNoteId(null);
        },
      }
    );
  };

  const handleEditNote = (note: any) => {
    setNoteContent(note.content);
    setEditingNoteId(note.id);
    notesRef.current?.focus();
  };

  const handleDeleteNote = (noteId: string) => {
    if (!courseId) return;
    deleteNote(
      { id: noteId, courseId },
      { onSuccess: () => toast.success("Note deleted") }
    );
  };

  // Loading state
  if (isLoading) {
    return (
      <SidebarLayout hideBottomNav>
        <div className="flex items-center justify-center h-[calc(100vh-3.5rem)]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </SidebarLayout>
    );
  }

  // Error or not found state
  if (error || !course) {
    return (
      <SidebarLayout hideBottomNav>
        <div className="p-6 text-center py-20">
          <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-xl font-semibold mb-2">Course not found</h2>
          <p className="text-muted-foreground mb-4">
            This course may have been removed or doesn't exist.
          </p>
          <Link to="/learning/study">
            <Button>Back to Study Hub</Button>
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  // No videos state
  if (videos.length === 0) {
    return (
      <SidebarLayout hideBottomNav>
        <div className="p-6 text-center py-20">
          <Play className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-xl font-semibold mb-2">{course.title}</h2>
          <p className="text-muted-foreground mb-4">
            No videos have been added to this course yet.
          </p>
          <Link to="/learning/study">
            <Button>Back to Study Hub</Button>
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  // Calculate video height based on device and tools
  const getVideoHeight = () => {
    if (isFullscreen) return "100vh";
    if (isMobile) {
      if (isLandscape) return "100vh";
      return showTools ? "35vh" : "50vh";
    }
    const hasTools = course?.has_ai_helper || course?.has_code_compiler;
    const maxHeight = hasTools 
      ? (course?.video_max_height_with_tools_vh ?? 35) 
      : (course?.video_max_height_vh ?? 50);
    return `${maxHeight}vh`;
  };

  return (
    <SidebarLayout hideBottomNav>
      <div className={cn(
        "flex flex-col h-[calc(100vh-3.5rem)]",
        "lg:flex-row"
      )}>
        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden relative">
          {/* Mobile Header */}
          <div className={cn(
            "flex items-center justify-between gap-2 p-3 border-b-2 border-foreground/10 bg-card",
            "sm:p-4"
          )}>
            {/* Back button */}
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => navigate("/learning")}
              className="shrink-0 h-10 w-10"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>

            {/* Title and progress - truncated on mobile */}
            <div className="flex-1 min-w-0">
              <h1 className="font-bold text-sm sm:text-base uppercase tracking-tight truncate">
                {course.title}
              </h1>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {currentVideoIndex + 1}/{videos.length}
                </span>
                <div className="flex-1 h-1 bg-secondary rounded-full overflow-hidden max-w-20">
                  <div
                    className="h-full bg-green-brand transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <span className="text-xs font-bold">{progressPercent}%</span>
              </div>
            </div>

            {/* Playlist trigger - Sheet on mobile, sidebar on desktop */}
            <Sheet open={showPlaylist} onOpenChange={setShowPlaylist}>
              <SheetTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="shrink-0 gap-1.5 lg:hidden h-10"
                >
                  <List className="h-4 w-4" />
                  <span className="hidden xs:inline">List</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[85vw] sm:w-[400px] p-0">
                <SheetHeader className="p-4 border-b-2 border-foreground/10">
                  <SheetTitle className="text-left font-bold uppercase tracking-tight">
                    Course Content
                  </SheetTitle>
                  <p className="text-sm text-muted-foreground text-left">
                    {completedCount} of {videos.length} completed
                  </p>
                </SheetHeader>
                <ScrollArea className="h-[calc(100vh-120px)]">
                  <div className="p-3 space-y-1">
                    {videos.map((video, index) => {
                      const isCompleted = getVideoProgress(video.id)?.is_completed;
                      const isCurrent = index === currentVideoIndex;
                      
                      return (
                        <button
                          key={video.id}
                          onClick={() => {
                            setCurrentVideoIndex(index);
                            setShowPlaylist(false);
                            setNoteContent("");
                            setEditingNoteId(null);
                          }}
                          className={cn(
                            "w-full text-left p-3 transition-all",
                            "flex items-start gap-3",
                            "border-2",
                            isCurrent
                              ? "border-foreground bg-secondary"
                              : "border-transparent hover:bg-secondary/50"
                          )}
                        >
                          <div className="mt-0.5 shrink-0">
                            {isCompleted ? (
                              <CheckCircle2 className="h-5 w-5 text-green-brand" />
                            ) : isCurrent ? (
                              <Play className="h-5 w-5 text-coral fill-current" />
                            ) : (
                              <Circle className="h-5 w-5 text-muted-foreground" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={cn(
                              "text-sm font-bold line-clamp-2",
                              isCurrent && "text-foreground"
                            )}>
                              {video.title}
                            </p>
                            {video.duration && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {video.duration}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </ScrollArea>
              </SheetContent>
            </Sheet>

            {/* Desktop playlist toggle */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPlaylist(!showPlaylist)}
              className="hidden lg:flex gap-2"
            >
              <List className="h-4 w-4" />
              Playlist
            </Button>
          </div>

          {/* Video Player with swipe gestures */}
          <div 
            className={cn(
              "relative bg-foreground",
              isFullscreen && "fixed inset-0 z-50"
            )}
            style={{ height: getVideoHeight() }}
            {...(isMobile ? swipeHandlers : {})}
          >
            <div id="youtube-player" className="w-full h-full" />
            
            {/* Mobile video navigation overlay */}
            {isMobile && (
              <>
                {/* Prev/Next tap zones */}
                <button
                  onClick={handlePrevVideo}
                  disabled={currentVideoIndex === 0}
                  className="absolute left-0 top-0 bottom-0 w-1/4 z-10 opacity-0"
                  aria-label="Previous video"
                />
                <button
                  onClick={handleNextVideo}
                  disabled={currentVideoIndex === videos.length - 1}
                  className="absolute right-0 top-0 bottom-0 w-1/4 z-10 opacity-0"
                  aria-label="Next video"
                />
              </>
            )}

            {/* Fullscreen toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="absolute bottom-4 right-4 z-20 bg-foreground/50 text-white hover:bg-foreground/70"
            >
              {isFullscreen ? (
                <Minimize2 className="h-5 w-5" />
              ) : (
                <Maximize2 className="h-5 w-5" />
              )}
            </Button>
          </div>

          {/* Video Controls - Compact on mobile */}
          <div className={cn(
            "p-3 border-b-2 border-foreground/10 bg-card",
            "sm:p-4"
          )}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="font-bold text-sm sm:text-lg line-clamp-2 uppercase tracking-tight">
                  {currentVideo?.title}
                </h2>
                {currentVideo?.duration && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                    <Clock className="h-3 w-3" />
                    {currentVideo.duration}
                  </div>
                )}
              </div>
              
              {/* Action buttons - horizontal scroll on mobile */}
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide -mx-3 px-3 sm:mx-0 sm:px-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrevVideo}
                  disabled={currentVideoIndex === 0}
                  className="shrink-0 h-10"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="hidden sm:inline ml-1">Prev</span>
                </Button>
                
                {!getVideoProgress(currentVideo?.id)?.is_completed ? (
                  <Button 
                    size="sm" 
                    onClick={handleVideoComplete}
                    className="shrink-0 h-10 bg-green-brand hover:bg-green-brand/90"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="ml-1.5">Complete</span>
                  </Button>
                ) : (
                  <Badge className="shrink-0 h-10 px-3 bg-green-brand/20 text-green-brand border-2 border-green-brand font-bold">
                    <CheckCircle2 className="h-4 w-4 mr-1.5" />
                    Done
                  </Badge>
                )}
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextVideo}
                  disabled={currentVideoIndex === videos.length - 1}
                  className="shrink-0 h-10"
                >
                  <span className="hidden sm:inline mr-1">Next</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Tools Section Toggle for Mobile */}
          {isMobile && (course?.has_ai_helper || course?.has_code_compiler) && (
            <button
              onClick={() => setShowTools(!showTools)}
              className={cn(
                "flex items-center justify-center gap-2 py-2 px-4",
                "bg-secondary border-b-2 border-foreground/10",
                "text-sm font-bold uppercase tracking-wide"
              )}
            >
              {showTools ? (
                <>
                  <ChevronDown className="h-4 w-4" />
                  Hide Tools
                </>
              ) : (
                <>
                  <ChevronUp className="h-4 w-4" />
                  Show Tools
                </>
              )}
            </button>
          )}

          {/* Bottom Section with Tabs */}
          <AnimatePresence>
            {(showTools || !isMobile) && (
              <motion.div
                initial={isMobile ? { height: 0 } : false}
                animate={{ height: "auto" }}
                exit={isMobile ? { height: 0 } : undefined}
                className="flex-1 overflow-hidden flex flex-col bg-muted/30 min-h-[200px]"
              >
                {/* Tab Buttons - Scrollable on mobile */}
                <div className="flex border-b-2 border-foreground/10 bg-card overflow-x-auto scrollbar-hide">
                  <button
                    onClick={() => setActiveBottomTab("notes")}
                    className={cn(
                      "flex-1 min-w-[100px] flex items-center justify-center gap-2 py-3 px-4",
                      "text-sm font-bold uppercase tracking-wide transition-colors border-b-2",
                      activeBottomTab === "notes"
                        ? "border-coral text-foreground bg-coral/5"
                        : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    )}
                  >
                    <FileText className="h-4 w-4 shrink-0" />
                    <span>Notes</span>
                  </button>
                  
                  {course?.has_ai_helper && (
                    <button
                      onClick={() => setActiveBottomTab("ai")}
                      className={cn(
                        "flex-1 min-w-[100px] flex items-center justify-center gap-2 py-3 px-4",
                        "text-sm font-bold uppercase tracking-wide transition-colors border-b-2",
                        activeBottomTab === "ai"
                          ? "border-blue-brand text-foreground bg-blue-brand/5"
                          : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                      )}
                    >
                      <Bot className="h-4 w-4 shrink-0" />
                      <span>AI</span>
                      {tier === "free" && (
                        <Crown className="h-3 w-3 text-yellow-brand shrink-0" />
                      )}
                    </button>
                  )}
                  
                  {course?.has_code_compiler && (
                    <button
                      onClick={() => setActiveBottomTab("code")}
                      className={cn(
                        "flex-1 min-w-[100px] flex items-center justify-center gap-2 py-3 px-4",
                        "text-sm font-bold uppercase tracking-wide transition-colors border-b-2",
                        activeBottomTab === "code"
                          ? "border-green-brand text-foreground bg-green-brand/5"
                          : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                      )}
                    >
                      <Code className="h-4 w-4 shrink-0" />
                      <span>Code</span>
                      {!canAccessCodeCompiler && (
                        <Crown className="h-3 w-3 text-yellow-brand shrink-0" />
                      )}
                    </button>
                  )}
                </div>

                {/* Tab Content */}
                <div className="flex-1 overflow-hidden">
                  {/* Notes Tab */}
                  {activeBottomTab === "notes" && (
                    <div className="h-full flex flex-col">
                      {user ? (
                        <div className="flex-1 flex flex-col overflow-hidden p-3 sm:p-4 gap-3">
                          {/* Note Input */}
                          <div className="space-y-2">
                            <Textarea
                              ref={notesRef}
                              value={noteContent}
                              onChange={(e) => setNoteContent(e.target.value)}
                              placeholder="Write your notes here..."
                              className="min-h-[60px] sm:min-h-[80px] resize-none text-sm"
                              onKeyDown={(e) => {
                                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                                  handleSaveNote();
                                }
                              }}
                            />
                            <div className="flex justify-between items-center">
                              {editingNoteId && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setNoteContent("");
                                    setEditingNoteId(null);
                                  }}
                                  className="h-9"
                                >
                                  Cancel
                                </Button>
                              )}
                              <Button
                                size="sm"
                                onClick={handleSaveNote}
                                disabled={!noteContent.trim() || savingNote}
                                className="ml-auto h-9"
                              >
                                {savingNote ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Save className="h-4 w-4" />
                                )}
                                <span className="ml-1.5">{editingNoteId ? "Update" : "Save"}</span>
                              </Button>
                            </div>
                          </div>

                          {/* Saved Notes */}
                          <ScrollArea className="flex-1">
                            <div className="space-y-2">
                              {notes?.map((note) => (
                                <Card key={note.id} className="bg-card border-2 border-foreground/10">
                                  <CardContent className="p-3">
                                    <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-foreground/10">
                                      <span className="text-xs text-muted-foreground">
                                        {format(new Date(note.updated_at), "MMM d, HH:mm")}
                                      </span>
                                      <div className="flex gap-1">
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-7 w-7"
                                          onClick={() => handleSaveToNotebook(note.content)}
                                          disabled={syncToNotebook.isPending}
                                        >
                                          {syncToNotebook.isPending ? (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                          ) : (
                                            <NotebookPen className="h-3.5 w-3.5" />
                                          )}
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-7 w-7"
                                          onClick={() => handleEditNote(note)}
                                        >
                                          <FileText className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-7 w-7 text-destructive"
                                          onClick={() => handleDeleteNote(note.id)}
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                              {(!notes || notes.length === 0) && (
                                <p className="text-sm text-muted-foreground text-center py-6">
                                  No notes yet. Start taking notes while watching!
                                </p>
                              )}
                            </div>
                          </ScrollArea>
                        </div>
                      ) : (
                        <div className="flex-1 flex items-center justify-center p-4">
                          <div className="text-center">
                            <FileText className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                            <p className="text-muted-foreground mb-3 text-sm">Sign in to take notes</p>
                            <Link to="/auth">
                              <Button size="sm">Sign In</Button>
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* AI Helper Tab */}
                  {activeBottomTab === "ai" && course?.has_ai_helper && (
                    <div className="h-full">
                      <CourseAIHelper 
                        courseName={course.title} 
                        videoTitle={currentVideo?.title}
                        embedded
                      />
                    </div>
                  )}

                  {/* Code Compiler Tab */}
                  {activeBottomTab === "code" && course?.has_code_compiler && (
                    <div className="h-full overflow-auto">
                      {showCodeCompiler ? (
                        <CodeCompiler className="rounded-none border-0" />
                      ) : (
                        <div className="flex items-center justify-center h-full p-6">
                          <div className="text-center max-w-xs">
                            <Lock className="h-10 w-10 mx-auto mb-4 text-yellow-brand" />
                            <h3 className="font-bold uppercase tracking-tight mb-2">Premium Feature</h3>
                            <p className="text-sm text-muted-foreground mb-4">
                              Practice coding with our integrated compiler.
                            </p>
                            <Link to="/pricing">
                              <Button className="gap-2 bg-yellow-brand hover:bg-yellow-brand/90 text-foreground">
                                <Crown className="h-4 w-4" />
                                Upgrade
                              </Button>
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Desktop Playlist Sidebar */}
        <AnimatePresence>
          {showPlaylist && !isMobile && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="border-l-2 border-foreground/10 bg-card overflow-hidden flex-col hidden lg:flex"
            >
              <div className="p-4 border-b-2 border-foreground/10">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold uppercase tracking-tight">Content</h3>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowPlaylist(false)}
                    className="h-8 w-8"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {completedCount} of {videos.length} completed
                </p>
              </div>

              <ScrollArea className="flex-1">
                <div className="p-2 space-y-1">
                  {videos.map((video, index) => {
                    const isCompleted = getVideoProgress(video.id)?.is_completed;
                    const isCurrent = index === currentVideoIndex;

                    return (
                      <button
                        key={video.id}
                        onClick={() => {
                          setCurrentVideoIndex(index);
                          setNoteContent("");
                          setEditingNoteId(null);
                        }}
                        className={cn(
                          "w-full text-left p-3 transition-all",
                          "flex items-start gap-3",
                          "border-2",
                          isCurrent
                            ? "border-foreground bg-secondary"
                            : "border-transparent hover:bg-secondary/50"
                        )}
                      >
                        <div className="mt-0.5 shrink-0">
                          {isCompleted ? (
                            <CheckCircle2 className="h-5 w-5 text-green-brand" />
                          ) : isCurrent ? (
                            <Play className="h-5 w-5 text-coral fill-current" />
                          ) : (
                            <Circle className="h-5 w-5 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={cn(
                            "text-sm font-bold line-clamp-2",
                            isCurrent && "text-foreground"
                          )}>
                            {video.title}
                          </p>
                          {video.duration && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {video.duration}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </SidebarLayout>
  );
}
