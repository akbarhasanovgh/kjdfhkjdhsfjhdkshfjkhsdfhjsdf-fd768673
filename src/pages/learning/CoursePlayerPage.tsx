import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Play,
  CheckCircle2,
  Circle,
  Clock,
  ChevronDown,
  ChevronUp,
  FileText,
  Save,
  Trash2,
  Plus,
  Loader2,
  BookOpen,
  List,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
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
import { Link } from "react-router-dom";

// Sample data for demonstration
const SAMPLE_COURSE_DATA: Record<string, { course: any; videos: any[] }> = {
  "math-foundations": {
    course: {
      id: "math-foundations",
      title: "Mathematics for College Admissions",
      description: "Master essential math concepts for SAT, ACT, and college placement tests. This comprehensive course covers algebra, geometry, statistics, and advanced problem-solving techniques.",
      category: "Mathematics",
      level: "intermediate",
      instructor: "Professor Leonard",
      total_duration: "12 hours",
    },
    videos: [
      { id: "v1", title: "Introduction to Algebra", youtube_video_id: "OmJ-4B-mS-Y", duration: "15:30", order_index: 0 },
      { id: "v2", title: "Linear Equations Basics", youtube_video_id: "9OOrhA2iKak", duration: "22:15", order_index: 1 },
      { id: "v3", title: "Quadratic Functions", youtube_video_id: "IlNAJl36-10", duration: "28:40", order_index: 2 },
      { id: "v4", title: "Geometry Fundamentals", youtube_video_id: "302eJ3TzJQU", duration: "25:00", order_index: 3 },
      { id: "v5", title: "Trigonometry Basics", youtube_video_id: "T9lt6MZKLck", duration: "30:20", order_index: 4 },
      { id: "v6", title: "Statistics & Probability", youtube_video_id: "XZo4xyJXCak", duration: "35:10", order_index: 5 },
    ],
  },
  "english-writing": {
    course: {
      id: "english-writing",
      title: "Academic Writing Masterclass",
      description: "Learn to write compelling essays for college applications. From brainstorming to final draft, master the art of academic writing.",
      category: "English",
      level: "beginner",
      instructor: "Writing Academy",
      total_duration: "8 hours",
    },
    videos: [
      { id: "ew1", title: "Essay Structure Basics", youtube_video_id: "vtIzMaLkCaM", duration: "18:00", order_index: 0 },
      { id: "ew2", title: "Writing Strong Introductions", youtube_video_id: "aFwVf5a3pZM", duration: "15:30", order_index: 1 },
      { id: "ew3", title: "Developing Arguments", youtube_video_id: "OEbRDtCAFdU", duration: "22:00", order_index: 2 },
      { id: "ew4", title: "Conclusion Strategies", youtube_video_id: "AWGK93U0_Mg", duration: "14:45", order_index: 3 },
    ],
  },
  "sat-prep": {
    course: {
      id: "sat-prep",
      title: "Complete SAT Preparation",
      description: "Comprehensive SAT preparation covering Reading, Writing, and Math sections with proven strategies and practice problems.",
      category: "Test Prep",
      level: "intermediate",
      instructor: "Khan Academy",
      total_duration: "20 hours",
    },
    videos: [
      { id: "sat1", title: "SAT Overview & Strategy", youtube_video_id: "ePvTMCpxj34", duration: "25:00", order_index: 0 },
      { id: "sat2", title: "Reading Section Tips", youtube_video_id: "HMoHZrPcY7I", duration: "30:00", order_index: 1 },
      { id: "sat3", title: "Writing & Language", youtube_video_id: "qZu5NIhT_dw", duration: "28:00", order_index: 2 },
      { id: "sat4", title: "Math No-Calculator", youtube_video_id: "9YEXfzlM4Fc", duration: "35:00", order_index: 3 },
      { id: "sat5", title: "Math Calculator Section", youtube_video_id: "Y3SLqcWLNqM", duration: "32:00", order_index: 4 },
    ],
  },
};

export default function CoursePlayerPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const notesRef = useRef<HTMLTextAreaElement>(null);

  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [showPlaylist, setShowPlaylist] = useState(true);
  const [noteContent, setNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  // Use sample data for now
  const courseData = courseId ? SAMPLE_COURSE_DATA[courseId] : null;
  const course = courseData?.course;
  const videos = courseData?.videos || [];

  const { data: progress } = useLearningProgress(courseId || "");
  const { mutate: updateProgress } = useUpdateProgress();
  const { data: notes } = useLearningNotes(courseId || "", videos[currentVideoIndex]?.id);
  const { mutate: saveNote, isPending: savingNote } = useSaveLearningNote();
  const { mutate: deleteNote } = useDeleteLearningNote();

  const currentVideo = videos[currentVideoIndex];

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

  if (!courseData) {
    return (
      <SidebarLayout>
        <div className="p-6 text-center py-20">
          <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-xl font-semibold mb-2">Course not found</h2>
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

          {/* Video Player */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="aspect-video w-full bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${currentVideo?.youtube_video_id}?rel=0&modestbranding=1`}
                title={currentVideo?.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            {/* Video Controls */}
            <div className="p-4 border-b bg-card">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-semibold text-lg">{currentVideo?.title}</h2>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    {currentVideo?.duration}
                  </div>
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

            {/* Notes Section */}
            <div className="flex-1 overflow-hidden flex flex-col bg-muted/30">
              <div className="p-4 border-b">
                <h3 className="font-semibold flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Notes for this video
                </h3>
              </div>

              {user ? (
                <div className="flex-1 flex flex-col overflow-hidden p-4 gap-4">
                  {/* Note Input */}
                  <div className="space-y-2">
                    <Textarea
                      ref={notesRef}
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder="Write your notes here... Press Cmd/Ctrl + Enter to save"
                      className="min-h-[100px] resize-none"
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
                        className={`w-full text-left p-3 rounded-lg mb-1 flex items-start gap-3 transition-colors ${
                          isCurrent
                            ? "bg-primary/10 border border-primary/20"
                            : "hover:bg-muted"
                        }`}
                      >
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
                          <p className={`text-sm font-medium line-clamp-2 ${
                            isCurrent ? "text-primary" : ""
                          }`}>
                            {index + 1}. {video.title}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {video.duration}
                          </p>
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
