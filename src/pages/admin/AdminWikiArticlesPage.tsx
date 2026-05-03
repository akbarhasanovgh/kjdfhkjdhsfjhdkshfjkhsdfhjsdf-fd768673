// AdminWikiArticlesPage — manage long-form Wikipedia-style curated articles.

import { useState } from "react";
import { Plus, Loader2, Trash2, Pencil, Eye, EyeOff } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  useAdminWikiArticles, useUpsertWikiArticle, useDeleteWikiArticle,
  type WikiArticle, type WikiUpsert,
} from "@/hooks/useWikiArticles";

function emptyForm(): WikiUpsert {
  return { title: "", summary: "", body: "", image_url: "", source_url: "", language: "en", hashtags: [], is_published: false };
}

function WikiDialog({ open, onOpenChange, initial }: { open: boolean; onOpenChange: (b: boolean) => void; initial?: WikiArticle | null }) {
  const [form, setForm] = useState<WikiUpsert>(() => initial ? {
    id: initial.id, title: initial.title, summary: initial.summary ?? "", body: initial.body,
    image_url: initial.image_url ?? "", source_url: initial.source_url ?? "",
    language: initial.language, hashtags: initial.hashtags, is_published: initial.is_published,
  } : emptyForm());
  const [tagsText, setTagsText] = useState((initial?.hashtags ?? []).join(", "));
  const upsert = useUpsertWikiArticle();

  const submit = async () => {
    if (!form.title.trim() || !form.body.trim()) { toast.error("Sarlavha va matn kerak"); return; }
    try {
      await upsert.mutateAsync({ ...form, hashtags: tagsText.split(",").map((s) => s.trim()).filter(Boolean) });
      toast.success(form.id ? "Yangilandi" : "Qo'shildi");
      onOpenChange(false);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Xatolik"); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{form.id ? "Maqolani tahrirlash" : "Yangi maqola"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div><Label>Sarlavha</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div><Label>Qisqa tavsif</Label><Textarea rows={2} value={form.summary ?? ""} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></div>
          <div><Label>Matn (paragraflar bo'sh qator bilan)</Label><Textarea rows={12} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Rasm URL</Label><Input value={form.image_url ?? ""} onChange={(e) => setForm({ ...form, image_url: e.target.value })} /></div>
            <div><Label>Manba URL (Wikipedia)</Label><Input value={form.source_url ?? ""} onChange={(e) => setForm({ ...form, source_url: e.target.value })} /></div>
          </div>
          <div><Label>Hashteglar (vergul bilan)</Label><Input value={tagsText} onChange={(e) => setTagsText(e.target.value)} /></div>
          <div className="flex items-center gap-2"><Switch checked={form.is_published} onCheckedChange={(b) => setForm({ ...form, is_published: b })} /><Label>Nashr qilingan</Label></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Bekor</Button>
          <Button onClick={submit} disabled={upsert.isPending}>{upsert.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}Saqlash</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminWikiArticlesPage() {
  const { data: articles = [], isLoading } = useAdminWikiArticles();
  const upsert = useUpsertWikiArticle();
  const remove = useDeleteWikiArticle();
  const [editing, setEditing] = useState<WikiArticle | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <AdminLayout title="Wikipedia maqolalar">
      <div className="flex justify-end mb-4">
        <Button onClick={() => { setEditing(null); setOpen(true); }} className="gap-1.5"><Plus className="h-4 w-4" />Yangi maqola</Button>
      </div>
      {isLoading && <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>}
      <div className="space-y-2">
        {articles.map((a) => (
          <div key={a.id} className="flex items-center gap-3 p-3 rounded-2xl border border-border bg-card">
            {a.image_url && <img src={a.image_url} alt="" className="w-16 h-16 rounded-lg object-cover" />}
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm truncate">{a.title}</h3>
              <p className="text-xs text-muted-foreground truncate">{a.summary}</p>
              <div className="flex gap-1 mt-1">
                {a.is_published ? <Badge className="text-[10px]"><Eye className="h-2.5 w-2.5 mr-0.5" />Live</Badge> : <Badge variant="secondary" className="text-[10px]"><EyeOff className="h-2.5 w-2.5 mr-0.5" />Draft</Badge>}
                <Badge variant="outline" className="text-[10px]">{a.body.split(/\s+/).length} so'z</Badge>
              </div>
            </div>
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" className="h-8" onClick={() => { setEditing(a); setOpen(true); }}><Pencil className="h-3 w-3" /></Button>
              <Button size="sm" variant="outline" className="h-8" onClick={() => upsert.mutate({ id: a.id, title: a.title, summary: a.summary ?? "", body: a.body, image_url: a.image_url, source_url: a.source_url, language: a.language, hashtags: a.hashtags, is_published: !a.is_published })}>
                {a.is_published ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              </Button>
              <Button size="sm" variant="outline" className="h-8 text-destructive" onClick={() => { if (confirm("O'chirish?")) remove.mutate(a.id); }}><Trash2 className="h-3 w-3" /></Button>
            </div>
          </div>
        ))}
      </div>
      {open && <WikiDialog open={open} onOpenChange={setOpen} initial={editing} />}
    </AdminLayout>
  );
}
