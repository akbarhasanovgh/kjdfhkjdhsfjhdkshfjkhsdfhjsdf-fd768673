import { useEffect, useRef, useState } from "react";
import { BookOpen } from "lucide-react";

let pdfjsLib: typeof import("pdfjs-dist") | null = null;
const getPdfjs = async () => {
  if (!pdfjsLib) {
    pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
  }
  return pdfjsLib;
};

// Two-tier cache: localStorage (survives reloads) → in-memory (fast hot path).
// Data URLs for a single PDF page at ~400px JPEG ≈ 30-80KB, so 9 books ≈ <1MB.
const LS_PREFIX = "bookcover:v1:";
const thumbCache = new Map<string, string>();
const lsGet = (key: string): string | null => {
  try { return localStorage.getItem(LS_PREFIX + key); } catch { return null; }
};
const lsSet = (key: string, val: string) => {
  try { localStorage.setItem(LS_PREFIX + key, val); } catch { /* quota — ignore */ }
};

interface Props {
  pdfUrl: string;
  alt?: string;
  className?: string;
}

/**
 * Renders the first page of a PDF as a thumbnail image.
 * Used as a fallback "auto-cover" when a Book has no cover_image_url.
 */
export function BookPdfThumb({ pdfUrl, alt, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dataUrl, setDataUrl] = useState<string | null>(() => {
    const mem = thumbCache.get(pdfUrl);
    if (mem) return mem;
    const ls = lsGet(pdfUrl);
    if (ls) { thumbCache.set(pdfUrl, ls); return ls; }
    return null;
  });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!pdfUrl || dataUrl) return;
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await getPdfjs();
        const doc = await pdfjs.getDocument(pdfUrl).promise;
        const pg = await doc.getPage(1);
        const viewport = pg.getViewport({ scale: 1 });
        // Target ~400px width
        const targetW = 400;
        const scale = targetW / viewport.width;
        const v = pg.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = v.width;
        canvas.height = v.height;
        const ctx = canvas.getContext("2d")!;
        await pg.render({ canvasContext: ctx, viewport: v }).promise;
        if (cancelled) return;
        const url = canvas.toDataURL("image/jpeg", 0.7);
        thumbCache.set(pdfUrl, url);
        lsSet(pdfUrl, url);
        setDataUrl(url);
      } catch (e) {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfUrl, dataUrl]);

  useEffect(() => {
    if (!pdfUrl || dataUrl) return;
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await getPdfjs();
        const doc = await pdfjs.getDocument(pdfUrl).promise;
        const pg = await doc.getPage(1);
        const viewport = pg.getViewport({ scale: 1 });
        // Target ~400px width
        const targetW = 400;
        const scale = targetW / viewport.width;
        const v = pg.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = v.width;
        canvas.height = v.height;
        const ctx = canvas.getContext("2d")!;
        await pg.render({ canvasContext: ctx, viewport: v }).promise;
        if (cancelled) return;
        const url = canvas.toDataURL("image/jpeg", 0.78);
        thumbCache.set(pdfUrl, url);
        setDataUrl(url);
      } catch (e) {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfUrl, dataUrl]);

  if (failed) {
    return (
      <div className={"w-full h-full flex items-center justify-center bg-muted " + (className ?? "")}>
        <BookOpen className="h-10 w-10 text-foreground/30" />
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div className={"w-full h-full bg-muted animate-pulse " + (className ?? "")}>
        <canvas ref={canvasRef} className="hidden" />
      </div>
    );
  }

  return <img src={dataUrl} alt={alt ?? ""} loading="lazy" className={"w-full h-full object-cover " + (className ?? "")} />;
}
