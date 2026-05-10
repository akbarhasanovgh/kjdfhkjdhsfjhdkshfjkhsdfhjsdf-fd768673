// AdminPagePreviewsPage — admin CRUD for per-route demo videos shown to
// unauthorized visitors via GuestPreviewGate. Supports MP4 upload (reuses the
// landing-videos bucket) and optional HLS / poster URLs.

import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Trash2, Pencil, Plus, Video as VideoIcon } from "lucide-react";
import { AdaptiveVideo } from "@/components/landing/AdaptiveVideo";

const MAX_BYTES = 1024 * 1024 * 1024; // 1 GB

interface PreviewRow {
  id: string;
  page_key: string;
  title: string;
  description: string | null;
  video_url: string | null;
  hls_url: string | null;
  poster_url: string | null;
  is_active: boolean;
  max_width_px: number;
  updated_at: string;
}

const SUGGESTED_KEYS = [
  "/home", "/explore", "/advisor", "/learning", "/learning/courses", "/learning/mock-tests",
  "/learning/vocabulary", "/learning/notebook", "/learning/board", "/learning/scroll",
  "/learning/stories", "/learning/books", "/learning/productivity",
  "/prepare", "/prepare/ielts", "/portfolio", "/interactive", "/stats",
  "/games", "/games/sat-battle", "/games/crossword", "/games/memory-match",
  "/profile", "/pricing",
];

const empty = {
  page_key: "",
  title: "",
  description: "",
  video_url: "",
  hls_url: "",
  poster_url: "",
  is_active: true,
  max_width_px: 640,
};

