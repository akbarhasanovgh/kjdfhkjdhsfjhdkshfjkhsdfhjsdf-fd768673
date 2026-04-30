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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Film, ArrowLeft, Link as LinkIcon, Loader2, CheckCircle, Youtube, Video } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface CinemaCollection {
  id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  subtitle_text: string | null;
  category: string | null;
  thumbnail_url: string | null;
  duration: string | null;
  level: string | null;
  is_published: boolean;
  created_at: string;
}

interface CinemaVideo {
  id: string;
  cinema_id: string;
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

const collectionFields: FieldConfig[] = [
  { name: "title", label: "Sarlavha", type: "text", required: true },
  { name: "description", label: "Tavsif", type: "textarea" },
  { name: "category", label: "Kategoriya", type: "text", placeholder: "Drama, Comedy, Documentary..." },
  { name: "level", label: "Daraja", type: "select", options: [
    { value: "beginner", label: "Boshlang'ich" },
    { value: "intermediate", label: "O'rta" },
    { value: "advanced", label: "Yuqori" },
  ]},
  { name: "thumbnail_url", label: "Muqova rasmi URL", type: "text" },
  { name: "subtitle_text", label: "Transkript (ixtiyoriy)", type: "textarea" },
  { name: "is_published", label: "Nashr etilgan", type: "switch" },
];

const videoFields: FieldConfig[] = [
  { name: "title", label: "Sarlavha", type: "text", required: true },
  { name: "description", label: "Tavsif", type: "textarea" },
  { name: "youtube_video_id", label: "YouTube Video ID", type: "text", required: true, placeholder: "dQw4w9WgXcQ" },
  { name: "thumbnail_url", label: "Muqova rasmi URL", type: "text" },
  { name: "duration", label: "Davomiyligi", type: "text", placeholder: "5:42" },
  { name: "order_index", label: "Tartib", type: "number" },
];

export default function AdminCinemaPage() {
  const [selected, setSelected] = useState<CinemaCollection | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [playlistUrl, setPlaylistUrl] = useState("");
  const [loadingPlaylist, setLoadingPlaylist] = useState(false);
  const [playlistData, setPlaylistData] = useState<PlaylistData | null>(null);
  const [importCategory, setImportCategory] = useState("");
  const [importLevel, setImportLevel] = useState("intermediate");
  const [importing, setImporting] = useState(false);

  const queryClient = useQueryClient();
  const { items: collections, create, update, remove } = useAdminCrud<CinemaCollection>("cinema_clips");
  const { items: allVideos, create: createV, update: updateV, remove: removeV } = useAdminCrud<CinemaVideo>("cinema_videos");

  const videos = allVideos.data?.filter(v => v.cinema_id === selected?.id) || [];

  const collectionColumns = [
    { key: "title" as const, label: "Sarlavha" },
    { key: "category" as const, label: "Kategoriya", render: (i: CinemaCollection) => i.category ? <Badge variant="outline">{i.category}</Badge> : "-" },
    { key: "level" as const, label: "Daraja" },
    { key: "is_published" as const, label: "Holati", render: (i: CinemaCollection) => <Badge variant={i.is_published ? "default" : "secondary"}>{i.is_published ? "Faol" : "Nofaol"}</Badge> },
  ];

  const videoColumns = [
    { key: "order_index" as const, label: "#" },
    { key: "title" as const, label: "Sarlavha" },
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
      toast.success(`${data.itemCount} ta video topildi`);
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
      const firstVideoId = playlistData.videos[0]?.videoId || "";
      const { data: row, error: collErr } = await supabase
        .from("cinema_clips")
        .insert({
          title: playlistData.title,
          description: playlistData.description || null,
          youtube_video_id: firstVideoId, // legacy required field — store first video id
          category: importCategory || null,
          level: importLevel || null,
          thumbnail_url: playlistData.thumbnailUrl || null,
          is_published: true,
        })
        .select()
        .single();
      if (collErr) throw collErr;

      const rows = playlistData.videos.map((v, i) => ({
        cinema_id: row.id,
        title: v.title,
        description: v.description || null,
        youtube_video_id: v.videoId,
        thumbnail_url: v.thumbnailUrl || null,
        order_index: i + 1,
      }));
      const { error: vErr } = await supabase.from("cinema_videos").insert(rows);
      if (vErr) throw vErr;

      toast.success(`"${playlistData.title}" import qilindi (${rows.length} ta video)`);
      setImportOpen(false);
      setPlaylistUrl("");
      setPlaylistData(null);
      setImportCategory("");
      queryClient.invalidateQueries({ queryKey: ["cinema_clips"] });
      queryClient.invalidateQueries({ queryKey: ["cinema_videos"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import xatosi");
    } finally {
      setImporting(false);
    }
  };

  if (selected) {
    return (
      <AdminLayout title="Kino — videolar">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => setSelected(null)}>
              <ArrowLeft className="h-4 w-4 mr-2" /> Barcha kinolar
            </Button>
            <div>
              <h3 className="text-lg font-semibold">{selected.title}</h3>
              <p className="text-sm text-muted-foreground">YouTube videolarni boshqaring</p>
            </div>
          </div>
          <AdminCrudTable
            title="Video"
            items={videos.sort((a, b) => a.order_index - b.order_index)}
            isLoading={allVideos.isLoading}
            columns={videoColumns}
            fields={videoFields}
            onCreate={(d) => createV.mutate({ ...d, cinema_id: selected.id })}
            onUpdate={(d) => updateV.mutate(d)}
            onDelete={(id) => removeV.mutate(id)}
            isCreating={createV.isPending}
            isUpdating={updateV.isPending}
            isDeleting={removeV.isPending}
          />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Kino">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2"><Film className="h-5 w-5" /> Kino kolleksiyalari (YouTube playlistlar)</div>
              <Dialog open={importOpen} onOpenChange={setImportOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2"><Youtube className="h-4 w-4" /> YouTube'dan import</Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Youtube className="h-5 w-5 text-red-500" /> YouTube playlistdan import</DialogTitle>
                    <DialogDescription>Film/serial sahnalari pleylisti — barcha videolar avtomatik yuklanadi.</DialogDescription>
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
                              <Badge variant="secondary"><Video className="h-3 w-3 mr-1" />{playlistData.itemCount} video</Badge>
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Kategoriya</Label>
                            <Input placeholder="Drama, Comedy..." value={importCategory} onChange={(e) => setImportCategory(e.target.value)} />
                          </div>
                          <div>
                            <Label>Daraja</Label>
                            <Select value={importLevel} onValueChange={setImportLevel}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="beginner">Boshlang'ich</SelectItem>
                                <SelectItem value="intermediate">O'rta</SelectItem>
                                <SelectItem value="advanced">Yuqori</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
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
          title="Kino"
          items={collections.data}
          isLoading={collections.isLoading}
          columns={[
            ...collectionColumns,
            { key: "actions" as any, label: "Videolar", render: (item: CinemaCollection) => (
              <Button variant="outline" size="sm" onClick={() => setSelected(item)}>Boshqarish</Button>
            )},
          ]}
          fields={collectionFields}
          onCreate={(d) => create.mutate({ ...d, is_published: d.is_published ?? true, youtube_video_id: d.youtube_video_id || "manual" })}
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
