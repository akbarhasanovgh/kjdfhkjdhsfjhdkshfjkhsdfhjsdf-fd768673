import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Loader2, PenLine, Plus, Trash2, Upload } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useDocs, useCreateDoc, useDeleteDoc, splitIntoBlocks, type NewBlockInput } from "@/hooks/useDocs";
import { extractPdf } from "@/lib/pdfText";
import { useSEO } from "@/hooks/useSEO";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const MAX_FILE_SIZE = 20 * 1024 * 1024;

export default function DocsPage() {
  useSEO({
    title: "Docs — sehrli hujjat | EduPath",
    description: "Darslikni yuklang yoki o'zingiz yozing: har bir jumlani belgilang, tushuntirish va grafik oling.",
  });

  const navigate = useNavigate();
  const { data: docs = [], isLoading } = useDocs();
  const createDoc = useCreateDoc();
  const deleteDoc = useDeleteDoc();
  const fileRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);

  const openDoc = useCallback((id: string) => navigate(`/docs/${id}`), [navigate]);

  const handlePdf = useCallback(
    async (file: File) => {
      if (file.size > MAX_FILE_SIZE) {
        toast({ title: "Fayl juda katta", description: "20MB dan oshmasligi kerak.", variant: "destructive" });
        return;
      }
      setParsing(true);
      try {
        const { pages, truncated } = await extractPdf(file, (p, total) => setProgress(`${p} / ${total} sahifa`));

        if (!pages.length) {
          toast({
            title: "Matn topilmadi",
            description: "Bu PDF skanerlangan bo'lishi mumkin. Matnni qo'lda joylashtiring.",
            variant: "destructive",
          });
          return;
        }

        setProgress("Saqlanmoqda...");
        const doc = await createDoc.mutateAsync({
          title: title.trim() || file.name.replace(/\.pdf$/i, ""),
          sourceType: "pdf",
          pages: pages as NewBlockInput[][],
          file,
        });
        if (truncated) toast({ title: "Dastlabki 80 sahifa yuklandi" });
        setOpen(false);
        openDoc(doc.id);
      } catch (e) {
        console.error(e);
        toast({ title: "Hujjatni o'qib bo'lmadi", variant: "destructive" });
      } finally {
        setParsing(false);
        setProgress(null);
      }
    },
    [createDoc, openDoc, title],
  );

  const handleText = useCallback(async () => {
    const blocks = splitIntoBlocks(text);
    if (!blocks.length) {
      toast({ title: "Matn bo'sh", variant: "destructive" });
      return;
    }
    setParsing(true);
    try {
      const doc = await createDoc.mutateAsync({
        title: title.trim() || blocks[0].slice(0, 60),
        sourceType: "text",
        pages: [blocks.map((content) => ({ content, type: "text" as const }))],
      });
      setOpen(false);
      setText("");
      setTitle("");
      openDoc(doc.id);
    } catch {
      toast({ title: "Saqlab bo'lmadi", variant: "destructive" });
    } finally {
      setParsing(false);
    }
  }, [createDoc, openDoc, text, title]);

  const handleBlank = useCallback(async () => {
    setParsing(true);
    try {
      const doc = await createDoc.mutateAsync({
        title: title.trim() || "Nomsiz hujjat",
        sourceType: "blank",
        pages: [[{ content: "", type: "text" as const }]],
      });
      setOpen(false);
      setTitle("");
      openDoc(doc.id);
    } catch {
      toast({ title: "Saqlab bo'lmadi", variant: "destructive" });
    } finally {
      setParsing(false);
    }
  }, [createDoc, openDoc, title]);

  return (
    <SidebarLayout>
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 py-6 sm:py-10">
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h1 className="text-[26px] sm:text-[34px] font-semibold tracking-[-0.04em]">Docs</h1>
            <p className="text-[14px] text-muted-foreground mt-1">
              Darslikni yuklang yoki o'zingiz yozing — har bir jumla tirik bo'ladi.
            </p>
          </div>
          <Button onClick={() => setOpen(true)} className="h-10 rounded-full px-4 shrink-0">
            <Plus className="h-4 w-4 mr-1.5" />
            Yangi
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : docs.length === 0 ? (
          <button
            onClick={() => setOpen(true)}
            className={cn(
              "w-full rounded-2xl border border-dashed border-border p-10 sm:p-16 text-center",
              "transition-all duration-200 hover:border-primary hover:-translate-y-1",
            )}
          >
            <Upload className="h-6 w-6 mx-auto text-muted-foreground mb-3" />
            <p className="text-[15px] font-medium">Birinchi hujjatingizni yarating</p>
            <p className="text-[13.5px] text-muted-foreground mt-1">PDF, matn yoki bo'sh varaq</p>
          </button>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className={cn(
                  "group relative rounded-2xl border border-border bg-card p-4",
                  "transition-all duration-200 hover:border-primary hover:-translate-y-1",
                )}
              >
                <button onClick={() => openDoc(doc.id)} className="w-full text-left">
                  <FileText className="h-5 w-5 text-muted-foreground mb-3" />
                  <p className="text-[15px] font-semibold tracking-tight line-clamp-2">{doc.title}</p>
                  <p className="text-[12.5px] text-muted-foreground mt-1">
                    {doc.source_type === "pdf"
                      ? `PDF · ${doc.page_count} sahifa`
                      : doc.source_type === "blank"
                        ? "Qo'lda yozilgan"
                        : "Matn"}
                  </p>
                </button>
                <button
                  onClick={() => deleteDoc.mutate(doc.id)}
                  className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                  aria-label="O'chirish"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={(v) => !parsing && setOpen(v)}>
        <DialogContent className="rounded-2xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-[19px] tracking-tight">Yangi hujjat</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Sarlavha (ixtiyoriy)"
              className="h-11 rounded-xl"
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) handlePdf(f);
                }}
              />
              <Button
                variant="outline"
                disabled={parsing}
                onClick={() => fileRef.current?.click()}
                className="h-11 rounded-xl"
              >
                {parsing && progress ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4 mr-2" />
                )}
                {progress ?? "PDF yuklash"}
              </Button>
              <Button variant="outline" disabled={parsing} onClick={handleBlank} className="h-11 rounded-xl">
                <PenLine className="h-4 w-4 mr-2" />
                Bo'sh varaq
              </Button>
            </div>

            <div className="flex items-center gap-3 text-[12px] text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              yoki matn joylashtiring
              <span className="h-px flex-1 bg-border" />
            </div>

            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Matnni bu yerga joylashtiring..."
              className="min-h-[120px] rounded-xl resize-none"
            />
            <Button onClick={handleText} disabled={parsing || !text.trim()} className="w-full h-11 rounded-xl">
              {parsing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Hujjat yaratish
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </SidebarLayout>
  );
}
