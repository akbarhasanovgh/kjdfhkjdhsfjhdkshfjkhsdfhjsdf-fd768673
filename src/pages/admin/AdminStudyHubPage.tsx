import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";

import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, BookOpen, CheckCircle, Link, SpinnerGap, VideoCamera, YoutubeLogo } from "@phosphor-icons/react";

interface LearningCourse {
  id: string;
  title: string;
  description: string | null;
  category: string;
  level: string | null;
  instructor: string | null;
  thumbnail_url: string | null;
  total_duration: string | null;
  is_featured: boolean | null;
  has_code_compiler: boolean | null;
  has_ai_helper: boolean | null;
  video_max_height_vh: number | null;
  video_max_height_with_tools_vh: number | null;
  created_at: string;
}

interface LearningVideo {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  duration: string | null;
  order_index: number;
  created_at: string;
}

interface PlaylistVideo {
  title: string;
  description: string;
  videoId: string;
  position: number;
  thumbnailUrl: string;
}

interface PlaylistData {
  title: string;
  description: string;
  thumbnailUrl: string;
  channelTitle: string;
  itemCount: number;
  videos: PlaylistVideo[];
}

const CATEGORY_OPTIONS = [
  { value: "Computer Science", label: "Computer Science" },
  { value: "Math", label: "Math" },
  { value: "Languages", label: "Languages" },
  { value: "Chemistry", label: "Chemistry" },
  { value: "Law", label: "Law" },
  { value: "Economics and Finance", label: "Economics and Finance" },
  { value: "Filmmaking", label: "Filmmaking" },
  { value: "Politics", label: "Politics" },
  { value: "Engineering", label: "Engineering" },
  { value: "Humanitarian", label: "Humanitarian" },
  { value: "Art", label: "Art" },
  { value: "Science", label: "Science" },
  { value: "Biology", label: "Biology" },
  { value: "SAT Prep", label: "SAT Prep" },
  { value: "AP Prep", label: "AP Prep" },
  { value: "IELTS Prep", label: "IELTS Prep" },
  { value: "TOEFL Prep", label: "TOEFL Prep" },
  { value: "Essay Writing", label: "Essay Writing" },
  { value: "Other", label: "Other" },
];

const courseFields: FieldConfig[] = [
  { name: "title", label: "Course Title", type: "text", required: true, placeholder: "Introduction to Calculus" },
  { name: "description", label: "Description", type: "textarea", placeholder: "Course description..." },
  { 
    name: "category", 
    label: "Category", 
    type: "select",
    required: true,
    options: CATEGORY_OPTIONS
  },
  { 
    name: "level", 
    label: "Level", 
    type: "select",
    options: [
      { value: "beginner", label: "Beginner" },
      { value: "intermediate", label: "Intermediate" },
      { value: "advanced", label: "Advanced" },
    ]
  },
  { name: "instructor", label: "Instructor", type: "text", placeholder: "John Doe" },
  { name: "thumbnail_url", label: "Thumbnail URL", type: "text", placeholder: "https://..." },
  { name: "total_duration", label: "Total Duration", type: "text", placeholder: "10 hours" },
  { name: "is_featured", label: "Featured Course", type: "switch" },
  { name: "has_code_compiler", label: "Enable Code Compiler", type: "switch" },
  { name: "has_ai_helper", label: "Enable AI Helper", type: "switch" },
  { 
    name: "video_max_height_vh", 
    label: "VideoCamera Size (Standard)", 
    type: "slider",
    min: 20,
    max: 80,
    step: 5,
    defaultValue: 50,
    description: "VideoCamera height % for courses without tools"
  },
  { 
    name: "video_max_height_with_tools_vh", 
    label: "VideoCamera Size (With Tools)", 
    type: "slider",
    min: 20,
    max: 60,
    step: 5,
    defaultValue: 35,
    description: "VideoCamera height % when AI Helper or Code Compiler is enabled"
  },
];

