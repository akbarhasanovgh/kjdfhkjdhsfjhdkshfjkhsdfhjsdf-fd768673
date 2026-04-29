import { useEffect, useRef, useState, useCallback } from "react";
import { useBoardStore } from "@/stores/boardStore";
import { usePublishedBooks, useBook } from "@/hooks/useBooks";
import { BookOpen, ChevronLeft, ChevronRight, Search, ArrowLeft, Loader2 } from "lucide-react";
import { BookPdfThumb } from "@/components/learning/BookPdfThumb";

let pdfjsLib: typeof import("pdfjs-dist") | null = null;
const getPdfjs = async () => {
  if (!pdfjsLib) {
    pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
  }
  return pdfjsLib;
};

/**
 * Doska "Kitoblar" widget — pick one of the platform's books
 * and read it inside the doska. No highlight/AI tools — the doska
 * itself provides drawing.
 */
export function BookWidget({ widgetId }: { widgetId: string }) {
  const widget = useBoardStore((s) => s.widgets.find((w) => w.id === widgetId));
  const updateWidget = useBoardStore((s) => s.updateWidget);
  const bookId = (widget?.config?.bookId as string) || "";

  if (!bookId) {
    return (
      <BookPicker
        onPick={(id) => updateWidget(widgetId, { config: { ...widget?.config, bookId: id, page: 1 } })}
      />
    );
  }

  return (
    <BookReader
      bookId={bookId}
      initialPage={(widget?.config?.page as number) || 1}
      onPageChange={(p) => updateWidget(widgetId, { config: { ...widget?.config, page: p } })}
      onClear={() => updateWidget(widgetId, { config: { ...widget?.config, bookId: "", page: 1 } })}
    />
  );
}

/* ---------------- Picker ---------------- */
function BookPicker({ onPick }: { onPick: (id: string) => void }) {
  const { data: books, isLoading } = usePublishedBooks();
  const [q, setQ] = useState("");
  const filtered = (books ?? []).filter((b) =>
    [b.title, b.author ?? ""].some((s) => s.toLowerCase().includes(q.toLowerCase())),
  );

  return (
    <div className="flex flex-col h-full w-full">
      <div className="px-3 py-2 border-b border-foreground/10 flex items-center gap-2 shrink-0">
        <BookOpen className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-[11px] font-bold">Kitob tanlang</span>
      </div>
      <div className="px-3 py-2 border-b border-foreground/10 shrink-0">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Kitob qidirish..."
            className="w-full h-8 pl-8 pr-3 rounded-lg bg-muted text-xs focus:outline-none focus:ring-2 focus:ring-foreground/20"
          />
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto p-3">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-xs text-muted-foreground">Hech narsa topilmadi</div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {filtered.map((b) => (
              <button
                key={b.id}
                onClick={() => onPick(b.id)}
                className="group text-left"
              >
                <div className="aspect-[2/3] rounded-lg overflow-hidden bg-muted shadow-sm group-hover:shadow-md group-hover:-translate-y-0.5 transition-all">
                  {b.cover_image_url ? (
                    <img src={b.cover_image_url} alt={b.title} loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <BookPdfThumb pdfUrl={b.pdf_url} alt={b.title} />
                  )}
                </div>
                <div className="mt-1.5">
                  <p className="text-[11px] font-semibold line-clamp-2 leading-tight">{b.title}</p>
                  {b.author && <p className="text-[10px] text-muted-foreground truncate mt-0.5">{b.author}</p>}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Reader ---------------- */
function BookReader({
  bookId,
  initialPage,
  onPageChange,
  onClear,
}: {
  bookId: string;
  initialPage: number;
  onPageChange: (p: number) => void;
  onClear: () => void;
}) {
  const { data: book } = useBook(bookId);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pdfDocRef = useRef<any>(null);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(0);
  const [pageLoading, setPageLoading] = useState(true);

  // Persist page
  useEffect(() => {
    onPageChange(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  // Load doc
  useEffect(() => {
    if (!book?.pdf_url) return;
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await getPdfjs();
        const doc = await pdfjs.getDocument(book.pdf_url).promise;
        if (cancelled) return;
        pdfDocRef.current = doc;
        setTotalPages(doc.numPages);
      } catch (err) {
        console.error("PDF load error:", err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [book?.pdf_url]);

  // Render page — fit to container width
  const render = useCallback(async () => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!doc || !canvas || !container) return;
    setPageLoading(true);
    try {
      const pg = await doc.getPage(page);
      const containerWidth = container.clientWidth - 16;
      const unscaled = pg.getViewport({ scale: 1 });
      const fitScale = containerWidth / unscaled.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = pg.getViewport({ scale: fitScale * dpr });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = `${unscaled.width * fitScale}px`;
      canvas.style.height = `${unscaled.height * fitScale}px`;
      const ctx = canvas.getContext("2d")!;
      await pg.render({ canvasContext: ctx, viewport }).promise;
    } catch (err) {
      console.error("Render error:", err);
    } finally {
      setPageLoading(false);
    }
  }, [page]);

  useEffect(() => {
    render();
  }, [render, totalPages]);

  // Re-render on resize
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(() => render());
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [render]);

  return (
    <div className="flex flex-col h-full w-full">
      {/* Header */}
      <div className="flex items-center justify-between px-2 py-1 border-b border-foreground/10 shrink-0 gap-2">
        <button
          onClick={onClear}
          className="h-6 w-6 flex items-center justify-center hover:bg-secondary/50 rounded transition-colors shrink-0"
          title="Boshqa kitob"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <p className="text-[11px] font-bold truncate">{book?.title ?? "Yuklanmoqda..."}</p>
        </div>
        <div className="w-6 shrink-0" />
      </div>

      {/* Pager */}
      <div className="flex items-center justify-center gap-1 py-1 px-2 border-b border-foreground/10 shrink-0">
        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page <= 1}
          className="h-6 w-6 flex items-center justify-center hover:bg-secondary/50 disabled:opacity-30 transition-colors"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <span className="text-[11px] font-bold tabular-nums min-w-[60px] text-center">
          {page} / {totalPages || "..."}
        </span>
        <button
          onClick={() => setPage((p) => Math.min(totalPages || p, p + 1))}
          disabled={page >= totalPages}
          className="h-6 w-6 flex items-center justify-center hover:bg-secondary/50 disabled:opacity-30 transition-colors"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Canvas */}
      <div ref={containerRef} className="flex-1 min-h-0 overflow-auto flex justify-center bg-secondary/20 p-2 relative">
        {pageLoading && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        )}
        <canvas ref={canvasRef} className="shadow-sm bg-white block" />
      </div>
    </div>
  );
}