export default function AdminPagePreviewsPage() {
  const [rows, setRows] = useState<PreviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<PreviewRow | null>(null);
  const [form, setForm] = useState<typeof empty>(empty);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data } = await (supabase as any)
      .from("page_previews")
      .select("*")
      .order("page_key", { ascending: true });
    setRows((data || []) as PreviewRow[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const startNew = () => {
    setEditing(null);
    setForm(empty);
  };

  const startEdit = (row: PreviewRow) => {
    setEditing(row);
    setForm({
      page_key: row.page_key,
      title: row.title,
      description: row.description ?? "",
      video_url: row.video_url ?? "",
      hls_url: row.hls_url ?? "",
      poster_url: row.poster_url ?? "",
      is_active: row.is_active,
      max_width_px: row.max_width_px ?? 640,
    });
  };

  const handleUpload = async (file: File) => {
    if (file.size > MAX_BYTES) {
      toast.error("Fayl 1 GB dan kichik bo'lishi kerak");
      return;
    }
    if (!file.type.startsWith("video/")) {
      toast.error("Faqat video fayl yuklang");
      return;
    }
    setUploading(true);
    setProgress(15);
    try {
      const ext = file.name.split(".").pop() || "mp4";
      const path = `page-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("landing-videos")
        .upload(path, file, {
          cacheControl: "31536000",
          upsert: false,
          contentType: file.type,
        });
      if (upErr) throw upErr;
      setProgress(85);
      const { data: pub } = supabase.storage.from("landing-videos").getPublicUrl(path);
      setForm((f) => ({ ...f, video_url: pub.publicUrl }));
      setProgress(100);
      toast.success("Video yuklandi — saqlashni unutmang");
    } catch (e: any) {
      toast.error(e.message || "Yuklashda xatolik");
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 800);
    }
  };

  const handleSave = async () => {
    const key = form.page_key.trim();
    const title = form.title.trim();
    if (!key.startsWith("/")) {
      toast.error("Sahifa kaliti / belgisi bilan boshlanishi kerak (masalan, /learning/courses)");
      return;
    }
    if (!title) {
      toast.error("Sarlavha kerak");
      return;
    }
    if (form.hls_url && !/\.m3u8(\?|$)/i.test(form.hls_url.trim())) {
      toast.error("HLS URL .m3u8 bilan tugashi kerak");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        page_key: key,
        title,
        description: form.description.trim() || null,
        video_url: form.video_url.trim() || null,
        hls_url: form.hls_url.trim() || null,
        poster_url: form.poster_url.trim() || null,
        is_active: form.is_active,
        max_width_px: Math.max(320, Math.min(1600, Number(form.max_width_px) || 640)),
      };
      if (editing) {
        const { error } = await (supabase as any)
          .from("page_previews")
          .update(payload)
          .eq("id", editing.id);
        if (error) throw error;
        toast.success("Yangilandi");
      } else {
        const { error } = await (supabase as any)
          .from("page_previews")
          .insert(payload);
        if (error) throw error;
        toast.success("Qo'shildi");
      }
      startNew();
      await load();
    } catch (e: any) {
      toast.error(e.message || "Saqlashda xatolik");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: PreviewRow) => {
    if (!confirm(`"${row.page_key}" preview o'chirilsinmi?`)) return;
    const { error } = await (supabase as any)
      .from("page_previews")
      .delete()
      .eq("id", row.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("O'chirildi");
    if (editing?.id === row.id) startNew();
    load();
  };

  return (
    <AdminLayout title="Sahifa preview videolari">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        {/* Form */}
        <Card className="p-6 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <VideoIcon className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">{editing ? "Tahrirlash" : "Yangi preview"}</h3>
            </div>
            {editing && (
              <Button variant="ghost" size="sm" onClick={startNew}>
                <Plus className="h-4 w-4 mr-1" /> Yangi
              </Button>
            )}
          </div>

          <div>
            <Label>Sahifa kaliti (route)</Label>
            <Input
              list="page-key-suggestions"
              placeholder="/learning/courses"
              value={form.page_key}
              onChange={(e) => setForm({ ...form, page_key: e.target.value })}
              disabled={!!editing}
              className="mt-2"
            />
            <datalist id="page-key-suggestions">
              {SUGGESTED_KEYS.map((k) => <option key={k} value={k} />)}
            </datalist>
            <p className="text-xs text-muted-foreground mt-1">
              Misol: <code>/learning/courses</code>, <code>/explore</code>, <code>/advisor</code>
            </p>
          </div>

          <div>
            <Label>Sarlavha</Label>
            <Input
              placeholder="Kurslar"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Qisqa tavsif</Label>
            <Textarea
              placeholder="Bir-ikki jumlada bu sahifa nima qilishini ayting"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Video fayl yuklash (max 1 GB)</Label>
            <Input
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUpload(f);
              }}
              className="mt-2"
            />
            {uploading && (
              <div className="mt-2">
                <div className="h-2 bg-muted rounded overflow-hidden">
                  <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                </div>
                <p className="text-xs text-muted-foreground mt-1">Yuklanmoqda... {progress}%</p>
              </div>
            )}
            {form.video_url && (
              <p className="text-xs text-muted-foreground mt-2 truncate">MP4: {form.video_url}</p>
            )}
          </div>

          <div>
            <Label>HLS URL (.m3u8) — ixtiyoriy, adaptiv strim</Label>
            <Input
              placeholder="https://.../playlist.m3u8"
              value={form.hls_url}
              onChange={(e) => setForm({ ...form, hls_url: e.target.value })}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Poster URL — ixtiyoriy</Label>
            <Input
              placeholder="https://..."
              value={form.poster_url}
              onChange={(e) => setForm({ ...form, poster_url: e.target.value })}
              className="mt-2"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="maxw">Video maksimal kengligi</Label>
              <span className="text-xs text-muted-foreground tabular-nums">{form.max_width_px}px</span>
            </div>
            <input
              id="maxw"
              type="range"
              min={320}
              max={1600}
              step={20}
              value={form.max_width_px}
              onChange={(e) => setForm({ ...form, max_width_px: Number(e.target.value) })}
              className="w-full mt-2 accent-primary"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Mehmonlar uchun video qanchalik katta ko'rinishini boshqaring (320–1600px).
            </p>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Label htmlFor="active">Faol</Label>
            <Switch
              id="active"
              checked={form.is_active}
              onCheckedChange={(v) => setForm({ ...form, is_active: v })}
            />
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving ? "Saqlanmoqda..." : editing ? "Yangilash" : "Qo'shish"}
          </Button>

          {(form.hls_url || form.video_url) && (
            <div className="pt-2">
              <p className="text-xs text-muted-foreground mb-2">Oldindan ko'rish ({form.max_width_px}px)</p>
              <div className="mx-auto" style={{ maxWidth: `${form.max_width_px}px` }}>
                <AdaptiveVideo
                  hlsUrl={form.hls_url || null}
                  mp4Url={form.video_url || null}
                  posterUrl={form.poster_url || null}
                  autoPlay={false}
                  muted={false}
                  className="w-full rounded-lg bg-black aspect-video"
                />
              </div>
            </div>
          )}
        </Card>

        {/* List */}
        <Card className="p-6">
          <h3 className="font-semibold mb-4">Mavjud previewlar ({rows.length})</h3>
          {loading ? (
            <p className="text-sm text-muted-foreground">Yuklanmoqda...</p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Hali preview qo'shilmagan.</p>
          ) : (
            <div className="space-y-2">
              {rows.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border hover:bg-muted/40 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <code className="text-xs px-1.5 py-0.5 rounded bg-muted">{r.page_key}</code>
                      {!r.is_active && (
                        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">o'chiq</span>
                      )}
                    </div>
                    <p className="text-sm font-medium truncate mt-1">{r.title}</p>
                    {r.description && (
                      <p className="text-xs text-muted-foreground truncate">{r.description}</p>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" onClick={() => startEdit(r)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(r)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AdminLayout>
  );
}
