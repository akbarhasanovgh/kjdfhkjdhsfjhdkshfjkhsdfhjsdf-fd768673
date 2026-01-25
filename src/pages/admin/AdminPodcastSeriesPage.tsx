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
import { Video, Headphones, ArrowLeft, Link, Loader2, CheckCircle, Youtube } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PODCAST_CATEGORIES } from "@/hooks/usePodcastSeries";

interface PodcastSeries {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  channel_title: string | null;
  category: string;
  created_at: string;
}

interface PodcastEpisode {
  id: string;
  series_id: string;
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

const CATEGORY_OPTIONS = PODCAST_CATEGORIES.map(cat => ({ value: cat, label: cat }));

const seriesFields: FieldConfig[] = [
  { name: "title", label: "Series Title", type: "text", required: true, placeholder: "Tech Talk Podcast" },
  { name: "description", label: "Description", type: "textarea", placeholder: "Series description..." },
  { 
    name: "category", 
    label: "Category", 
    type: "select",
    required: true,
    options: CATEGORY_OPTIONS
  },
  { name: "channel_title", label: "Channel/Host", type: "text", placeholder: "John Doe" },
  { name: "thumbnail_url", label: "Thumbnail URL", type: "text", placeholder: "https://..." },
];

export default function AdminPodcastSeriesPage() {
  const [selectedSeries, setSelectedSeries] = useState<PodcastSeries | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [playlistUrl, setPlaylistUrl] = useState("");
  const [isLoadingPlaylist, setIsLoadingPlaylist] = useState(false);
  const [playlistData, setPlaylistData] = useState<PlaylistData | null>(null);
  const [importCategory, setImportCategory] = useState("Other");
  const [isImporting, setIsImporting] = useState(false);

  const queryClient = useQueryClient();
  const { items: seriesList, create: createSeries, update: updateSeries, remove: removeSeries } = useAdminCrud<PodcastSeries>("podcast_series");
  const { items: allEpisodes, create: createEpisode, update: updateEpisode, remove: removeEpisode } = useAdminCrud<PodcastEpisode>("podcast_episodes");

  const seriesEpisodes = allEpisodes.data?.filter(e => e.series_id === selectedSeries?.id) || [];

  const seriesColumns = [
    { key: "title" as const, label: "Title" },
    { 
      key: "category" as const, 
      label: "Category",
      render: (item: PodcastSeries) => <Badge variant="outline">{item.category}</Badge>
    },
    { key: "channel_title" as const, label: "Channel/Host" },
  ];

  const episodeFields: FieldConfig[] = [
    { name: "title", label: "Episode Title", type: "text", required: true, placeholder: "Episode 1: Introduction" },
    { name: "description", label: "Description", type: "textarea", placeholder: "Episode description..." },
    { name: "youtube_video_id", label: "YouTube Video ID", type: "text", required: true, placeholder: "dQw4w9WgXcQ" },
    { name: "duration", label: "Duration", type: "text", placeholder: "45:30" },
    { name: "order_index", label: "Order", type: "number", placeholder: "1" },
  ];

  const episodeColumns = [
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
      toast.success(`Found ${data.itemCount} episodes in playlist`);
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
      // Create the podcast series
      const { data: seriesData, error: seriesError } = await supabase
        .from("podcast_series")
        .insert({
          title: playlistData.title,
          description: playlistData.description || null,
          category: importCategory,
          channel_title: playlistData.channelTitle,
          thumbnail_url: playlistData.thumbnailUrl || null,
        })
        .select()
        .single();

      if (seriesError) throw seriesError;

      // Create all episodes
      const episodesToInsert = playlistData.videos.map((video, index) => ({
        series_id: seriesData.id,
        title: video.title,
        description: video.description || null,
        youtube_video_id: video.videoId,
        order_index: index + 1,
      }));

      const { error: episodesError } = await supabase
        .from("podcast_episodes")
        .insert(episodesToInsert);

      if (episodesError) throw episodesError;

      toast.success(`Successfully imported "${playlistData.title}" with ${playlistData.videos.length} episodes`);
      
      // Reset and close
      setImportDialogOpen(false);
      setPlaylistUrl("");
      setPlaylistData(null);
      queryClient.invalidateQueries({ queryKey: ["podcast_series"] });
      queryClient.invalidateQueries({ queryKey: ["podcast_episodes"] });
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
    setImportCategory("Other");
  };

  if (selectedSeries) {
    return (
      <AdminLayout title="Podcast Series - Manage Episodes">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => setSelectedSeries(null)}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Series
            </Button>
            <div>
              <h3 className="text-lg font-semibold">{selectedSeries.title}</h3>
              <p className="text-sm text-muted-foreground">Manage episodes for this podcast series</p>
            </div>
          </div>

          <AdminCrudTable
            title="Episode"
            items={seriesEpisodes.sort((a, b) => a.order_index - b.order_index)}
            isLoading={allEpisodes.isLoading}
            columns={episodeColumns}
            fields={episodeFields}
            onCreate={(data) => createEpisode.mutate({ ...data, series_id: selectedSeries.id })}
            onUpdate={(data) => updateEpisode.mutate(data)}
            onDelete={(id) => removeEpisode.mutate(id)}
            isCreating={createEpisode.isPending}
            isUpdating={updateEpisode.isPending}
            isDeleting={removeEpisode.isPending}
          />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Podcast Series Management">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Headphones className="h-5 w-5" />
                Podcast Series
              </div>
              <Dialog open={importDialogOpen} onOpenChange={(open) => {
                setImportDialogOpen(open);
                if (!open) resetImportDialog();
              }}>
                <DialogTrigger asChild>
                  <Button className="gap-2">
                    <Youtube className="h-4 w-4" />
                    Import from YouTube
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <Youtube className="h-5 w-5 text-red-500" />
                      Import YouTube Playlist as Podcast
                    </DialogTitle>
                    <DialogDescription>
                      Paste a YouTube playlist URL to automatically import all videos as podcast episodes.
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
                            <Loader2 className="h-4 w-4 animate-spin" />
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
                                <Video className="h-3 w-3 mr-1" />
                                {playlistData.itemCount} episodes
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

                        <div className="max-h-40 overflow-y-auto border rounded p-2 bg-background">
                          <p className="text-xs text-muted-foreground mb-2">Episodes to import:</p>
                          {playlistData.videos.slice(0, 10).map((video, i) => (
                            <div key={video.videoId} className="text-sm py-1 border-b last:border-0">
                              {i + 1}. {video.title}
                            </div>
                          ))}
                          {playlistData.videos.length > 10 && (
                            <p className="text-xs text-muted-foreground pt-2">
                              ...and {playlistData.videos.length - 10} more episodes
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
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Importing...
                        </>
                      ) : (
                        <>Import Podcast</>
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <p>Import YouTube playlists as podcast series. Click "Import from YouTube" to add a playlist automatically, or add series manually below.</p>
          </CardContent>
        </Card>

        <AdminCrudTable
          title="Series"
          items={seriesList.data}
          isLoading={seriesList.isLoading}
          columns={[
            ...seriesColumns,
            {
              key: "id" as const,
              label: "Episodes",
              render: (item: PodcastSeries) => (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedSeries(item);
                  }}
                >
                  Manage Episodes
                </Button>
              ),
            },
          ]}
          fields={seriesFields}
          onCreate={(data) => createSeries.mutate(data)}
          onUpdate={(data) => updateSeries.mutate(data)}
          onDelete={(id) => removeSeries.mutate(id)}
          isCreating={createSeries.isPending}
          isUpdating={updateSeries.isPending}
          isDeleting={removeSeries.isPending}
        />
      </div>
    </AdminLayout>
  );
}
