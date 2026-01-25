import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion } from "framer-motion";
import { 
  ArrowLeft, Headphones, Play, Pause, CheckCircle, Clock,
  FileText, Save, Trash2, Loader2, BookOpen
} from "lucide-react";
import { 
  usePodcastSeriesDetail, 
  usePodcastNotes, 
  useSavePodcastNote,
  useDeletePodcastNote,
  PodcastEpisode 
} from "@/hooks/usePodcastSeries";
import { useSyncNoteToNotebook } from "@/hooks/useSyncNotesToNotebook";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function PodcastPlayerPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { data, isLoading } = usePodcastSeriesDetail(id || "");
  const [currentEpisode, setCurrentEpisode] = useState<PodcastEpisode | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const playerRef = useRef<HTMLIFrameElement>(null);
  
  const { data: notes, isLoading: notesLoading } = usePodcastNotes(id || "", currentEpisode?.id);
  const saveNote = useSavePodcastNote();
  const deleteNote = useDeletePodcastNote();
  const syncToNotebook = useSyncNoteToNotebook();

  // Set first episode as current when data loads
  useEffect(() => {
    if (data?.episodes && data.episodes.length > 0 && !currentEpisode) {
      setCurrentEpisode(data.episodes[0]);
    }
  }, [data, currentEpisode]);

  const handleSaveNote = useCallback(() => {
    if (!noteContent.trim() || !id) return;
    
    saveNote.mutate({
      seriesId: id,
      episodeId: currentEpisode?.id,
      content: noteContent,
    }, {
      onSuccess: () => {
        setNoteContent("");
        toast.success("Note saved!");
      },
      onError: () => {
        toast.error("Failed to save note");
      }
    });
  }, [noteContent, id, currentEpisode, saveNote]);

  const handleSaveToNotebook = useCallback((noteContent: string) => {
    if (!data?.series) return;
    
    const sourceName = currentEpisode 
      ? `${data.series.title} - ${currentEpisode.title}`
      : data.series.title;
    
    syncToNotebook.mutate({
      type: "podcast",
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
  }, [data, currentEpisode, syncToNotebook]);

  const handleDeleteNote = (noteId: string) => {
    if (!id) return;
    deleteNote.mutate({ id: noteId, seriesId: id }, {
      onSuccess: () => toast.success("Note deleted"),
      onError: () => toast.error("Failed to delete note"),
    });
  };

  if (isLoading) {
    return (
      <SidebarLayout>
        <div className="flex items-center justify-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </SidebarLayout>
    );
  }

  if (!data) {
    return (
      <SidebarLayout>
        <div className="p-6 text-center">
          <Headphones className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-xl font-semibold mb-2">Podcast not found</h2>
          <Button asChild>
            <Link to="/podcasts">Back to Podcasts</Link>
          </Button>
        </div>
      </SidebarLayout>
    );
  }

  const { series, episodes } = data;

  return (
    <SidebarLayout>
      <div className="p-4 lg:p-6 max-w-7xl mx-auto">
        {/* Back Button */}
        <Link to="/podcasts" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-4 w-4" />
          Back to Podcasts
        </Link>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Player Area */}
          <div className="lg:col-span-2 space-y-4">
            {/* Video Player */}
            <Card className="overflow-hidden">
              <div className="aspect-video bg-black">
                {currentEpisode ? (
                  <iframe
                    ref={playerRef}
                    src={`https://www.youtube.com/embed/${currentEpisode.youtube_video_id}?enablejsapi=1`}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Headphones className="h-16 w-16 text-muted-foreground" />
                  </div>
                )}
              </div>
              <CardContent className="p-4">
                <h2 className="text-xl font-bold mb-2">
                  {currentEpisode?.title || series.title}
                </h2>
                <div className="flex items-center gap-2 mb-3">
                  <Badge variant="outline">{series.category}</Badge>
                  {series.channel_title && (
                    <span className="text-sm text-muted-foreground">
                      by {series.channel_title}
                    </span>
                  )}
                </div>
                {currentEpisode?.description && (
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {currentEpisode.description}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Notes Section */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileText className="h-5 w-5" />
                  Your Notes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {user ? (
                  <>
                    <div className="space-y-2">
                      <Textarea
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        placeholder="Take notes while watching..."
                        className="min-h-[100px] resize-none"
                      />
                      <Button 
                        onClick={handleSaveNote}
                        disabled={!noteContent.trim() || saveNote.isPending}
                        size="sm"
                        className="gap-2"
                      >
                        {saveNote.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        Save Note
                      </Button>
                    </div>
                    
                    {/* Existing Notes */}
                    {notes && notes.length > 0 && (
                      <div className="space-y-2 border-t pt-4">
                        <h4 className="text-sm font-medium text-muted-foreground">Saved Notes</h4>
                        {notes.map((note) => (
                          <div 
                            key={note.id} 
                            className="p-3 bg-muted/50 rounded-lg group relative"
                          >
                            <p className="text-sm whitespace-pre-wrap pr-16">{note.content}</p>
                            <span className="text-xs text-muted-foreground mt-1 block">
                              {new Date(note.created_at).toLocaleDateString()}
                            </span>
                            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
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
                                  <BookOpen className="h-3 w-3" />
                                )}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => handleDeleteNote(note.id)}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Sign in to take notes
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Episode List Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Episodes ({episodes.length})</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[60vh]">
                  <div className="p-2 space-y-1">
                    {episodes.map((episode, index) => (
                      <motion.button
                        key={episode.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03 }}
                        onClick={() => setCurrentEpisode(episode)}
                        className={cn(
                          "w-full p-3 rounded-lg text-left transition-all hover:bg-muted/50",
                          currentEpisode?.id === episode.id && "bg-primary/10 border border-primary/20"
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <div className={cn(
                            "w-8 h-8 rounded flex items-center justify-center shrink-0 text-sm font-medium",
                            currentEpisode?.id === episode.id 
                              ? "bg-primary text-primary-foreground" 
                              : "bg-muted"
                          )}>
                            {currentEpisode?.id === episode.id ? (
                              <Play className="h-4 w-4 fill-current" />
                            ) : (
                              index + 1
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={cn(
                              "text-sm font-medium line-clamp-2",
                              currentEpisode?.id === episode.id && "text-primary"
                            )}>
                              {episode.title}
                            </p>
                            {episode.duration && (
                              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {episode.duration}
                              </p>
                            )}
                          </div>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
