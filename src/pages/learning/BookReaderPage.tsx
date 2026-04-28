import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, ArrowLeft, Highlighter, Bot, Loader2, X, Send, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";

import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { useBook, useBookProgress, useSaveBookProgress, type BookHighlight } from "@/hooks/useBooks";
import { BookSelectionPopup } from "@/components/learning/BookSelectionPopup";
import { supabase } from "@/integrations/supabase/client";
import { useSEO } from "@/hooks/useSEO";
import { useDebounce } from "@/hooks/useDebounce";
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

interface BotMessage { role: "user" | "assistant"; content: string }

export default function BookReaderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: book, isLoading } = useBook(id);
  const { data: progress } = useBookProgress(id);
  const saveProgress = useSaveBookProgress();

  useSEO({
    title: book?.title ? `${book.title} — Kitoblar` : "Kitob",
    description: book?.description || "EduPath kitob o'qish — belgilang, lug'atga qo'shing, bot bilan suhbatlashing.",
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const pdfDocRef = useRef<any>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1.2);
  const [pageLoading, setPageLoading] = useState(true);
  const [highlightMode, setHighlightMode] = useState(false);

  // Highlights are kept in local state, debounced into Supabase
  const [highlights, setHighlights] = useState<BookHighlight[]>([]);
  const debouncedHighlights = useDebounce(highlights, 1500);
  const debouncedPage = useDebounce(page, 1500);

  // AI panel
  const [botOpen, setBotOpen] = useState(false);
  const [botMessages, setBotMessages] = useState<BotMessage[]>([]);
  const [botInput, setBotInput] = useState("");
  const [botLoading, setBotLoading] = useState(false);

  // Init from saved progress
  useEffect(() => {
    if (progress) {
      if (progress.last_page && progress.last_page !== page) setPage(progress.last_page);
      if (Array.isArray(progress.highlights)) setHighlights(progress.highlights);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress?.id]);

  // Persist progress (debounced)
  useEffect(() => {
    if (!book?.id || !progress) return;
    if (debouncedPage === progress.last_page) return;
    saveProgress.mutate({ book_id: book.id, last_page: debouncedPage });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedPage, book?.id]);

  useEffect(() => {
    if (!book?.id) return;
    saveProgress.mutate({ book_id: book.id, highlights: debouncedHighlights });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedHighlights, book?.id]);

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

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pg.getViewport({ scale: scale * dpr });
        const cssViewport = pg.getViewport({ scale });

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
        textLayerDiv.style.setProperty("--scale-factor", String(scale));

        const textContent = await pg.getTextContent();
        if (cancelled) return;

        // Use the new TextLayer class (pdfjs-dist 4.x)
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
  }, [page, scale, totalPages]);

  // Re-apply highlights when page or list changes
  useEffect(() => {
    if (!textLayerRef.current || pageLoading) return;
    // Wrap text on this page that matches stored highlights with a <mark>
    const layer = textLayerRef.current;
    const pageHls = highlights.filter((h) => h.page === page);
    if (pageHls.length === 0) return;

    // Walk text spans and highlight matches (simple substring match)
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

  // ───────────────── Bot integration ─────────────────
  const askBot = useCallback(
    async (initialQuestion?: string, contextText?: string) => {
      const userMessage = initialQuestion?.trim();
      if (!userMessage) return;

      const newUserMsg: BotMessage = {
        role: "user",
        content: contextText
          ? `Quyidagi parchani izohlab bering yoki tushuntiring:\n\n"${contextText}"\n\n${userMessage}`
          : userMessage,
      };
      const next = [...botMessages, newUserMsg];
      setBotMessages(next);
      setBotInput("");
      setBotOpen(true);
      setBotLoading(true);

      try {
        const { data, error } = await supabase.functions.invoke("ai-tutor", {
          body: {
            messages: [
              {
                role: "system",
                content:
                  "Siz EduPath Bot — o'quvchiga kitob o'qishda yordam beruvchi yordamchisiz. Faqat O'zbek tilida javob bering. Markdown, ** yoki ## ishlatmang. Aniq, tushunarli va qisqa javob bering.",
              },
              ...next.map((m) => ({ role: m.role, content: m.content })),
            ],
          },
        });
        if (error) throw error;
        const reply = (data?.reply || data?.content || data?.message || "Javob olinmadi").toString();
        setBotMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Bot bilan bog'lanib bo'lmadi");
        setBotMessages((prev) => [...prev, { role: "assistant", content: "Kechirasiz, hozir javob bera olmayapman." }]);
      } finally {
        setBotLoading(false);
      }
    },
    [botMessages],
  );

  const handleAskBotFromSelection = useCallback(
    (text: string) => {
      askBot("Bu nima ma'noni anglatadi va asosiy g'oyasi nima?", text);
    },
    [askBot],
  );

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
      <div className="flex flex-col h-[calc(100vh-3.5rem)]">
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
                onClick={() => setBotOpen((v) => !v)}
                className="rounded-full h-8 px-3 gap-1.5"
                title="Bot bilan suhbat"
              >
                <Bot className="h-3.5 w-3.5" />
                <span className="hidden sm:inline text-xs">Bot</span>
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
            <span className="text-xs font-medium tabular-nums min-w-[80px] text-center">
              {page} / {totalPages || "..."}
            </span>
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

        {/* Reader + Bot panel */}
        <div className="flex-1 flex min-h-0">
          {/* Reader */}
          <div className="flex-1 overflow-auto bg-muted/30 px-2 sm:px-6 py-6 relative" ref={containerRef}>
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

            <BookSelectionPopup
              containerRef={containerRef}
              onAskBot={handleAskBotFromSelection}
              onHighlight={(t) => {
                addHighlight(t);
                window.getSelection()?.removeAllRanges();
              }}
              sourceContext={`${book.title} — ${page}-bet`}
            />
          </div>

          {/* Bot side panel */}
          <AnimatePresence>
            {botOpen && (
              <motion.aside
                initial={{ x: 360, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 360, opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 28 }}
                className="w-[360px] max-w-full border-l border-border/60 bg-card/80 backdrop-blur-xl flex flex-col shrink-0"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-border/60">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-violet-500 flex items-center justify-center">
                      <Sparkles className="h-3.5 w-3.5 text-white" />
                    </div>
                    <span className="font-semibold text-sm">Bot</span>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setBotOpen(false)} className="h-7 w-7 p-0 rounded-full">
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {botMessages.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-8 leading-relaxed">
                      Matnni belgilab "Botdan so'rash" tugmasini bosing yoki pastdan savol yozing.
                    </p>
                  )}
                  {botMessages.map((m, i) => (
                    <div
                      key={i}
                      className={cn(
                        "rounded-2xl px-3 py-2 text-[13px] leading-relaxed max-w-[90%]",
                        m.role === "user"
                          ? "bg-foreground text-background ml-auto"
                          : "bg-muted text-foreground"
                      )}
                    >
                      {m.role === "assistant" ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none [&_p]:my-1">
                          <ReactMarkdown>{m.content}</ReactMarkdown>
                        </div>
                      ) : (
                        <span className="whitespace-pre-wrap">{m.content}</span>
                      )}
                    </div>
                  ))}
                  {botLoading && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      O'ylayapti...
                    </div>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (botInput.trim()) askBot(botInput);
                  }}
                  className="border-t border-border/60 p-3 flex items-center gap-2"
                >
                  <input
                    value={botInput}
                    onChange={(e) => setBotInput(e.target.value)}
                    placeholder="Savol yozing..."
                    className="flex-1 h-9 px-3 rounded-full bg-muted border-0 text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/30"
                    disabled={botLoading}
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={botLoading || !botInput.trim()}
                    className="h-9 w-9 p-0 rounded-full"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </form>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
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
