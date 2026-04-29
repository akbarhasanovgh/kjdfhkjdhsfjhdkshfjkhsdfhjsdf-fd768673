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

// Simple in-memory cache so the same PDF isn't re-rendered every mount
const thumbCache = new Map<string, string>();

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
  const [dataUrl, setDataUrl] = useState<string | null>(() => thumbCache.get(pdfUrl) ?? null);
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
      <div className={"w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-500/20 via-orange-400/15 to-rose-500/20 " + (className ?? "")}>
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
