import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, ArrowLeft, Highlighter, Loader2, Presentation, PanelRightClose, PanelRightOpen } from "lucide-react";
import { motion } from "framer-motion";

import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { useBook, useBookProgress, useSaveBookProgress, type BookHighlight } from "@/hooks/useBooks";
import { StorySelectionLookup } from "@/components/experiments/StorySelectionLookup";
import { BookDrawingPane } from "@/components/learning/BookDrawingPane";
import { useBoardStore } from "@/stores/boardStore";
import { useSEO } from "@/hooks/useSEO";
import { useDebounce } from "@/hooks/useDebounce";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// Lazy pdf.js load (matches PdfViewerWidget pattern)
let pdfjsLib: typeof import("pdfjs-dist") | null = null;
const getPdfjs = async () => {
  if (!pdfjsLib) {
    pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
  }
  return pdfjsLib;
};

export default function BookReaderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: book, isLoading } = useBook(id);
  const { data: progress } = useBookProgress(id);
  const saveProgress = useSaveBookProgress();
  const addWidget = useBoardStore((s) => s.addWidget);
  const boards = useBoardStore((s) => s.boards);
  const setActiveBoard = useBoardStore((s) => s.setActiveBoard);
  const createBoard = useBoardStore((s) => s.createBoard);

  useSEO({
    title: book?.title ? `${book.title} — Kitoblar` : "Kitob",
    description: book?.description || "EduPath kitob o'qish — belgilang, lug'atga qo'shing, doskada yozing.",
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const pdfDocRef = useRef<any>(null);

  // Eagerly read last page from localStorage so we don't flash page 1
  const lsKey = id ? `book-last-page:${id}` : null;
  const readLsPage = (key: string | null) => {
    if (!key) return 1;
    try {
      const v = parseInt(localStorage.getItem(key) || "", 10);
      return !isNaN(v) && v >= 1 ? v : 1;
    } catch { return 1; }
  };

  const [page, setPage] = useState(() => readLsPage(lsKey));
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1.2);
  const [pageLoading, setPageLoading] = useState(true);
  const [highlightMode, setHighlightMode] = useState(false);
  const isMobile = useIsMobile();
  // Drawer defaults closed on phones — they don't get a useful split layout.
  // Use a lazy initial check so we don't briefly open on first paint.
  const [drawOpen, setDrawOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth >= 768;
  });
  const hydratedFromLsRef = useRef(false);
  const hydratedFromServerRef = useRef(false);

  // Highlights are kept in local state, debounced into Supabase
  const [highlights, setHighlights] = useState<BookHighlight[]>([]);
  const debouncedHighlights = useDebounce(highlights, 1500);
  const debouncedPage = useDebounce(page, 800);

  // If id wasn't ready at first render, hydrate from localStorage once it is
  useEffect(() => {
    if (!lsKey || hydratedFromLsRef.current) return;
    hydratedFromLsRef.current = true;
    const lsPage = readLsPage(lsKey);
    if (lsPage > 1) setPage(lsPage);
  }, [lsKey]);

  // Init from server progress (overrides localStorage if newer/larger)
  useEffect(() => {
    if (!progress || hydratedFromServerRef.current) return;
    hydratedFromServerRef.current = true;
    const lsPage = readLsPage(lsKey);
    const serverPage = progress.last_page && progress.last_page >= 1 ? progress.last_page : 1;
    // Take the larger (most recent) of the two so we never go backwards
    const target = Math.max(lsPage, serverPage);
    if (target > 1) setPage(target);
    if (Array.isArray(progress.highlights)) setHighlights(progress.highlights);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress?.id]);

  // Persist current page to localStorage immediately + Supabase (debounced)
  useEffect(() => {
    if (lsKey) {
      try { localStorage.setItem(lsKey, String(page)); } catch {}
    }
  }, [page, lsKey]);

  useEffect(() => {
    if (!book?.id) return;
    if (debouncedPage < 1) return;
    if (progress && debouncedPage === progress.last_page) return;
    saveProgress.mutate({ book_id: book.id, last_page: debouncedPage });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedPage, book?.id]);

  useEffect(() => {
    if (!book?.id) return;
    if (!hydratedFromServerRef.current && debouncedHighlights.length === 0) return;
    saveProgress.mutate({ book_id: book.id, highlights: debouncedHighlights });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedHighlights, book?.id]);

  // Flush latest page to server on tab hide / unmount so we never lose it
  const pageRef = useRef(page);
  useEffect(() => { pageRef.current = page; }, [page]);
  useEffect(() => {
    if (!book?.id) return;
    const flush = () => {
      const p = pageRef.current;
      if (p < 1) return;
      if (progress && p === progress.last_page) return;
      saveProgress.mutate({ book_id: book.id, last_page: p });
    };
    const onVis = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVis);
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book?.id]);

  // Load PDF document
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
        toast.error("Kitobni yuklab bo'lmadi");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [book?.pdf_url]);

  // Render current page (canvas + text layer)
  useEffect(() => {
    const doc = pdfDocRef.current;
    if (!doc || !canvasRef.current || !textLayerRef.current) return;
    let cancelled = false;
    setPageLoading(true);

    (async () => {
      try {
        const pdfjs = await getPdfjs();
        const pg = await doc.getPage(page);
        if (cancelled) return;

        // Fit-to-width on mobile so the page never overflows the viewport.
        // We compute an effective scale from the container's inner width.
        let effectiveScale = scale;
        if (isMobile && containerRef.current) {
          const baseViewport = pg.getViewport({ scale: 1 });
          // Account for horizontal padding (px-2 = 8px each side)
          const available = Math.max(280, containerRef.current.clientWidth - 16);
          effectiveScale = available / baseViewport.width;
        }

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pg.getViewport({ scale: effectiveScale * dpr });
        const cssViewport = pg.getViewport({ scale: effectiveScale });

        const canvas = canvasRef.current!;
        const ctx = canvas.getContext("2d")!;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.width = `${cssViewport.width}px`;
        canvas.style.height = `${cssViewport.height}px`;
        await pg.render({ canvasContext: ctx, viewport }).promise;
        if (cancelled) return;

        // Text layer for selection
        const textLayerDiv = textLayerRef.current!;
        textLayerDiv.innerHTML = "";
        textLayerDiv.style.width = `${cssViewport.width}px`;
        textLayerDiv.style.height = `${cssViewport.height}px`;
        textLayerDiv.style.setProperty("--scale-factor", String(effectiveScale));

        const textContent = await pg.getTextContent();
        if (cancelled) return;

        const TextLayerCtor: any = (pdfjs as any).TextLayer;
        if (TextLayerCtor) {
          const tl = new TextLayerCtor({
            textContentSource: textContent,
            container: textLayerDiv,
            viewport: cssViewport,
          });
          await tl.render();
        } else if ((pdfjs as any).renderTextLayer) {
          await (pdfjs as any).renderTextLayer({
            textContentSource: textContent,
            container: textLayerDiv,
            viewport: cssViewport,
          }).promise;
        }
        if (cancelled) return;
        setPageLoading(false);
      } catch (err) {
        console.error("Page render error:", err);
        setPageLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, scale, totalPages, isMobile, drawOpen]);

  // Re-apply highlights when page or list changes
  useEffect(() => {
    if (!textLayerRef.current || pageLoading) return;
    const layer = textLayerRef.current;
    const pageHls = highlights.filter((h) => h.page === page);
    if (pageHls.length === 0) return;

    const spans = layer.querySelectorAll("span");
    pageHls.forEach((hl) => {
      spans.forEach((span) => {
        if (span.dataset.hlApplied === hl.id) return;
        const txt = span.textContent || "";
        if (!txt.trim()) return;
        if (hl.text.toLowerCase().includes(txt.trim().toLowerCase()) && txt.trim().length > 1) {
          span.dataset.hlApplied = hl.id;
          span.classList.add("book-hl");
        }
      });
    });
  }, [highlights, page, pageLoading]);

  const addHighlight = useCallback(
    (text: string) => {
      const hl: BookHighlight = {
        id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        page,
        text,
        color: "yellow",
        createdAt: new Date().toISOString(),
      };
      setHighlights((prev) => [...prev, hl]);
      toast.success("Belgilandi");
    },
    [page],
  );

  // Open this book inside a doska board as a widget
  const openInDoska = useCallback(() => {
    if (!book) return;
    let boardId = boards[0]?.id;
    if (!boardId) {
      boardId = createBoard("Yangi doska");
    }
    setActiveBoard(boardId);
    addWidget("book", { bookId: book.id });
    toast.success("Doskaga qo'shildi");
    navigate(`/learning/board/${boardId}`);
  }, [book, boards, createBoard, setActiveBoard, addWidget, navigate]);

  if (isLoading) {
    return (
      <SidebarLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  if (!book) {
    return (
      <SidebarLayout>
        <div className="max-w-xl mx-auto py-16 text-center">
          <p className="text-muted-foreground mb-4">Kitob topilmadi</p>
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/learning/books"><ArrowLeft className="h-4 w-4 mr-1" /> Kitoblar</Link>
          </Button>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="flex flex-col h-[calc(100vh-3.5rem)] pb-16 md:pb-0">
        {/* Top toolbar */}
        <div className="border-b border-border/60 bg-card/50 backdrop-blur-xl">
          <div className="flex items-center justify-between px-3 sm:px-6 py-2 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/learning/books")}
                className="rounded-full h-8 w-8 p-0 shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div className="min-w-0">
                <h1 className="text-sm font-semibold truncate">{book.title}</h1>
                {book.author && <p className="text-[11px] text-muted-foreground truncate">{book.author}</p>}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant={highlightMode ? "default" : "ghost"}
                size="sm"
                onClick={() => setHighlightMode((v) => !v)}
                className={cn(
                  "rounded-full h-8 px-3 gap-1.5",
                  highlightMode && "bg-yellow-400/90 hover:bg-yellow-400 text-yellow-950"
                )}
                title="Belgilagich rejimi"
              >
                <Highlighter className="h-3.5 w-3.5" />
                <span className="hidden sm:inline text-xs">Belgilash</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDrawOpen((v) => !v)}
                className="rounded-full h-8 px-3 gap-1.5"
                title="Daftarcha"
              >
                {drawOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline text-xs">Daftarcha</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={openInDoska}
                className="rounded-full h-8 px-3 gap-1.5"
                title="Doskada ochish"
              >
                <Presentation className="h-3.5 w-3.5" />
                <span className="hidden sm:inline text-xs">Doskada ochish</span>
              </Button>
            </div>
          </div>

          {/* Page nav */}
          <div className="flex items-center justify-center gap-2 pb-2 px-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="rounded-full h-7 w-7 p-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <PageJumper page={page} totalPages={totalPages} onJump={(p) => setPage(p)} />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="rounded-full h-7 w-7 p-0"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <div className="w-px h-4 bg-border mx-1" />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setScale((s) => Math.max(0.6, s - 0.2))}
              className="rounded-full h-7 w-7 p-0"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </Button>
            <span className="text-[11px] text-muted-foreground tabular-nums min-w-[36px] text-center">
              {Math.round(scale * 100)}%
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setScale((s) => Math.min(2.5, s + 0.2))}
              className="rounded-full h-7 w-7 p-0"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Reader + Drawing pane (split) */}
        <div className="flex-1 flex min-h-0">
          {/* Reader */}
          <motion.div
            layout
            transition={{ type: "spring", stiffness: 280, damping: 30 }}
            className={cn(
              "overflow-auto bg-muted/30 px-2 sm:px-6 py-6 relative",
              drawOpen ? "flex-1 lg:flex-[1_1_55%]" : "flex-1"
            )}
            ref={containerRef}
          >
            <div className="mx-auto relative" style={{ width: "fit-content" }}>
              {pageLoading && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              )}
              <canvas ref={canvasRef} className="shadow-2xl rounded-sm bg-white block" />
              <div
                ref={textLayerRef}
                className={cn(
                  "textLayer absolute inset-0 leading-none",
                  highlightMode && "highlight-mode"
                )}
              />
            </div>

            <StorySelectionLookup
              containerRef={containerRef}
              examType="general"
              sourceContext={`${book.title} — ${page}-bet`}
            />
          </motion.div>

          {/* Drawing pane */}
          {drawOpen && (
            <motion.aside
              initial={{ x: 60, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="hidden lg:flex w-[45%] min-w-[320px] border-l border-border/60 shrink-0"
            >
              <BookDrawingPane storageKey={book.id} documentTitle={book.title} className="w-full" />
            </motion.aside>
          )}
        </div>

        {/* Mobile drawing drawer — only when user explicitly enables it */}
        {drawOpen && isMobile && (
          <div className="lg:hidden border-t border-border/60 h-[34vh] shrink-0">
            <BookDrawingPane storageKey={book.id} documentTitle={book.title} className="w-full h-full" />
          </div>
        )}
      </div>

      {/* Inline styles for pdf.js text layer */}
      <style>{`
        .textLayer {
          position: absolute;
          text-align: initial;
          inset: 0;
          overflow: hidden;
          opacity: 1;
          line-height: 1;
          text-size-adjust: none;
          forced-color-adjust: none;
          transform-origin: 0 0;
          z-index: 2;
          color: transparent;
        }
        .textLayer span,
        .textLayer br {
          color: transparent;
          position: absolute;
          white-space: pre;
          cursor: text;
          transform-origin: 0% 0%;
        }
        .textLayer ::selection {
          background: rgba(0, 100, 255, 0.25);
        }
        .textLayer.highlight-mode ::selection {
          background: rgba(250, 204, 21, 0.55);
        }
        .textLayer .book-hl {
          background-color: rgba(250, 204, 21, 0.45);
          border-radius: 2px;
        }
      `}</style>
    </SidebarLayout>
  );
}

function PageJumper({ page, totalPages, onJump }: { page: number; totalPages: number; onJump: (p: number) => void }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(String(page));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!editing) setVal(String(page)); }, [page, editing]);
  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commit = () => {
    const n = parseInt(val, 10);
    if (!isNaN(n) && n >= 1 && n <= totalPages && n !== page) onJump(n);
    else setVal(String(page));
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="inline-flex items-center gap-1 text-xs font-medium tabular-nums">
        <input
          ref={inputRef}
          type="number"
          min={1}
          max={totalPages}
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); commit(); }
            else if (e.key === "Escape") { setVal(String(page)); setEditing(false); }
          }}
          className="w-12 h-6 px-1.5 text-xs text-center bg-background border border-foreground/20 rounded-md outline-none focus:border-primary tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span className="text-muted-foreground">/ {totalPages || "..."}</span>
      </div>
    );
  }

  return (
    <button
      onClick={() => setEditing(true)}
      className="text-xs font-medium tabular-nums min-w-[80px] text-center px-2 py-1 rounded-md hover:bg-accent transition-colors"
      title="Sahifaga o'tish"
    >
      {page} / {totalPages || "..."}
    </button>
  );
}
