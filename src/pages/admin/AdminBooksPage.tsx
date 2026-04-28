import { useState } from "react";
import { Loader2, Plus, Trash2, Eye, EyeOff, Upload, FileText, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  useAdminBooks,
  useUpsertBook,
  useDeleteBook,
  uploadBookFile,
  type Book,
} from "@/hooks/useBooks";

interface Draft {
  id?: string;
  title: string;
  author: string;
  description: string;
  category: string;
  difficulty: string;
  cover_image_url: string;
  pdf_url: string;
  storage_path: string;
  page_count: number | null;
  file_size_bytes: number | null;
  is_published: boolean;
}

const EMPTY: Draft = {
  title: "",
  author: "",
  description: "",
  category: "general",
  difficulty: "medium",
  cover_image_url: "",
  pdf_url: "",
  storage_path: "",
  page_count: null,
  file_size_bytes: null,
  is_published: false,
};

export default function AdminBooksPage() {
  const { data: books, isLoading } = useAdminBooks();
  const upsert = useUpsertBook();
  const del = useDeleteBook();

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  function startNew() {
    setDraft(EMPTY);
    setOpen(true);
  }

  function startEdit(book: Book) {
    setDraft({
      id: book.id,
      title: book.title,
      author: book.author ?? "",
      description: book.description ?? "",
      category: book.category,
      difficulty: book.difficulty,
      cover_image_url: book.cover_image_url ?? "",
      pdf_url: book.pdf_url,
      storage_path: book.storage_path ?? "",
      page_count: book.page_count,
      file_size_bytes: book.file_size_bytes,
      is_published: book.is_published,
    });
    setOpen(true);
  }

  async function handlePdfUpload(file: File) {
    if (file.size > 200 * 1024 * 1024) {
      toast.error("PDF 200MB dan oshmasligi kerak");
      return;
    }
    setUploadingPdf(true);
    try {
      const { path, url } = await uploadBookFile(file, "pdf");
      // Try to read page count via pdfjs (best-effort)
      let pageCount: number | null = null;
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
        const arrayBuffer = await file.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: arrayBuffer }).promise;
        pageCount = doc.numPages;
      } catch {/* ignore */}

      setDraft((d) => ({
        ...d,
        pdf_url: url,
        storage_path: path,
        file_size_bytes: file.size,
        page_count: pageCount,
        title: d.title || file.name.replace(/\.pdf$/i, ""),
      }));
      toast.success("PDF yuklandi");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Yuklashda xatolik");
    } finally {
      setUploadingPdf(false);
    }
  }

  async function handleCoverUpload(file: File) {
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Muqova 2MB dan oshmasligi kerak");
      return;
    }
    setUploadingCover(true);
    try {
      const { url } = await uploadBookFile(file, "cover");
      setDraft((d) => ({ ...d, cover_image_url: url }));
      toast.success("Muqova yuklandi");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Yuklashda xatolik");
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleSave(publish: boolean) {
    if (!draft.title || !draft.pdf_url) {
      toast.error("Sarlavha va PDF talab qilinadi");
      return;
    }
    await upsert.mutateAsync({
      ...draft,
      is_published: publish,
      author: draft.author || null,
      description: draft.description || null,
      cover_image_url: draft.cover_image_url || null,
      storage_path: draft.storage_path || null,
    } as any);
    setOpen(false);
    setDraft(EMPTY);
  }

  async function togglePublish(b: Book) {
    await upsert.mutateAsync({
      id: b.id,
      title: b.title,
      pdf_url: b.pdf_url,
      is_published: !b.is_published,
      published_at: !b.is_published ? new Date().toISOString() : null,
    } as any);
  }

  return (
    <AdminLayout title="Kitoblar (Books)">
      <div className="max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {books?.length ?? 0} ta kitob — admin tomonidan yuklanadi, foydalanuvchilar o'qiy oladi.
          </p>
          <Button onClick={startNew} className="rounded-full">
            <Plus className="h-4 w-4 mr-1.5" /> Yangi kitob
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {books?.map((b) => (
              <Card key={b.id} className="p-4 flex gap-4">
                <div className="w-16 h-24 rounded-lg bg-muted shrink-0 overflow-hidden flex items-center justify-center">
                  {b.cover_image_url ? (
                    <img src={b.cover_image_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <FileText className="h-6 w-6 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm truncate">{b.title}</h3>
                      {b.author && <p className="text-xs text-muted-foreground truncate">{b.author}</p>}
                    </div>
                    <Badge variant={b.is_published ? "default" : "secondary"} className="text-[10px]">
                      {b.is_published ? "Nashrda" : "Qoralama"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-2">
                    {b.page_count && <span>{b.page_count} bet</span>}
                    {b.file_size_bytes && <span>{(b.file_size_bytes / 1024 / 1024).toFixed(1)} MB</span>}
                  </div>
                  <div className="flex items-center gap-1.5 mt-3">
                    <Button size="sm" variant="outline" className="h-7 text-xs rounded-full" onClick={() => startEdit(b)}>
                      Tahrirlash
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 rounded-full" onClick={() => togglePublish(b)}>
                      {b.is_published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0 rounded-full text-destructive"
                      onClick={() => {
                        if (confirm(`"${b.title}" o'chirilsinmi?`)) del.mutate(b);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{draft.id ? "Kitobni tahrirlash" : "Yangi kitob"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {/* PDF upload */}
              <div>
                <Label>PDF fayl *</Label>
                <label className="mt-1.5 flex items-center justify-center gap-2 p-4 border-2 border-dashed border-border rounded-xl hover:border-primary/50 cursor-pointer transition-colors">
                  {uploadingPdf ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4 text-muted-foreground" />
                  )}
                  <span className="text-sm">
                    {draft.pdf_url ? "PDF yuklandi ✓ — almashtirish" : "PDF tanlang (max 200MB)"}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    disabled={uploadingPdf}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handlePdfUpload(f);
                      e.target.value = "";
                    }}
                  />
                </label>
                {draft.pdf_url && (
                  <p className="text-[11px] text-muted-foreground mt-1 truncate">
                    {draft.page_count ? `${draft.page_count} bet · ` : ""}
                    {draft.file_size_bytes ? `${(draft.file_size_bytes / 1024 / 1024).toFixed(1)} MB` : ""}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Sarlavha *</Label>
                  <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
                </div>
                <div>
                  <Label>Muallif</Label>
                  <Input value={draft.author} onChange={(e) => setDraft({ ...draft, author: e.target.value })} />
                </div>
              </div>

              <div>
                <Label>Tavsif</Label>
                <Textarea
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Kategoriya</Label>
                  <Select value={draft.category} onValueChange={(v) => setDraft({ ...draft, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">Umumiy</SelectItem>
                      <SelectItem value="fiction">Badiiy</SelectItem>
                      <SelectItem value="non-fiction">Ilmiy</SelectItem>
                      <SelectItem value="textbook">Darslik</SelectItem>
                      <SelectItem value="sat">SAT</SelectItem>
                      <SelectItem value="ielts">IELTS</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Daraja</Label>
                  <Select value={draft.difficulty} onValueChange={(v) => setDraft({ ...draft, difficulty: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">Oson</SelectItem>
                      <SelectItem value="medium">O'rta</SelectItem>
                      <SelectItem value="hard">Qiyin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Muqova rasmi</Label>
                <div className="flex gap-2 mt-1.5">
                  <label className="flex-1 flex items-center justify-center gap-2 p-3 border-2 border-dashed border-border rounded-xl hover:border-primary/50 cursor-pointer transition-colors">
                    {uploadingCover ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4 text-muted-foreground" />}
                    <span className="text-xs">{draft.cover_image_url ? "Almashtirish" : "Rasm tanlang (max 2MB)"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingCover}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleCoverUpload(f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {draft.cover_image_url && (
                    <img src={draft.cover_image_url} alt="" className="w-16 h-16 object-cover rounded-lg" />
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => handleSave(false)} disabled={upsert.isPending} className="rounded-full">
                  Qoralama saqlash
                </Button>
                <Button onClick={() => handleSave(true)} disabled={upsert.isPending} className="rounded-full">
                  {upsert.isPending && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
                  Nashr qilish
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
