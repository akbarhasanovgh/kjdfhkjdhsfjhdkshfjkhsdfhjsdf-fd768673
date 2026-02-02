import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Play,
  CheckCircle2,
  Clock,
  ChevronUp,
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
import { Link } from "react-router-dom";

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
  const notesRef = useRef<HTMLTextAreaElement>(null);
  const playerRef = useRef<any>(null);
  const watchTimeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const accumulatedWatchTimeRef = useRef<number>(0);
  const baseWatchTimeRef = useRef<number>(0);
  const currentVideoIdRef = useRef<string | null>(null);
  const courseIdRef = useRef<string | null>(null);
  const updateProgressRef = useRef<any>(null);

  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [showPlaylist, setShowPlaylist] = useState(true);
  const [noteContent, setNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const [activeBottomTab, setActiveBottomTab] = useState<"notes" | "ai" | "code">("notes");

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

  // Keep refs updated with latest values (no re-renders triggered)
  useEffect(() => {
    updateProgressRef.current = updateProgress;
  }, [updateProgress]);

  useEffect(() => {
    courseIdRef.current = courseId || null;
  }, [courseId]);

  useEffect(() => {
    currentVideoIdRef.current = currentVideo?.id || null;
  }, [currentVideo?.id]);

  // Update base watch time when progress data loads (but don't trigger player recreation)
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
    
    // Only save if we have at least 5 seconds of new watch time
    if (accumulatedWatchTimeRef.current >= 5) {
      mutate({
        courseId: cId,
        videoId: vId,
        watchedSeconds: totalWatchedSeconds,
      });
      baseWatchTimeRef.current = totalWatchedSeconds;
      accumulatedWatchTimeRef.current = 0;
    }
  }, []); // No dependencies - uses refs

  // Initialize YouTube Player API (only once)
  useEffect(() => {
    // Load YouTube iframe API script
    if (!window.YT) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName("script")[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
    }

    window.onYouTubeIframeAPIReady = () => {
      setIsPlayerReady(true);
    };

    // If YT is already loaded
    if (window.YT && window.YT.Player) {
      setIsPlayerReady(true);
    }

    return () => {
      if (watchTimeIntervalRef.current) {
        clearInterval(watchTimeIntervalRef.current);
      }
    };
  }, []);

  // Create/recreate player ONLY when video ID changes
  useEffect(() => {
    if (!isPlayerReady || !currentVideo?.youtube_video_id) return;

    // Reset accumulated time for new video
    accumulatedWatchTimeRef.current = 0;

    // Destroy existing player
    if (playerRef.current) {
      try {
        playerRef.current.destroy();
      } catch (e) {
        // Player might already be destroyed
      }
      playerRef.current = null;
    }

    // Clear any existing interval
    if (watchTimeIntervalRef.current) {
      clearInterval(watchTimeIntervalRef.current);
      watchTimeIntervalRef.current = null;
    }

    // Create new player
    playerRef.current = new window.YT.Player("youtube-player", {
      videoId: currentVideo.youtube_video_id,
      playerVars: {
        rel: 0,
        modestbranding: 1,
      },
      events: {
        onStateChange: (event: any) => {
          // 1 = playing, 2 = paused, 0 = ended
          if (event.data === 1) {
            // Start tracking watch time (only if not already tracking)
            if (!watchTimeIntervalRef.current) {
              watchTimeIntervalRef.current = setInterval(() => {
                accumulatedWatchTimeRef.current += 1;
                
                // Auto-save every 30 seconds of watching
                if (accumulatedWatchTimeRef.current >= 30) {
                  saveWatchTime();
                }
              }, 1000);
            }
          } else {
            // Stop tracking and save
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
  }, [isPlayerReady, currentVideo?.youtube_video_id, saveWatchTime]); // Only recreate on video change

  // Save watch time when navigating away from video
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
      onSuccess: () => {
        toast.success("Note saved to Notebook!");
      },
      onError: () => {
        toast.error("Failed to save to Notebook");
      }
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
    toast.success("Video marked as completed!");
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
      <SidebarLayout>
        <div className="flex items-center justify-center h-[calc(100vh-3.5rem)]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </SidebarLayout>
    );
  }

  // Error or not found state
  if (error || !course) {
    return (
      <SidebarLayout>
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
      <SidebarLayout>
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

  return (
    <SidebarLayout>
      <div className="flex flex-col lg:flex-row h-[calc(100vh-3.5rem)]">
        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="border-b p-4 flex items-center justify-between bg-card">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => navigate("/learning/study")}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="font-semibold line-clamp-1">{course.title}</h1>
                <p className="text-sm text-muted-foreground">
                  Lesson {currentVideoIndex + 1} of {videos.length}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center gap-2 text-sm">
                <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <span className="text-muted-foreground">{progressPercent}%</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="lg:hidden"
                onClick={() => setShowPlaylist(!showPlaylist)}
              >
                <List className="h-4 w-4 mr-2" />
                Playlist
              </Button>
            </div>
          </div>

          {/* Video Player - dynamic size based on admin settings */}
          {(() => {
            const hasTools = course?.has_ai_helper || course?.has_code_compiler;
            const maxHeight = hasTools 
              ? (course?.video_max_height_with_tools_vh ?? 35) 
              : (course?.video_max_height_vh ?? 50);
            return (
              <div 
                className="aspect-video w-full bg-black" 
                style={{ maxHeight: `${maxHeight}vh` }}
              >
                <div id="youtube-player" className="w-full h-full" />
              </div>
            );
          })()}

            {/* Video Controls */}
            <div className="p-4 border-b bg-card">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-semibold text-lg">{currentVideo?.title}</h2>
                  {currentVideo?.duration && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      {currentVideo.duration}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePrevVideo}
                    disabled={currentVideoIndex === 0}
                  >
                    Previous
                  </Button>
                  {!getVideoProgress(currentVideo?.id)?.is_completed ? (
                    <Button size="sm" onClick={handleVideoComplete}>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Mark Complete
                    </Button>
                  ) : (
                    <Badge variant="secondary" className="gap-1">
                      <CheckCircle2 className="h-4 w-4" />
                      Completed
                    </Badge>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNextVideo}
                    disabled={currentVideoIndex === videos.length - 1}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>

            {/* Bottom Section with Tabs */}
            <div className="flex-1 overflow-hidden flex flex-col bg-muted/30 min-h-[200px]">
              {/* Tab Buttons */}
              <div className="flex border-b bg-card">
                <button
                  onClick={() => setActiveBottomTab("notes")}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium transition-colors border-b-2 ${
                    activeBottomTab === "notes"
                      ? "border-primary text-primary bg-primary/5"
                      : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  }`}
                >
                  <FileText className="h-4 w-4" />
                  <span className="hidden sm:inline">Notes</span>
                </button>
                
                {course?.has_ai_helper && (
                  <button
                    onClick={() => setActiveBottomTab("ai")}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium transition-colors border-b-2 ${
                      activeBottomTab === "ai"
                        ? "border-primary text-primary bg-primary/5"
                        : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                  >
                    <Bot className="h-4 w-4" />
                    <span className="hidden sm:inline">AI Helper</span>
                    {tier === "free" && (
                      <Crown className="h-3 w-3 text-amber-500" />
                    )}
                  </button>
                )}
                
                {course?.has_code_compiler && (
                  <button
                    onClick={() => setActiveBottomTab("code")}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium transition-colors border-b-2 ${
                      activeBottomTab === "code"
                        ? "border-primary text-primary bg-primary/5"
                        : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    }`}
                  >
                    <Code className="h-4 w-4" />
                    <span className="hidden sm:inline">Code</span>
                    {!canAccessCodeCompiler && (
                      <Crown className="h-3 w-3 text-amber-500" />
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
                      <div className="flex-1 flex flex-col overflow-hidden p-4 gap-4">
                        {/* Note Input */}
                        <div className="space-y-2">
                          <Textarea
                            ref={notesRef}
                            value={noteContent}
                            onChange={(e) => setNoteContent(e.target.value)}
                            placeholder="Write your notes here... Press Cmd/Ctrl + Enter to save"
                            className="min-h-[80px] resize-none"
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
                              >
                                Cancel Edit
                              </Button>
                            )}
                            <Button
                              size="sm"
                              onClick={handleSaveNote}
                              disabled={!noteContent.trim() || savingNote}
                              className="ml-auto"
                            >
                              {savingNote ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : (
                                <Save className="h-4 w-4 mr-2" />
                              )}
                              {editingNoteId ? "Update Note" : "Save Note"}
                            </Button>
                          </div>
                        </div>

                        {/* Saved Notes */}
                        <ScrollArea className="flex-1">
                          <div className="space-y-3">
                            {notes?.map((note) => (
                              <Card key={note.id} className="bg-card">
                                <CardContent className="p-3">
                                  <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                                  <div className="flex items-center justify-between mt-2">
                                    <span className="text-xs text-muted-foreground">
                                      {format(new Date(note.updated_at), "MMM d, yyyy HH:mm")}
                                    </span>
                                    <div className="flex gap-1">
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6"
                                        onClick={() => handleSaveToNotebook(note.content)}
                                        disabled={syncToNotebook.isPending}
                                        title="Save to Notebook"
                                      >
                                        {syncToNotebook.isPending ? (
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                          <NotebookPen className="h-3 w-3" />
                                        )}
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6"
                                        onClick={() => handleEditNote(note)}
                                      >
                                        <FileText className="h-3 w-3" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6 text-destructive"
                                        onClick={() => handleDeleteNote(note.id)}
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                            {(!notes || notes.length === 0) && (
                              <p className="text-sm text-muted-foreground text-center py-4">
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
                          <p className="text-muted-foreground mb-2">Sign in to take notes</p>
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
                      <div className="flex items-center justify-center h-full p-4">
                        <div className="text-center">
                          <Lock className="h-8 w-8 mx-auto mb-3 text-amber-500" />
                          <h3 className="font-semibold mb-2">Code Compiler - Premium Feature</h3>
                          <p className="text-sm text-muted-foreground mb-4">
                            Practice coding with our integrated compiler. Available for Premium and Elite users.
                          </p>
                          <Link to="/pricing">
                            <Button className="gap-2">
                              <Crown className="h-4 w-4" />
                              Upgrade to Access
                            </Button>
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

        {/* Playlist Sidebar */}
        <AnimatePresence>
          {showPlaylist && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="border-l bg-card overflow-hidden flex flex-col"
            >
              <div className="p-4 border-b">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Course Content</h3>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="lg:hidden"
                    onClick={() => setShowPlaylist(false)}
                  >
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {completedCount} of {videos.length} completed
                </p>
              </div>

              <ScrollArea className="flex-1">
                <div className="p-2">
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
                        className={`w-full text-left p-3 rounded-lg mb-1 transition-all ${
                          isCurrent
                            ? "bg-primary/10 border border-primary/20"
                            : "hover:bg-muted"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5">
                            {isCompleted ? (
                              <CheckCircle2 className="h-5 w-5 text-green-500" />
                            ) : isCurrent ? (
                              <Play className="h-5 w-5 text-primary fill-current" />
                            ) : (
                              <Circle className="h-5 w-5 text-muted-foreground" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p
                              className={`text-sm font-medium line-clamp-2 ${
                                isCurrent ? "text-primary" : ""
                              }`}
                            >
                              {video.title}
                            </p>
                            {video.duration && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {video.duration}
                              </p>
                            )}
                          </div>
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
