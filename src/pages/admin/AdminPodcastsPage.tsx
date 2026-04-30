import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Headphones, ArrowLeft, Link as LinkIcon, Loader2, CheckCircle, Youtube, Video } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Podcast {
  id: string;
  title: string;
  description: string | null;
  audio_url: string | null;
  subtitle_text: string | null;
  category: string | null;
  thumbnail_url: string | null;
  duration: string | null;
  language: string | null;
  is_published: boolean;
  created_at: string;
}

interface PodcastEpisode {
  id: string;
  podcast_id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  thumbnail_url: string | null;
  duration: string | null;
  order_index: number;
  created_at: string;
}

interface PlaylistVideo { title: string; description: string; videoId: string; position: number; thumbnailUrl: string; }
interface PlaylistData { title: string; description: string; thumbnailUrl: string; channelTitle: string; itemCount: number; videos: PlaylistVideo[]; }

const podcastFields: FieldConfig[] = [
  { name: "title", label: "Sarlavha", type: "text", required: true },
  { name: "description", label: "Tavsif", type: "textarea" },
  { name: "category", label: "Kategoriya", type: "text", placeholder: "Philosophy, History, Science..." },
  { name: "thumbnail_url", label: "Muqova rasmi URL", type: "text" },
  { name: "subtitle_text", label: "Transkript (ixtiyoriy, butun show uchun)", type: "textarea" },
  { name: "is_published", label: "Nashr etilgan", type: "switch" },
];

const episodeFields: FieldConfig[] = [
  { name: "title", label: "Epizod sarlavhasi", type: "text", required: true },
  { name: "description", label: "Tavsif", type: "textarea" },
  { name: "youtube_video_id", label: "YouTube Video ID", type: "text", required: true, placeholder: "dQw4w9WgXcQ" },
  { name: "thumbnail_url", label: "Muqova rasmi URL", type: "text" },
  { name: "duration", label: "Davomiyligi", type: "text", placeholder: "12:30" },
  { name: "order_index", label: "Tartib", type: "number" },
];

