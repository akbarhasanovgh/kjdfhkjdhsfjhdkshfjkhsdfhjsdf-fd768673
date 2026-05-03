// AdminReelsPage — manage short YouTube clips with auto-fetched captions.
// Admin pastes a YouTube URL → captions fetched via youtube-transcript edge fn.

import { useState } from "react";
import { Plus, Loader2, Trash2, Pencil, Eye, EyeOff, Wand2, Upload } from "lucide-react";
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
  useAdminReels, useUpsertReel, useDeleteReel, fetchYoutubeTranscript,
  REEL_THEMES, type Reel, type ReelUpsert, type Caption,
} from "@/hooks/useReels";

const LEVELS = ["easy", "medium", "hard"] as const;

// Parse VTT or SRT subtitle text into Caption[].
function parseSubtitleText(raw: string): Caption[] {
  const text = raw.replace(/\r\n/g, "\n").trim();
  if (!text) return [];
  const tsRe = /(\d{1,2}):(\d{2}):(\d{2})[.,](\d{3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[.,](\d{3})/;
  const blocks = text.split(/\n\n+/);
  const out: Caption[] = [];
  for (const b of blocks) {
    const lines = b.split("\n").filter((l) => l && !/^WEBVTT/i.test(l) && !/^NOTE/i.test(l));
    const tsLine = lines.find((l) => tsRe.test(l));
    if (!tsLine) continue;
    const m = tsLine.match(tsRe)!;
    const start = +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000;
    const end   = +m[5] * 3600 + +m[6] * 60 + +m[7] + +m[8] / 1000;
    const body = lines
      .filter((l) => l !== tsLine && !/^\d+$/.test(l.trim()))
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/\s+/g, " ").trim();
    if (body) out.push({ start, dur: Math.max(0.5, end - start), text: body });
  }
  // Dedupe consecutive identical lines (YouTube auto-captions repeat).
  const dedup: Caption[] = [];
  for (const c of out) {
    const prev = dedup[dedup.length - 1];
    if (prev && prev.text === c.text) prev.dur = c.start + c.dur - prev.start;
    else dedup.push(c);
  }
  return dedup;
}

function emptyForm(): ReelUpsert {
  return {
    title: "", description: "", youtube_video_id: "",
    thumbnail_url: "", duration_seconds: null, theme: "general",
    level: "medium", language: "en", captions: [], source_url: "",
    is_published: false,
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
      language: initial.language, captions: initial.captions, source_url: initial.source_url ?? "",
      is_published: initial.is_published,
    } : emptyForm()
  );
  const [url, setUrl] = useState(initial?.source_url ?? "");
  const [pasteText, setPasteText] = useState("");
  const [fetching, setFetching] = useState(false);
  const upsert = useUpsertReel();

  const handleImportPaste = () => {
    const parsed = parseSubtitleText(pasteText);
    if (parsed.length === 0) { toast.error("VTT/SRT formati noto'g'ri yoki bo'sh"); return; }
    setForm((f) => ({ ...f, captions: parsed, language: f.language || "en" }));
    toast.success(`${parsed.length} subtitr import qilindi`);
    setPasteText("");
  };

  const handleFetch = async () => {
    if (!url.trim()) { toast.error("YouTube URL kiriting"); return; }
    setFetching(true);
    try {
      const t = await fetchYoutubeTranscript(url.trim());
      setForm((f) => ({
        ...f,
        title: f.title || t.title || "",
        youtube_video_id: t.videoId,
        thumbnail_url: t.thumbnail || `https://i.ytimg.com/vi/${t.videoId}/hqdefault.jpg`,
        duration_seconds: t.duration ?? f.duration_seconds,
        captions: t.captions,
        language: t.language ?? "en",
        source_url: url.trim(),
      }));
      if (t.warning) toast.warning(t.warning);
      else toast.success(`${t.captions.length} subtitr olindi (${t.language})`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Subtitr olib bo'lmadi");
    } finally { setFetching(false); }
  };

  const submit = async () => {
    if (!form.title.trim() || !form.youtube_video_id.trim()) {
      toast.error("Sarlavha va Video ID kerak"); return;
    }
    if (form.captions.length === 0 && !confirm("Subtitrsiz saqlash?")) return;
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
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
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
                Subtitr olish
              </Button>
            </div>
            {form.captions.length > 0 && (
              <p className="text-xs text-muted-foreground mt-1.5">
                ✓ {form.captions.length} subtitr · {form.language} · {form.duration_seconds ? `${Math.floor(form.duration_seconds/60)}:${(form.duration_seconds%60).toString().padStart(2,"0")}` : "—"}
              </p>
            )}
          </div>
          <div className="rounded-2xl border border-dashed border-border p-3 space-y-2 bg-muted/30">
            <Label className="text-xs">VTT / SRT subtitr (qo'lda paste)</Label>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              YouTube'dan auto-captions olib bo'lmasa: <a href="https://downsub.com" target="_blank" rel="noreferrer" className="underline">downsub.com</a> orqali yuklab oling va matnni shu yerga joylashtiring.
            </p>
            <Textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={"WEBVTT\n\n00:00:01.000 --> 00:00:04.000\nSubtitr matni..."}
              className="font-mono text-xs"
            />
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={handleImportPaste} disabled={!pasteText.trim()} className="gap-1.5">
                <Wand2 className="h-3 w-3" /> Matndan import
              </Button>
              <label className="inline-flex">
                <input
                  type="file"
                  accept=".vtt,.srt,text/vtt,application/x-subrip,text/plain"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 1024 * 1024) { toast.error("Fayl juda katta (max 1MB)"); return; }
                    const text = await file.text();
                    const parsed = parseSubtitleText(text);
                    if (parsed.length === 0) { toast.error("VTT/SRT formati noto'g'ri"); return; }
                    setForm((f) => ({ ...f, captions: parsed, language: f.language || "en" }));
                    toast.success(`${parsed.length} subtitr fayldan import qilindi`);
                    e.target.value = "";
                  }}
                />
                <Button type="button" size="sm" variant="outline" asChild className="gap-1.5 cursor-pointer">
                  <span><Upload className="h-3 w-3" /> .srt / .vtt yuklash</span>
                </Button>
              </label>
            </div>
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
  const [editing, setEditing] = useState<Reel | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <AdminLayout title="Reels">
      <div className="flex justify-end mb-4">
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
                <Badge variant="outline" className="text-[10px]">{r.captions?.length ?? 0} subtitr</Badge>
                {r.is_published
                  ? <Badge className="text-[10px]"><Eye className="h-2.5 w-2.5 mr-0.5" />Live</Badge>
                  : <Badge variant="secondary" className="text-[10px]"><EyeOff className="h-2.5 w-2.5 mr-0.5" />Draft</Badge>}
              </div>
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" className="flex-1 h-8" onClick={() => { setEditing(r); setOpen(true); }}>
                  <Pencil className="h-3 w-3 mr-1" /> Tahrir
                </Button>
                <Button size="sm" variant="outline" className="h-8" onClick={() => upsert.mutate({ ...r, captions: r.captions as Caption[], description: r.description ?? "", thumbnail_url: r.thumbnail_url ?? "", source_url: r.source_url ?? "", is_published: !r.is_published })}>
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