const LEVEL_OPTIONS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export default function AdminStudyHubPage() {
  const [selectedCourse, setSelectedCourse] = useState<LearningCourse | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [playlistUrl, setPlaylistUrl] = useState("");
  const [isLoadingPlaylist, setIsLoadingPlaylist] = useState(false);
  const [playlistData, setPlaylistData] = useState<PlaylistData | null>(null);
  const [importCategory, setImportCategory] = useState("Math");
  const [importLevel, setImportLevel] = useState("beginner");
  const [isImporting, setIsImporting] = useState(false);

  const queryClient = useQueryClient();
  const { items: courses, create: createCourse, update: updateCourse, remove: removeCourse } = useAdminCrud<LearningCourse>("learning_courses");
  const { items: allVideos, create: createVideo, update: updateVideo, remove: removeVideo } = useAdminCrud<LearningVideo>("learning_videos");

  const courseVideos = allVideos.data?.filter(v => v.course_id === selectedCourse?.id) || [];

  const courseColumns = [
    { key: "title" as const, label: "Title" },
    { 
      key: "category" as const, 
      label: "Category",
      render: (item: LearningCourse) => <Badge variant="outline">{item.category}</Badge>
    },
    { 
      key: "level" as const, 
      label: "Level",
      render: (item: LearningCourse) => item.level ? <Badge variant="secondary" className="capitalize">{item.level}</Badge> : "-"
    },
    { key: "instructor" as const, label: "Instructor" },
    { 
      key: "is_featured" as const, 
      label: "Featured",
      render: (item: LearningCourse) => item.is_featured ? <Badge>Featured</Badge> : "-"
    },
  ];

  const videoFields: FieldConfig[] = [
    { name: "title", label: "VideoCamera Title", type: "text", required: true, placeholder: "Lesson 1: Introduction" },
    { name: "description", label: "Description", type: "textarea", placeholder: "VideoCamera description..." },
    { name: "youtube_video_id", label: "YouTube VideoCamera ID", type: "text", required: true, placeholder: "dQw4w9WgXcQ" },
    { name: "duration", label: "Duration", type: "text", placeholder: "15:30" },
    { name: "order_index", label: "Order", type: "number", placeholder: "1" },
  ];

  const videoColumns = [
    { key: "order_index" as const, label: "#" },
    { key: "title" as const, label: "Title" },
    { key: "youtube_video_id" as const, label: "YouTube ID" },
    { key: "duration" as const, label: "Duration" },
  ];

  const handleFetchPlaylist = async () => {
    if (!playlistUrl.trim()) {
      toast.error("Please enter a playlist URL");
      return;
    }

    setIsLoadingPlaylist(true);
    setPlaylistData(null);

    try {
      const { data, error } = await supabase.functions.invoke("youtube-playlist", {
        body: { playlistUrl },
      });

      if (error) throw error;
      if (data.error) throw new Error(data.error);

      setPlaylistData(data);
      toast.success(`Found ${data.itemCount} videos in playlist`);
    } catch (error) {
      console.error("Error fetching playlist:", error);
      toast.error(error instanceof Error ? error.message : "Failed to fetch playlist");
    } finally {
      setIsLoadingPlaylist(false);
    }
  };

  const handleImportPlaylist = async () => {
    if (!playlistData) return;

    setIsImporting(true);

    try {
      // Create the course
      const { data: courseData, error: courseError } = await supabase
        .from("learning_courses")
        .insert({
          title: playlistData.title,
          description: playlistData.description || null,
          category: importCategory,
          level: importLevel,
          instructor: playlistData.channelTitle,
          thumbnail_url: playlistData.thumbnailUrl || null,
          is_featured: false,
        })
        .select()
        .single();

      if (courseError) throw courseError;

      // Create all videos
      const videosToInsert = playlistData.videos.map((video, index) => ({
        course_id: courseData.id,
        title: video.title,
        description: video.description || null,
        youtube_video_id: video.videoId,
        order_index: index + 1,
      }));

      const { error: videosError } = await supabase
        .from("learning_videos")
        .insert(videosToInsert);

      if (videosError) throw videosError;

      toast.success(`Successfully imported "${playlistData.title}" with ${playlistData.videos.length} videos`);
      
      // Reset and close
      setImportDialogOpen(false);
      setPlaylistUrl("");
      setPlaylistData(null);
      queryClient.invalidateQueries({ queryKey: ["learning_courses"] });
      queryClient.invalidateQueries({ queryKey: ["learning_videos"] });
    } catch (error) {
      console.error("Error importing playlist:", error);
      toast.error(error instanceof Error ? error.message : "Failed to import playlist");
    } finally {
      setIsImporting(false);
    }
  };

  const resetImportDialog = () => {
    setPlaylistUrl("");
    setPlaylistData(null);
    setImportCategory("Math");
    setImportLevel("beginner");
  };

  if (selectedCourse) {
    return (
      <AdminLayout title="Study Hub - Manage Videos">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => setSelectedCourse(null)}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Courses
            </Button>
            <div>
              <h3 className="text-lg font-semibold">{selectedCourse.title}</h3>
              <p className="text-sm text-muted-foreground">Manage playlist videos for this course</p>
            </div>
          </div>

          <AdminCrudTable
            title="VideoCamera"
            items={courseVideos.sort((a, b) => a.order_index - b.order_index)}
            isLoading={allVideos.isLoading}
            columns={videoColumns}
            fields={videoFields}
            onCreate={(data) => createVideo.mutate({ ...data, course_id: selectedCourse.id })}
            onUpdate={(data) => updateVideo.mutate(data)}
            onDelete={(id) => removeVideo.mutate(id)}
            isCreating={createVideo.isPending}
            isUpdating={updateVideo.isPending}
            isDeleting={removeVideo.isPending}
          />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Study Hub Management">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Learning Courses
              </div>
              <Dialog open={importDialogOpen} onOpenChange={(open) => {
                setImportDialogOpen(open);
                if (!open) resetImportDialog();
              }}>
                <DialogTrigger asChild>
                  <Button className="gap-2">
                    <YoutubeLogo className="h-4 w-4" />
                    Import from YouTube
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <YoutubeLogo className="h-5 w-5 text-red-500" />
                      Import YouTube Playlist
                    </DialogTitle>
                    <DialogDescription>
                      Paste a YouTube playlist URL to automatically import all videos as a course.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4 py-4">
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <Label htmlFor="playlist-url">Playlist URL</Label>
                        <Input
                          id="playlist-url"
                          placeholder="https://www.youtube.com/playlist?list=..."
                          value={playlistUrl}
                          onChange={(e) => setPlaylistUrl(e.target.value)}
                          disabled={isLoadingPlaylist}
                        />
                      </div>
                      <div className="flex items-end">
                        <Button onClick={handleFetchPlaylist} disabled={isLoadingPlaylist || !playlistUrl.trim()}>
                          {isLoadingPlaylist ? (
                            <SpinnerGap className="h-4 w-4 animate-spin" />
                          ) : (
                            <Link className="h-4 w-4" />
                          )}
                          <span className="ml-2">Fetch</span>
                        </Button>
                      </div>
                    </div>

                    {playlistData && (
                      <div className="space-y-4 border rounded-lg p-4 bg-muted/30">
                        <div className="flex gap-4">
                          {playlistData.thumbnailUrl && (
                            <img 
                              src={playlistData.thumbnailUrl} 
                              alt={playlistData.title}
                              className="w-32 h-20 object-cover rounded"
                            />
                          )}
                          <div className="flex-1">
                            <h4 className="font-semibold">{playlistData.title}</h4>
                            <p className="text-sm text-muted-foreground">by {playlistData.channelTitle}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="secondary">
                                <VideoCamera className="h-3 w-3 mr-1" />
                                {playlistData.itemCount} videos
                              </Badge>
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            </div>
                          </div>
                        </div>

                        {playlistData.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {playlistData.description}
                          </p>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Category</Label>
                            <Select value={importCategory} onValueChange={setImportCategory}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {CATEGORY_OPTIONS.map(opt => (
                                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label>Level</Label>
                            <Select value={importLevel} onValueChange={setImportLevel}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {LEVEL_OPTIONS.map(opt => (
                                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="max-h-40 overflow-y-auto border rounded p-2 bg-background">
                          <p className="text-xs text-muted-foreground mb-2">Videos to import:</p>
                          {playlistData.videos.slice(0, 10).map((video, i) => (
                            <div key={video.videoId} className="text-sm py-1 border-b last:border-0">
                              {i + 1}. {video.title}
                            </div>
                          ))}
                          {playlistData.videos.length > 10 && (
                            <p className="text-xs text-muted-foreground pt-2">
                              ...and {playlistData.videos.length - 10} more videos
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <DialogFooter>
                    <Button variant="outline" onClick={() => setImportDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleImportPlaylist} 
                      disabled={!playlistData || isImporting}
                    >
                      {isImporting ? (
                        <>
                          <SpinnerGap className="h-4 w-4 animate-spin mr-2" />
                          Importing...
                        </>
                      ) : (
                        <>Import Course</>
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <p>Create YouTube playlists as courses. Click "Import from YouTube" to add a playlist automatically, or add courses manually below.</p>
          </CardContent>
        </Card>

        <AdminCrudTable
          title="Course"
          items={courses.data}
          isLoading={courses.isLoading}
          columns={[
            ...courseColumns,
            {
              key: "videos" as const,
              label: "Videos",
              render: (item: LearningCourse) => {
                const count = allVideos.data?.filter(v => v.course_id === item.id).length || 0;
                return (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCourse(item);
                    }}
                  >
                    <VideoCamera className="h-3 w-3 mr-1" />
                    {count} videos
                  </Button>
                );
              }
            }
          ]}
          fields={courseFields}
          onCreate={(data) => createCourse.mutate(data)}
          onUpdate={(data) => updateCourse.mutate(data)}
          onDelete={(id) => removeCourse.mutate(id)}
          isCreating={createCourse.isPending}
          isUpdating={updateCourse.isPending}
          isDeleting={removeCourse.isPending}
        />
      </div>
    </AdminLayout>
  );
}
