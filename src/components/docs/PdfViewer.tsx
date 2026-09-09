import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import "pdfjs-dist/web/pdf_viewer.css";
import { getPdfjs } from "@/lib/pdfText";
import { cn } from "@/lib/utils";

type PDFDocumentProxy = Awaited<ReturnType<Awaited<ReturnType<typeof getPdfjs>>["getDocument"]>["promise"]>;

interface PageProps {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  width: number;
  onVisible: (page: number) => void;
}

/** One PDF page: canvas for the artwork, a real pdf.js text layer for selection. */
function PdfPage({ pdf, pageNumber, width, onVisible }: PageProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [rendered, setRendered] = useState(false);
  const [inView, setInView] = useState(pageNumber <= 2);
  const [size, setSize] = useState({ w: width, h: width * 1.414 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          onVisible(pageNumber);
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [onVisible, pageNumber]);

  useEffect(() => {
    if (!inView || !width) return;
    let cancelled = false;
    let task: { cancel: () => void } | null = null;

    (async () => {
      const page = await pdf.getPage(pageNumber);
      if (cancelled) return;

      const base = page.getViewport({ scale: 1 });
      const scale = width / base.width;
      const viewport = page.getViewport({ scale });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      setSize({ w: viewport.width, h: viewport.height });

      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);

      task = page.render({ canvasContext: ctx, viewport });
      await (task as unknown as { promise: Promise<void> }).promise.catch(() => undefined);
      if (cancelled) return;

      const textContainer = textRef.current;
      if (textContainer) {
        textContainer.innerHTML = "";
        textContainer.style.setProperty("--scale-factor", String(scale));
        textContainer.style.width = `${viewport.width}px`;
        textContainer.style.height = `${viewport.height}px`;
        const pdfjs = await getPdfjs();
        const layer = new pdfjs.TextLayer({
          textContentSource: page.streamTextContent(),
          container: textContainer,
          viewport,
        });
        await layer.render().catch(() => undefined);
      }

      if (!cancelled) setRendered(true);
    })();

    return () => {
      cancelled = true;
      task?.cancel?.();
    };
  }, [inView, pdf, pageNumber, width]);

  return (
    <div
      ref={wrapRef}
      data-pdf-page={pageNumber}
      className="relative mx-auto bg-white rounded-lg overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_24px_-12px_rgba(0,0,0,0.18)]"
      style={{ width: size.w, height: size.h }}
    >
      <canvas ref={canvasRef} className="block" />
      <div ref={textRef} className="textLayer absolute inset-0" />
      {!rendered && (
        <div className="absolute inset-0 flex items-center justify-center bg-white">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground/50" />
        </div>
      )}
    </div>
  );
}

interface Props {
  url: string;
  className?: string;
  onPageChange?: (page: number, total: number) => void;
}

export function PdfViewer({ url, className, onPageChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [width, setWidth] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await getPdfjs();
        const doc = await pdfjs.getDocument({ url, isEvalSupported: false }).promise;
        if (!cancelled) setPdf(doc);
      } catch {
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [url]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      setWidth(Math.min(Math.max(w - 8, 240), 980));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (error) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center">
        <p className="text-[13.5px] text-muted-foreground">Faylni ochib bo'lmadi.</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cn("h-full overflow-y-auto px-3 py-4 space-y-4", className)}>
      {!pdf || !width ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        Array.from({ length: pdf.numPages }, (_, i) => (
          <PdfPage
            key={i + 1}
            pdf={pdf}
            pageNumber={i + 1}
            width={width}
            onVisible={(p) => onPageChange?.(p, pdf.numPages)}
          />
        ))
      )}
    </div>
  );
}
