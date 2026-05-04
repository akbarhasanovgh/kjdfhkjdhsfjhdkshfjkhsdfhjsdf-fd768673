// AdminReelsPage — manage short YouTube clips. Admin pastes a YouTube URL,
// metadata (title, thumbnail, duration) auto-fills. Captions are handled
// natively by YouTube's player on the user side — no transcript pipeline.

import { useState } from "react";
import { Plus, Loader2, Trash2, Pencil, Eye, EyeOff, Wand2, Shuffle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  useAdminReels, useUpsertReel, useDeleteReel, fetchYoutubeMeta,
  REEL_THEMES, type Reel, type ReelUpsert,
} from "@/hooks/useReels";

const LEVELS = ["easy", "medium", "hard"] as const;

function emptyForm(): ReelUpsert {
  return {
    title: "", description: "", youtube_video_id: "",
    thumbnail_url: "", duration_seconds: null, theme: "general",
    level: "medium", language: "en", source_url: "",
    is_published: true,
  };
}

function ReelDialog({
  open, onOpenChange, initial,
}: { open: boolean; onOpenChange: (b: boolean) => void; initial?: Reel | null }) {
  const [form, setForm] = useState<ReelUpsert>(() =>
    initial ? {
      id: initial.id, title: initial.title, description: initial.description ?? "",
      youtube_video_id: initial.youtube_video_id, thumbnail_url: initial.thumbnail_url ?? "",
      duration_seconds: initial.duration_seconds, theme: initial.theme, level: initial.level,
      language: initial.language, source_url: initial.source_url ?? "",
      is_published: initial.is_published,
    } : emptyForm()
  );
  const [url, setUrl] = useState(initial?.source_url ?? "");
  const [fetching, setFetching] = useState(false);
  const upsert = useUpsertReel();

  const handleFetch = async () => {
    if (!url.trim()) { toast.error("YouTube URL kiriting"); return; }
    setFetching(true);
    try {
      const t = await fetchYoutubeMeta(url.trim());
      setForm((f) => ({
        ...f,
        title: f.title || t.title || "",
        youtube_video_id: t.videoId,
        thumbnail_url: t.thumbnail || `https://i.ytimg.com/vi/${t.videoId}/hqdefault.jpg`,
        duration_seconds: t.duration ?? f.duration_seconds,
        source_url: url.trim(),
      }));
      toast.success("Video qo'shildi");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "URL ishlamadi");
    } finally { setFetching(false); }
  };

  const submit = async () => {
    if (!form.title.trim() || !form.youtube_video_id.trim()) {
      toast.error("Sarlavha va Video ID kerak"); return;
    }
    try {
      await upsert.mutateAsync(form);
      toast.success(form.id ? "Yangilandi" : "Qo'shildi");
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Xatolik");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{form.id ? "Reel tahrirlash" : "Yangi Reel"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>YouTube URL</Label>
            <div className="flex gap-2">
              <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." />
              <Button type="button" onClick={handleFetch} disabled={fetching} className="gap-1.5 shrink-0">
                {fetching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                Olish
              </Button>
            </div>
            {form.youtube_video_id && (
              <p className="text-xs text-muted-foreground mt-1.5">
                ✓ {form.youtube_video_id} · {form.duration_seconds ? `${Math.floor(form.duration_seconds/60)}:${(form.duration_seconds%60).toString().padStart(2,"0")}` : "—"}
              </p>
            )}
          </div>
          <div>
            <Label>Sarlavha</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <Label>Tavsif</Label>
            <Textarea rows={2} value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Mavzu</Label>
              <Select value={form.theme} onValueChange={(v) => setForm({ ...form, theme: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {REEL_THEMES.map((t) => (<SelectItem key={t.value} value={t.value}>{t.emoji} {t.label}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Daraja</Label>
              <Select value={form.level} onValueChange={(v) => setForm({ ...form, level: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{LEVELS.map((l) => (<SelectItem key={l} value={l}>{l}</SelectItem>))}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={form.is_published} onCheckedChange={(b) => setForm({ ...form, is_published: b })} />
            <Label>Nashr qilingan</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Bekor</Button>
          <Button onClick={submit} disabled={upsert.isPending}>
            {upsert.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
            Saqlash
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminReelsPage() {
  const { data: reels = [], isLoading } = useAdminReels();
  const upsert = useUpsertReel();
  const remove = useDeleteReel();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Reel | null>(null);
  const [open, setOpen] = useState(false);
  const [shuffling, setShuffling] = useState(false);

  const handleShuffle = async () => {
    if (!reels.length) return;
    if (!confirm(`Barcha ${reels.length} ta videoni tasodifiy tartibda joylashtirish?`)) return;
    setShuffling(true);
    try {
      // Generate shuffled timestamps spanning the existing created_at range,
      // then assign each reel a random one. This reorders the feed without
      // touching any other column.
      const now = Date.now();
      const span = 365 * 24 * 60 * 60 * 1000; // 1 year window
      const stamps = reels.map((_, i) => new Date(now - Math.floor((i + 1) * (span / reels.length))).toISOString());
      // Fisher-Yates shuffle
      for (let i = stamps.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [stamps[i], stamps[j]] = [stamps[j], stamps[i]];
      }
      const updates = reels.map((r, i) =>
        supabase.from("reels").update({ created_at: stamps[i] }).eq("id", r.id)
      );
      const results = await Promise.all(updates);
      const failed = results.filter((r) => r.error);
      if (failed.length) throw failed[0].error;
      toast.success("Videolar aralashtirildi");
      qc.invalidateQueries({ queryKey: ["reels"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Aralashtirishda xatolik");
    } finally {
      setShuffling(false);
    }
  };

  return (
    <AdminLayout title="Reels">
      <div className="flex justify-end gap-2 mb-4">
        <Button variant="outline" onClick={handleShuffle} disabled={shuffling || !reels.length} className="gap-1.5">
          {shuffling ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shuffle className="h-4 w-4" />}
          Aralashtirish
        </Button>
        <Button onClick={() => { setEditing(null); setOpen(true); }} className="gap-1.5">
          <Plus className="h-4 w-4" /> Yangi Reel
        </Button>
      </div>

      {isLoading && <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reels.map((r) => (
          <div key={r.id} className="rounded-2xl border border-border bg-card overflow-hidden">
            <img src={r.thumbnail_url || `https://i.ytimg.com/vi/${r.youtube_video_id}/hqdefault.jpg`} alt={r.title} className="w-full aspect-video object-cover" />
            <div className="p-3 space-y-2">
              <h3 className="font-semibold text-sm line-clamp-2">{r.title}</h3>
              <div className="flex flex-wrap gap-1">
                <Badge variant="outline" className="text-[10px]">{r.theme}</Badge>
                {r.is_published
                  ? <Badge className="text-[10px]"><Eye className="h-2.5 w-2.5 mr-0.5" />Live</Badge>
                  : <Badge variant="secondary" className="text-[10px]"><EyeOff className="h-2.5 w-2.5 mr-0.5" />Draft</Badge>}
              </div>
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" className="flex-1 h-8" onClick={() => { setEditing(r); setOpen(true); }}>
                  <Pencil className="h-3 w-3 mr-1" /> Tahrir
                </Button>
                <Button size="sm" variant="outline" className="h-8" onClick={() => upsert.mutate({ ...r, description: r.description ?? "", thumbnail_url: r.thumbnail_url ?? "", source_url: r.source_url ?? "", is_published: !r.is_published })}>
                  {r.is_published ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                </Button>
                <Button size="sm" variant="outline" className="h-8 text-destructive" onClick={() => { if (confirm("O'chirish?")) remove.mutate(r.id); }}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {open && <ReelDialog open={open} onOpenChange={setOpen} initial={editing} />}
    </AdminLayout>
  );
}
