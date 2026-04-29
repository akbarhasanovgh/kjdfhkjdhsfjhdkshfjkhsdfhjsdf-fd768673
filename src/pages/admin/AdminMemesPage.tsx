// AdminMemesPage — manage learning memes. Mirrors AdminStoriesPage style.
// Supports manual add, AI generation (via generate-meme edge function),
// edit, publish toggle, delete.

import { useState } from "react";
import { Plus, Sparkles, Loader2, Trash2, Pencil, Eye, EyeOff } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  useAdminMemes, useUpsertMeme, useDeleteMeme,
  MEME_THEMES, type Meme, type MemeTheme, type MemeUpsert,
} from "@/hooks/useMemes";
import type { StoryGloss } from "@/hooks/useAiStories";

const LEVELS: ("easy" | "medium" | "hard")[] = ["easy", "medium", "hard"];

function emptyMeme(): MemeUpsert {
  return {
    title: "",
    theme: "life",
    level: "medium",
    image_url: "",
    caption: "",
    explanation: "",
    source: "manual",
    glosses: [],
    is_published: false,
  };
}

function GlossEditor({
  glosses, onChange,
}: { glosses: StoryGloss[]; onChange: (g: StoryGloss[]) => void }) {
  const update = (i: number, patch: Partial<StoryGloss>) => {
    onChange(glosses.map((g, idx) => (idx === i ? { ...g, ...patch } : g)));
  };
  const remove = (i: number) => onChange(glosses.filter((_, idx) => idx !== i));
  const add = () =>
    onChange([
      ...glosses,
      { word: "", definition_en: "", translation_uz: "", ipa: "", example: "" },
    ]);
  return (
    <div className="space-y-2">
      {glosses.map((g, i) => (
        <div key={i} className="grid grid-cols-1 md:grid-cols-5 gap-2 p-3 rounded-lg border bg-muted/30">
          <Input placeholder="word" value={g.word} onChange={(e) => update(i, { word: e.target.value })} />
          <Input placeholder="IPA" value={g.ipa} onChange={(e) => update(i, { ipa: e.target.value })} />
          <Input placeholder="definition (EN)" value={g.definition_en} onChange={(e) => update(i, { definition_en: e.target.value })} />
          <Input placeholder="tarjima (UZ)" value={g.translation_uz} onChange={(e) => update(i, { translation_uz: e.target.value })} />
          <div className="flex gap-2">
            <Input placeholder="example" value={g.example} onChange={(e) => update(i, { example: e.target.value })} />
            <Button type="button" size="icon" variant="ghost" onClick={() => remove(i)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={add}>
        <Plus className="h-3.5 w-3.5 mr-1" /> So‘z qo‘shish
      </Button>
    </div>
  );
}

function MemeFormDialog({
  open, onOpenChange, initial,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  initial?: Meme | null;
}) {
  const [form, setForm] = useState<MemeUpsert>(() =>
    initial
      ? {
          id: initial.id,
          title: initial.title,
          theme: initial.theme,
          level: initial.level,
          image_url: initial.image_url ?? "",
          caption: initial.caption,
          explanation: initial.explanation ?? "",
          source: initial.source,
          glosses: initial.glosses ?? [],
          is_published: initial.is_published,
        }
      : emptyMeme(),
  );
  const upsert = useUpsertMeme();

  const submit = async () => {
    if (!form.title.trim() || !form.caption.trim()) {
      toast.error("Sarlavha va matn kerak");
      return;
    }
    try {
      await upsert.mutateAsync(form);
      toast.success(form.id ? "Yangilandi" : "Qo‘shildi");
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Xatolik");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{form.id ? "Memni tahrirlash" : "Yangi mem"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Sarlavha</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Mavzu</Label>
              <Select value={form.theme} onValueChange={(v) => setForm({ ...form, theme: v as MemeTheme })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MEME_THEMES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.emoji} {t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Daraja</Label>
              <Select value={form.level} onValueChange={(v) => setForm({ ...form, level: v as "easy" | "medium" | "hard" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEVELS.map((l) => (<SelectItem key={l} value={l}>{l}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Rasm URL (ixtiyoriy — Giphy, Imgur, va h.k.)</Label>
            <Input value={form.image_url ?? ""} placeholder="https://…" onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
          </div>
          <div>
            <Label>Mem matni (caption) — bu yerdagi qattiq inglizcha so‘zlar “glosses”ga qo‘shiladi</Label>
            <Textarea
              value={form.caption}
              onChange={(e) => setForm({ ...form, caption: e.target.value })}
              rows={4}
              placeholder="When you finally understand integration by parts…"
            />
          </div>
          <div>
            <Label>Izoh (Uzbekcha — ixtiyoriy)</Label>
            <Textarea
              value={form.explanation ?? ""}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              rows={2}
            />
          </div>
          <div>
            <Label>Lug‘at so‘zlari (glosses)</Label>
            <GlossEditor glosses={form.glosses} onChange={(g) => setForm({ ...form, glosses: g })} />
          </div>
          <div className="flex items-center gap-3">
            <Switch checked={form.is_published} onCheckedChange={(b) => setForm({ ...form, is_published: b })} />
            <Label className="!m-0">{form.is_published ? "Nashr etilgan" : "Qoralama"}</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Bekor</Button>
          <Button onClick={submit} disabled={upsert.isPending}>
            {upsert.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
            Saqlash
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AiGenerateDialog({ open, onOpenChange, onGenerated }: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  onGenerated: (drafts: MemeUpsert[]) => void;
}) {
  const [theme, setTheme] = useState<MemeTheme>("life");
  const [level, setLevel] = useState<"easy" | "medium" | "hard">("medium");
  const [count, setCount] = useState(3);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-meme", {
        body: { theme, level, count },
      });
      if (error) throw error;
      const memes = (data?.memes ?? []) as Array<{
        title: string; caption: string; explanation: string;
        glosses: StoryGloss[];
      }>;
      const drafts: MemeUpsert[] = memes.map((m) => ({
        title: m.title ?? "Untitled",
        theme,
        level,
        image_url: "",
        caption: m.caption ?? "",
        explanation: m.explanation ?? "",
        source: "ai",
        glosses: Array.isArray(m.glosses) ? m.glosses : [],
        is_published: false,
      }));
      onGenerated(drafts);
      toast.success(`${drafts.length} ta qoralama yaratildi`);
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Xatolik");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>AI orqali memlar yaratish</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Mavzu</Label>
            <Select value={theme} onValueChange={(v) => setTheme(v as MemeTheme)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {MEME_THEMES.map((t) => (<SelectItem key={t.value} value={t.value}>{t.emoji} {t.label}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Daraja</Label>
              <Select value={level} onValueChange={(v) => setLevel(v as "easy" | "medium" | "hard")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEVELS.map((l) => (<SelectItem key={l} value={l}>{l}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Soni (1–5)</Label>
              <Input type="number" min={1} max={5} value={count} onChange={(e) => setCount(Math.min(5, Math.max(1, Number(e.target.value) || 1)))} />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Yaratilgan memlar avtomatik qoralama sifatida saqlanadi — siz keyin ko‘rib chiqib nashr etasiz.
          </p>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>Bekor</Button>
          <Button onClick={run} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" />}
            Yaratish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminMemesPage() {
  const { data: memes, isLoading } = useAdminMemes();
  const upsert = useUpsertMeme();
  const del = useDeleteMeme();
  const [editing, setEditing] = useState<Meme | null>(null);
  const [openForm, setOpenForm] = useState(false);
  const [openAi, setOpenAi] = useState(false);

  const onAiGenerated = async (drafts: MemeUpsert[]) => {
    for (const d of drafts) {
      try { await upsert.mutateAsync(d); } catch { /* skip failed */ }
    }
  };

  const togglePublish = async (m: Meme) => {
    await upsert.mutateAsync({
      id: m.id,
      title: m.title,
      theme: m.theme,
      level: m.level,
      image_url: m.image_url,
      caption: m.caption,
      explanation: m.explanation,
      source: m.source,
      glosses: m.glosses ?? [],
      is_published: !m.is_published,
    });
  };

  const removeOne = async (id: string) => {
    if (!confirm("O‘chirilsinmi?")) return;
    await del.mutateAsync(id);
    toast.success("O‘chirildi");
  };

  return (
    <AdminLayout title="Memlar">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Memlar (Memlar)</h2>
            <p className="text-sm text-muted-foreground">Hikoyalar singari foydalanuvchilarga ko‘rinadi.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setOpenAi(true)}>
              <Sparkles className="h-4 w-4 mr-1" /> AI yaratish
            </Button>
            <Dialog open={openForm} onOpenChange={(b) => { setOpenForm(b); if (!b) setEditing(null); }}>
              <DialogTrigger asChild>
                <Button onClick={() => { setEditing(null); setOpenForm(true); }}>
                  <Plus className="h-4 w-4 mr-1" /> Qo‘lda qo‘shish
                </Button>
              </DialogTrigger>
            </Dialog>
          </div>
        </div>

        {isLoading && <div className="text-sm text-muted-foreground">Yuklanmoqda…</div>}
        {!isLoading && (memes?.length ?? 0) === 0 && (
          <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
            Hali memlar yo‘q. “Qo‘lda qo‘shish” yoki “AI yaratish” tugmasini bosing.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {memes?.map((m) => {
            const themeMeta = MEME_THEMES.find((t) => t.value === m.theme);
            return (
              <div key={m.id} className="rounded-2xl border bg-card overflow-hidden">
                {m.image_url && (
                  <img src={m.image_url} alt={m.title} className="w-full aspect-video object-cover" />
                )}
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold leading-tight">{m.title}</h3>
                    <Badge variant={m.is_published ? "default" : "outline"} className="text-[10px]">
                      {m.is_published ? "Live" : "Draft"}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-2">
                    <span>{themeMeta?.emoji} {themeMeta?.label}</span>
                    <span>•</span>
                    <span>{m.level}</span>
                    <span>•</span>
                    <span>{(m.glosses ?? []).length} so‘z</span>
                  </div>
                  <p className="text-sm line-clamp-3 whitespace-pre-wrap">{m.caption}</p>
                  <div className="flex items-center gap-1 pt-1">
                    <Button size="sm" variant="ghost" onClick={() => { setEditing(m); setOpenForm(true); }}>
                      <Pencil className="h-3.5 w-3.5 mr-1" /> Tahrir
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => togglePublish(m)}>
                      {m.is_published ? <EyeOff className="h-3.5 w-3.5 mr-1" /> : <Eye className="h-3.5 w-3.5 mr-1" />}
                      {m.is_published ? "Yashirish" : "Nashr"}
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive ml-auto" onClick={() => removeOne(m.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {openForm && (
          <MemeFormDialog
            key={editing?.id ?? "new"}
            open={openForm}
            onOpenChange={(b) => { setOpenForm(b); if (!b) setEditing(null); }}
            initial={editing}
          />
        )}
        <AiGenerateDialog open={openAi} onOpenChange={setOpenAi} onGenerated={onAiGenerated} />
      </div>
    </AdminLayout>
  );
}