export default function AdminPodcastsPage() {
  const [selected, setSelected] = useState<Podcast | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [playlistUrl, setPlaylistUrl] = useState("");
  const [loadingPlaylist, setLoadingPlaylist] = useState(false);
  const [playlistData, setPlaylistData] = useState<PlaylistData | null>(null);
  const [importCategory, setImportCategory] = useState("");
  const [importing, setImporting] = useState(false);

  const queryClient = useQueryClient();
  const { items: podcasts, create, update, remove } = useAdminCrud<Podcast>("podcasts");
  const { items: allEpisodes, create: createEp, update: updateEp, remove: removeEp } = useAdminCrud<PodcastEpisode>("podcast_episodes");

  const episodes = allEpisodes.data?.filter(e => e.podcast_id === selected?.id) || [];

  const podcastColumns = [
    { key: "title" as const, label: "Sarlavha" },
    { key: "category" as const, label: "Kategoriya", render: (i: Podcast) => i.category ? <Badge variant="outline">{i.category}</Badge> : "-" },
    { key: "is_published" as const, label: "Holati", render: (i: Podcast) => <Badge variant={i.is_published ? "default" : "secondary"}>{i.is_published ? "Faol" : "Nofaol"}</Badge> },
  ];

  const episodeColumns = [
    { key: "order_index" as const, label: "#" },
    { key: "title" as const, label: "Epizod" },
    { key: "youtube_video_id" as const, label: "YouTube ID" },
    { key: "duration" as const, label: "Davomiyligi" },
  ];

  const fetchPlaylist = async () => {
    if (!playlistUrl.trim()) return toast.error("Pleylist URL manzilini kiriting");
    setLoadingPlaylist(true);
    setPlaylistData(null);
    try {
      const { data, error } = await supabase.functions.invoke("youtube-playlist", { body: { playlistUrl } });
      if (error) throw error;
      if (data.error) throw new Error(data.error);
      setPlaylistData(data);
      toast.success(`${data.itemCount} ta epizod topildi`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Pleylistni olishda xatolik");
    } finally {
      setLoadingPlaylist(false);
    }
  };

  const importPlaylist = async () => {
    if (!playlistData) return;
    setImporting(true);
    try {
      const { data: podcastRow, error: podcastErr } = await supabase
        .from("podcasts")
        .insert({
          title: playlistData.title,
          description: playlistData.description || null,
          category: importCategory || null,
          thumbnail_url: playlistData.thumbnailUrl || null,
          is_published: true,
          language: "en",
        })
        .select()
        .single();
      if (podcastErr) throw podcastErr;

      const rows = playlistData.videos.map((v, i) => ({
        podcast_id: podcastRow.id,
        title: v.title,
        description: v.description || null,
        youtube_video_id: v.videoId,
        thumbnail_url: v.thumbnailUrl || null,
        order_index: i + 1,
      }));
      const { error: epErr } = await supabase.from("podcast_episodes").insert(rows);
      if (epErr) throw epErr;

      toast.success(`"${playlistData.title}" import qilindi (${rows.length} ta epizod)`);
      setImportOpen(false);
      setPlaylistUrl("");
      setPlaylistData(null);
      setImportCategory("");
      queryClient.invalidateQueries({ queryKey: ["podcasts"] });
      queryClient.invalidateQueries({ queryKey: ["podcast_episodes"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import xatosi");
    } finally {
      setImporting(false);
    }
  };

  if (selected) {
    return (
      <AdminLayout title="Podkast — epizodlar">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => setSelected(null)}>
              <ArrowLeft className="h-4 w-4 mr-2" /> Barcha podkastlar
            </Button>
            <div>
              <h3 className="text-lg font-semibold">{selected.title}</h3>
              <p className="text-sm text-muted-foreground">YouTube epizodlarini boshqaring</p>
            </div>
          </div>
          <AdminCrudTable
            title="Epizod"
            items={episodes.sort((a, b) => a.order_index - b.order_index)}
            isLoading={allEpisodes.isLoading}
            columns={episodeColumns}
            fields={episodeFields}
            onCreate={(d) => createEp.mutate({ ...d, podcast_id: selected.id })}
            onUpdate={(d) => updateEp.mutate(d)}
            onDelete={(id) => removeEp.mutate(id)}
            isCreating={createEp.isPending}
            isUpdating={updateEp.isPending}
            isDeleting={removeEp.isPending}
          />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Podkastlar">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2"><Headphones className="h-5 w-5" /> Podkastlar (YouTube playlistlar)</div>
              <Dialog open={importOpen} onOpenChange={setImportOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2"><Youtube className="h-4 w-4" /> YouTube'dan import</Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Youtube className="h-5 w-5 text-red-500" /> YouTube playlistdan import</DialogTitle>
                    <DialogDescription>Podkast playlist URL manzilini joylashtiring — barcha epizodlar avtomatik yuklanadi.</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <Label>Playlist URL</Label>
                        <Input placeholder="https://www.youtube.com/playlist?list=..." value={playlistUrl} onChange={(e) => setPlaylistUrl(e.target.value)} disabled={loadingPlaylist} />
                      </div>
                      <div className="flex items-end">
                        <Button onClick={fetchPlaylist} disabled={loadingPlaylist || !playlistUrl.trim()}>
                          {loadingPlaylist ? <Loader2 className="h-4 w-4 animate-spin" /> : <LinkIcon className="h-4 w-4" />}
                          <span className="ml-2">Olish</span>
                        </Button>
                      </div>
                    </div>
                    {playlistData && (
                      <div className="space-y-4 border rounded-lg p-4 bg-muted/30">
                        <div className="flex gap-4">
                          {playlistData.thumbnailUrl && <img src={playlistData.thumbnailUrl} alt="" className="w-32 h-20 object-cover rounded" />}
                          <div className="flex-1">
                            <h4 className="font-semibold">{playlistData.title}</h4>
                            <p className="text-sm text-muted-foreground">by {playlistData.channelTitle}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="secondary"><Video className="h-3 w-3 mr-1" />{playlistData.itemCount} epizod</Badge>
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            </div>
                          </div>
                        </div>
                        <div>
                          <Label>Kategoriya (ixtiyoriy)</Label>
                          <Input placeholder="Philosophy, History, Science..." value={importCategory} onChange={(e) => setImportCategory(e.target.value)} />
                        </div>
                      </div>
                    )}
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setImportOpen(false)}>Bekor qilish</Button>
                    <Button onClick={importPlaylist} disabled={!playlistData || importing}>
                      {importing ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Import qilinmoqda...</> : "Import qilish"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardTitle>
          </CardHeader>
        </Card>

        <AdminCrudTable
          title="Podkast"
          items={podcasts.data}
          isLoading={podcasts.isLoading}
          columns={[
            ...podcastColumns,
            { key: "actions" as any, label: "Epizodlar", render: (item: Podcast) => (
              <Button variant="outline" size="sm" onClick={() => setSelected(item)}>Boshqarish</Button>
            )},
          ]}
          fields={podcastFields}
          onCreate={(d) => create.mutate({ ...d, is_published: d.is_published ?? true, language: "en" })}
          onUpdate={(d) => update.mutate(d)}
          onDelete={(id) => remove.mutate(id)}
          isCreating={create.isPending}
          isUpdating={update.isPending}
          isDeleting={remove.isPending}
        />
      </div>
    </AdminLayout>
  );
}
