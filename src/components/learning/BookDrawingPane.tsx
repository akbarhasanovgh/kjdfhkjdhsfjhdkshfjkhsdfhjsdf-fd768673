import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Pen, Eraser, Trash2, Undo2, Redo2, Download, Hand, MousePointer2, Plus, Minus, Locate, NotebookPen, PencilLine, X, FileDown, Loader2, Lock, Sparkles } from "lucide-react";
import getStroke from "perfect-freehand";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { RichTextEditor } from "./RichTextEditor";
import { useCloudStudySync } from "@/hooks/useCloudStudySync";
import { exportNotebookHtmlToPdf, notebookHasContent } from "@/lib/notebookPdfExport";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

type Tool = "pen" | "eraser" | "hand" | "select";
type Mode = "whiteboard" | "notebook";
type Stroke = {
  id: string;
  points: [number, number][];
  pressures: number[];
  color: string;
  size: number;
};

const COLORS = ["#0a0a0a", "#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"];

const PEN_OPTIONS = {
  thinning: 0.55,
  smoothing: 0.5,
  streamline: 0.5,
  simulatePressure: true,
  easing: (t: number) => t,
  start: { cap: true, taper: 0 },
  end: { cap: true, taper: 0 },
};

function getSvgPathFromStroke(stroke: number[][]): string {
  if (!stroke.length) return "";
  const d: string[] = [];
  const [first, ...rest] = stroke;
  d.push(`M ${first[0].toFixed(2)} ${first[1].toFixed(2)}`);
  for (let i = 0; i < rest.length; i++) {
    const [x0, y0] = stroke[i];
    const [x1, y1] = rest[i];
    d.push(`Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${((x0 + x1) / 2).toFixed(2)} ${((y0 + y1) / 2).toFixed(2)}`);
  }
  d.push("Z");
  return d.join(" ");
}

function strokePath(s: { points: [number, number][]; pressures: number[]; size: number }) {
  const inputs = s.points.map((p, i) => [p[0], p[1], s.pressures[i] ?? 0.5]);
  return getSvgPathFromStroke(getStroke(inputs, { ...PEN_OPTIONS, size: s.size * 2 }));
}

interface Props {
  storageKey?: string;
  className?: string;
  defaultMode?: Mode;
  onClose?: () => void;
  /** Document title used in the exported PDF header (e.g. the book title). */
  documentTitle?: string;
  /** When true, Doska (whiteboard) mode is gated behind a paid plan. */
  lockBoard?: boolean;
  /** Hard cap on notebook characters (text only, HTML tags excluded). Default 6000. */
  maxChars?: number;
  /** Called the first time the notebook gets non-empty content for this storageKey.
   *  Should return true to allow the write, false to block (e.g. quota exhausted). */
  onFirstUse?: () => Promise<boolean> | boolean;
}

export function BookDrawingPane({ storageKey, className, defaultMode = "notebook", onClose, documentTitle, lockBoard, maxChars = 6000, onFirstUse }: Props) {
  const [mode, setMode] = useState<Mode>(defaultMode);
  const whiteboardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [exporting, setExporting] = useState(false);
  const navigate = useNavigate();
  const firstUseFiredRef = useRef(false);
  const [blocked, setBlocked] = useState(false);

  // Load mode preference + notebook content (localStorage = instant cache)
  const [notebook, setNotebook] = useState("");
  useEffect(() => {
    if (!storageKey) return;
    try {
      const m = localStorage.getItem(`book-pane-mode:${storageKey}`);
      if (m === "notebook" || m === "whiteboard") setMode(m);
      const n = localStorage.getItem(`book-notebook:${storageKey}`);
      if (n) setNotebook(n);
    } catch {}
  }, [storageKey]);
  useEffect(() => {
    if (!storageKey) return;
    try { localStorage.setItem(`book-pane-mode:${storageKey}`, mode); } catch {}
  }, [mode, storageKey]);
  useEffect(() => {
    if (!storageKey) return;
    try { localStorage.setItem(`book-notebook:${storageKey}`, notebook); } catch {}
  }, [notebook, storageKey]);

  // Cloud sync notebook text — debounced 3s, skips empty
  useCloudStudySync({
    key: storageKey,
    table: "video_notes",
    column: "content",
    value: notebook,
    onHydrate: (cloud) => {
      if (typeof cloud === "string") setNotebook(cloud);
    },
    debounceMs: 3000,
    isEmpty: (v) => typeof v === "string" && v.trim().length === 0,
  });

  const handleExportPdf = useCallback(async () => {
    if (exporting) return;
    if (mode !== "notebook") {
      toast.message("Faqat Daftar PDFga eksport qilinadi", {
        description: "Avval Daftar rejimiga o'ting.",
      });
      return;
    }
    if (!notebookHasContent(notebook)) {
      toast.message("Daftar bo'sh", { description: "Avval biror narsa yozing." });
      return;
    }
    const title = documentTitle?.trim() || "Daftar";
    setExporting(true);
    try {
      await exportNotebookHtmlToPdf({ html: notebook, title, subtitle: "Daftar" });
      toast.success("PDF tayyor");
    } catch (e) {
      console.error("PDF export failed", e);
      toast.error("PDFga eksport qilib bo'lmadi");
    } finally {
      setExporting(false);
    }
  }, [exporting, mode, notebook, documentTitle]);

  // Strip HTML to count real characters
  const plainText = useMemo(() => {
    if (!notebook) return "";
    if (typeof document === "undefined") return notebook;
    const tmp = document.createElement("div");
    tmp.innerHTML = notebook;
    return (tmp.textContent || tmp.innerText || "").trim();
  }, [notebook]);
  const chars = plainText.length;
  const overLimit = chars >= maxChars;

  const handleNotebookChange = useCallback(
    async (next: string) => {
      // Char cap: reject input that exceeds maxChars (HTML-tag aware)
      if (typeof document !== "undefined") {
        const tmp = document.createElement("div");
        tmp.innerHTML = next;
        const len = (tmp.textContent || tmp.innerText || "").trim().length;
        if (len > maxChars && len > chars) {
          toast.error(`Daftar belgilar chegarasi (${maxChars}) ga yetdi.`);
          return;
        }
      }

      // First non-empty write → count as one "daftar yozuvi" (notes_created)
      if (!firstUseFiredRef.current && storageKey && onFirstUse) {
        const empty = !next || !next.replace(/<[^>]*>/g, "").trim();
        if (!empty) {
          let countedKey = `book-counted:${storageKey}`;
          let already = false;
          try { already = localStorage.getItem(countedKey) === "1"; } catch {}
          if (!already) {
            firstUseFiredRef.current = true;
            const ok = await onFirstUse();
            if (!ok) {
              setBlocked(true);
              toast.error("Daftarlar limiti tugadi. Obunangizni yangilang.");
              return;
            }
            try { localStorage.setItem(countedKey, "1"); } catch {}
          } else {
            firstUseFiredRef.current = true;
          }
        }
      }
      setNotebook(next);
    },
    [chars, maxChars, onFirstUse, storageKey]
  );

  const handleSelectBoard = () => {
    if (lockBoard) return;
    setMode("whiteboard");
  };

  return (
    <div className={cn("flex flex-col h-full bg-background", className)}>
      <div className="border-b border-border/60 bg-card/40 backdrop-blur-xl px-3 py-2 flex items-center gap-1.5">
        <div className="flex items-center bg-muted/60 rounded-full p-0.5">
          <button
            onClick={() => setMode("notebook")}
            className={cn(
              "rounded-full h-7 px-3 text-xs font-medium gap-1.5 inline-flex items-center transition-all",
              mode === "notebook" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <NotebookPen className="h-3.5 w-3.5" /> Daftar
          </button>
          <button
            onClick={handleSelectBoard}
            className={cn(
              "rounded-full h-7 px-3 text-xs font-medium gap-1.5 inline-flex items-center transition-all relative",
              mode === "whiteboard" && !lockBoard
                ? "bg-background shadow-sm"
                : "text-muted-foreground hover:text-foreground",
              lockBoard && "opacity-90"
            )}
            title={lockBoard ? "Doska — Premium funksiya" : "Doska"}
          >
            <PencilLine className="h-3.5 w-3.5" />
            Doska
            {lockBoard && <Lock className="h-3 w-3 ml-0.5 text-muted-foreground" strokeWidth={2.4} />}
          </button>
        </div>

        {mode === "notebook" && !lockBoard && (
          <button
            onClick={handleExportPdf}
            disabled={exporting}
            className={cn(
              "ml-auto h-7 px-3 inline-flex items-center gap-1.5 rounded-full text-xs font-medium transition-colors",
              "bg-foreground text-background hover:bg-foreground/90 disabled:opacity-60"
            )}
            title="Daftarni PDFga eksport qilish"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileDown className="h-3.5 w-3.5" />
            )}
            PDF
          </button>
        )}

        {onClose && (
          <button
            onClick={onClose}
            className={cn(
              "h-7 w-7 inline-flex items-center justify-center rounded-full hover:bg-secondary/60 transition-colors",
              (mode !== "notebook" || lockBoard) && "ml-auto"
            )}
            aria-label="Yopish"
            title="Yopish"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2.4} />
          </button>
        )}
      </div>

      {lockBoard && mode === "whiteboard" ? (
        <BoardLockedPreview onUpgrade={() => navigate("/pricing")} />
      ) : mode === "whiteboard" ? (
        <WhiteboardSurface storageKey={storageKey} externalCanvasRef={whiteboardCanvasRef} />
      ) : (
        <div className="flex-1 min-h-0 overflow-auto flex flex-col">
          <RichTextEditor
            value={notebook}
            onChange={handleNotebookChange}
            placeholder="Bu yerga yozing yoki kitobdan nusxa olib qo'ying..."
            className="min-h-full flex-1"
          />
          <div
            className={cn(
              "px-4 py-1.5 border-t border-border/40 bg-card/30 backdrop-blur-sm flex items-center justify-end text-[10px] tabular-nums font-medium",
              overLimit ? "text-destructive" : "text-muted-foreground"
            )}
          >
            {chars} / {maxChars}
          </div>
          {blocked && (
            <div className="px-4 py-2 text-[11px] text-destructive bg-destructive/5 border-t border-destructive/20">
              Daftarlar limiti tugadi. Obunangizni yangilang.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────
   Small, refined upgrade card for locked Doska.
   ───────────────────────────────────── */
function BoardLockedPreview({ onUpgrade }: { onUpgrade: () => void }) {
  return (
    <div className="flex-1 min-h-0 flex items-center justify-center p-6 bg-secondary/20">
      <div className="max-w-[280px] text-center space-y-4">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Lock className="h-5 w-5" strokeWidth={2.2} />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold tracking-tight text-foreground">
            Doska — Premium funksiya
          </h3>
          <p className="text-[11.5px] leading-relaxed text-muted-foreground">
            Doskada chizish, diagrammalar va matematik ifodalar uchun Scholar yoki Ivy obunasi kerak.
          </p>
        </div>
        <button
          onClick={onUpgrade}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-foreground text-background text-xs font-medium hover:scale-[1.02] active:scale-[0.98] transition-transform"
        >
          <Sparkles className="h-3.5 w-3.5" strokeWidth={2.4} />
          Obunani ko'rish
        </button>
      </div>
    </div>
  );
}


/* ──────────────────────────────────────────────────────────── */

function WhiteboardSurface({ storageKey, externalCanvasRef }: { storageKey?: string; externalCanvasRef?: React.MutableRefObject<HTMLCanvasElement | null> }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Mirror the canvas onto the parent ref so it can be used for PDF export.
  useEffect(() => {
    if (externalCanvasRef) externalCanvasRef.current = canvasRef.current;
    return () => {
      if (externalCanvasRef) externalCanvasRef.current = null;
    };
  });
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(3);

  // History
  const strokesRef = useRef<Stroke[]>([]);
  const redoRef = useRef<Stroke[][]>([]);
  const [, force] = useState(0);
  const rerender = () => force(x => x + 1);
  // Version counter mirrored as state so the cloud-sync hook can react
  const [strokesSnapshot, setStrokesSnapshot] = useState<Stroke[]>([]);

  // Pan/zoom (world transform)
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);
  useEffect(() => { panRef.current = pan; }, [pan]);

  const drawingRef = useRef<Stroke | null>(null);
  const dprRef = useRef(1);
  const panningRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  // Persist (localStorage = instant cache)
  const persist = useCallback(() => {
    if (storageKey) {
      try {
        localStorage.setItem(`book-draw:${storageKey}`, JSON.stringify(strokesRef.current));
      } catch {}
    }
    // shallow-clone so the hook sees a new reference and triggers debounced cloud write
    setStrokesSnapshot(strokesRef.current.slice());
  }, [storageKey]);

  // Cloud sync drawings — debounced 5s, skips empty
  useCloudStudySync({
    key: storageKey,
    table: "study_drawings",
    column: "data",
    value: strokesSnapshot,
    onHydrate: (cloud) => {
      if (Array.isArray(cloud) && cloud.length > 0) {
        strokesRef.current = cloud as Stroke[];
        redoRef.current = [];
        setStrokesSnapshot(strokesRef.current.slice());
        requestAnimationFrame(() => redrawAll());
      }
    },
    debounceMs: 5000,
    isEmpty: (v) => Array.isArray(v) && v.length === 0,
  });

  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(`book-draw:${storageKey}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Migration: old strokes had `tool`. Drop eraser strokes.
        strokesRef.current = (parsed as any[])
          .filter(s => s && s.tool !== "eraser")
          .map((s: any, i: number) => ({
            id: s.id || `s-${Date.now()}-${i}`,
            points: Array.isArray(s.points) && Array.isArray(s.points[0])
              ? s.points
              : (s.points || []).map((p: any) => [p.x, p.y]),
            pressures: s.pressures || (s.points || []).map(() => 0.5),
            color: s.color || "#0a0a0a",
            size: s.size || 3,
          }));
      } else {
        strokesRef.current = [];
      }
      redoRef.current = [];
      requestAnimationFrame(redrawAll);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  /* ────── render pipeline ────── */
  const redrawAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = dprRef.current;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(dpr, dpr);
    ctx.translate(panRef.current.x, panRef.current.y);
    ctx.scale(zoomRef.current, zoomRef.current);
    for (const s of strokesRef.current) drawStrokeOn(ctx, s);
    if (drawingRef.current) drawStrokeOn(ctx, drawingRef.current);
    ctx.restore();
  }, []);

  const drawStrokeOn = (ctx: CanvasRenderingContext2D, s: Stroke) => {
    if (s.points.length < 1) return;
    const path = new Path2D(strokePath(s));
    ctx.fillStyle = s.color;
    ctx.fill(path);
  };

  // Resize
  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;
    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      dprRef.current = dpr;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      redrawAll();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrapper);
    return () => ro.disconnect();
  }, [redrawAll]);

  // Re-render when pan/zoom change
  useEffect(() => { redrawAll(); }, [pan, zoom, redrawAll]);

  /* ────── input ────── */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const screenToWorld = (clientX: number, clientY: number): [number, number] => {
      const rect = canvas.getBoundingClientRect();
      const x = (clientX - rect.left - panRef.current.x) / zoomRef.current;
      const y = (clientY - rect.top - panRef.current.y) / zoomRef.current;
      return [x, y];
    };

    const distToSeg = (p: [number, number], a: [number, number], b: [number, number]) => {
      const [px, py] = p; const [ax, ay] = a; const [bx, by] = b;
      const dx = bx - ax, dy = by - ay;
      const len2 = dx * dx + dy * dy || 1;
      let t = ((px - ax) * dx + (py - ay) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = ax + t * dx, cy = ay + t * dy;
      return Math.hypot(px - cx, py - cy);
    };

    const eraseAt = (wx: number, wy: number) => {
      const radius = (size * 4) / zoomRef.current;
      const before = strokesRef.current.length;
      strokesRef.current = strokesRef.current.filter(s => {
        if (s.points.length === 1) {
          return Math.hypot(s.points[0][0] - wx, s.points[0][1] - wy) > radius;
        }
        for (let i = 1; i < s.points.length; i++) {
          if (distToSeg([wx, wy], s.points[i - 1], s.points[i]) <= radius) return false;
        }
        return true;
      });
      if (strokesRef.current.length !== before) {
        redoRef.current = [];
        redrawAll();
      }
    };

    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      (e.target as Element).setPointerCapture?.(e.pointerId);

      // Middle mouse OR space-hold OR hand tool → pan
      if (tool === "hand" || e.button === 1) {
        panningRef.current = { x: panRef.current.x, y: panRef.current.y, px: e.clientX, py: e.clientY };
        return;
      }

      const [wx, wy] = screenToWorld(e.clientX, e.clientY);

      if (tool === "eraser") {
        eraseAt(wx, wy);
        panningRef.current = { x: 0, y: 0, px: e.clientX, py: e.clientY }; // reuse flag for "active erasing"
        (panningRef.current as any).erasing = true;
        return;
      }

      if (tool === "select") return; // future

      // pen
      const pressure = e.pressure && e.pressure > 0 ? e.pressure : 0.5;
      drawingRef.current = {
        id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        points: [[wx, wy]],
        pressures: [pressure],
        color,
        size,
      };
    };

    const onMove = (e: PointerEvent) => {
      // Pan
      if (panningRef.current && (tool === "hand" || (e.buttons & 4))) {
        const p = panningRef.current;
        setPan({ x: p.x + (e.clientX - p.px), y: p.y + (e.clientY - p.py) });
        return;
      }
      // Erase drag
      if (panningRef.current && (panningRef.current as any).erasing && tool === "eraser") {
        const [wx, wy] = screenToWorld(e.clientX, e.clientY);
        eraseAt(wx, wy);
        return;
      }

      const stroke = drawingRef.current;
      if (!stroke) return;
      const [wx, wy] = screenToWorld(e.clientX, e.clientY);
      stroke.points.push([wx, wy]);
      stroke.pressures.push(e.pressure && e.pressure > 0 ? e.pressure : 0.5);
      redrawAll();
    };

    const onUp = () => {
      if (panningRef.current) {
        if ((panningRef.current as any).erasing) persist();
        panningRef.current = null;
      }
      const stroke = drawingRef.current;
      if (stroke) {
        strokesRef.current.push(stroke);
        redoRef.current = [];
        drawingRef.current = null;
        persist();
        redrawAll();
        rerender();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) {
        // pan with wheel
        setPan(p => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
        e.preventDefault();
        return;
      }
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const nz = Math.max(0.25, Math.min(4, zoomRef.current * factor));
      // zoom around cursor
      const wx = (cx - panRef.current.x) / zoomRef.current;
      const wy = (cy - panRef.current.y) / zoomRef.current;
      const npan = { x: cx - wx * nz, y: cy - wy * nz };
      setZoom(nz);
      setPan(npan);
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onUp);
      canvas.removeEventListener("wheel", onWheel as any);
    };
  }, [tool, color, size, persist, redrawAll]);

  /* ────── actions ────── */
  const handleUndo = () => {
    const last = strokesRef.current.pop();
    if (last) {
      redoRef.current.push([last]);
      persist(); redrawAll(); rerender();
    }
  };
  const handleRedo = () => {
    const batch = redoRef.current.pop();
    if (batch) {
      strokesRef.current.push(...batch);
      persist(); redrawAll(); rerender();
    }
  };
  const handleClear = () => {
    if (strokesRef.current.length === 0) return;
    if (!confirm("Barcha yozuvlarni tozalashni xohlaysizmi?")) return;
    strokesRef.current = [];
    redoRef.current = [];
    persist(); redrawAll(); rerender();
  };
  const handleCenter = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };
  const handleZoomIn = () => setZoom(z => Math.min(4, +(z + 0.1).toFixed(2)));
  const handleZoomOut = () => setZoom(z => Math.max(0.25, +(z - 0.1).toFixed(2)));

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const out = document.createElement("canvas");
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    const link = document.createElement("a");
    link.download = `daftarcha-${Date.now()}.png`;
    link.href = out.toDataURL("image/png");
    link.click();
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.isContentEditable) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo(); else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault(); handleRedo();
      } else if (e.key === "v" && !e.ctrlKey && !e.metaKey) {
        setTool("select");
      } else if (e.key === "h" && !e.ctrlKey && !e.metaKey) {
        setTool("hand");
      } else if (e.key === "p" && !e.ctrlKey && !e.metaKey) {
        setTool("pen");
      } else if (e.key === "e" && !e.ctrlKey && !e.metaKey) {
        setTool("eraser");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const cursor = useMemo(() => {
    if (tool === "hand") return "grab";
    if (tool === "eraser") return "cell";
    if (tool === "select") return "default";
    return "crosshair";
  }, [tool]);

  return (
    <>
      <div className="border-b border-border/60 bg-card/40 backdrop-blur-xl px-3 py-2 flex items-center gap-1.5 flex-wrap">
        <ToolBtn active={tool === "select"} onClick={() => setTool("select")} title="Tanlash (V)"><MousePointer2 className="h-3.5 w-3.5" /></ToolBtn>
        <ToolBtn active={tool === "hand"} onClick={() => setTool("hand")} title="Qo'l (H)"><Hand className="h-3.5 w-3.5" /></ToolBtn>
        <ToolBtn active={tool === "pen"} onClick={() => setTool("pen")} title="Ruchka (P)"><Pen className="h-3.5 w-3.5" /></ToolBtn>
        <ToolBtn active={tool === "eraser"} onClick={() => setTool("eraser")} title="O'chirish (E)"><Eraser className="h-3.5 w-3.5" /></ToolBtn>

        <div className="w-px h-5 bg-border mx-1" />

        <div className="flex items-center gap-1">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => { setColor(c); setTool("pen"); }}
              className={cn(
                "h-5 w-5 rounded-full ring-2 transition-all",
                color === c && tool === "pen" ? "ring-foreground scale-110" : "ring-transparent hover:scale-105",
              )}
              style={{ background: c }}
              aria-label={`Rang ${c}`}
            />
          ))}
        </div>

        <div className="w-px h-5 bg-border mx-1" />

        <input
          type="range"
          min={1}
          max={12}
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
          className="w-20 accent-foreground"
          title="Qalinlik"
        />

        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={handleUndo} className="rounded-full h-8 w-8 p-0" title="Orqaga (Ctrl+Z)">
            <Undo2 className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleRedo} className="rounded-full h-8 w-8 p-0" title="Oldinga (Ctrl+Y)">
            <Redo2 className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDownload} className="rounded-full h-8 w-8 p-0" title="Yuklab olish">
            <Download className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleClear} className="rounded-full h-8 w-8 p-0" title="Tozalash">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div ref={wrapperRef} className="flex-1 min-h-0 relative bg-[radial-gradient(circle,_hsl(var(--border))_1px,_transparent_1px)] [background-size:18px_18px] overflow-hidden">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 touch-none"
          style={{ cursor }}
        />
        {/* Zoom / center mini-controls */}
        <div className="absolute bottom-3 left-3 z-10 flex items-center gap-0 bg-background/95 backdrop-blur-xl border border-border shadow-lg rounded-xl p-1">
          <Button variant="ghost" size="sm" onClick={handleZoomOut} className="h-7 w-7 p-0 rounded-lg" title="Kichiklashtirish">
            <Minus className="h-3.5 w-3.5" />
          </Button>
          <span className="text-[11px] font-medium text-muted-foreground tabular-nums w-10 text-center select-none">
            {Math.round(zoom * 100)}%
          </span>
          <Button variant="ghost" size="sm" onClick={handleZoomIn} className="h-7 w-7 p-0 rounded-lg" title="Kattalashtirish">
            <Plus className="h-3.5 w-3.5" />
          </Button>
          <div className="w-px h-4 bg-border mx-0.5" />
          <Button variant="ghost" size="sm" onClick={handleCenter} className="h-7 w-7 p-0 rounded-lg" title="Markazga">
            <Locate className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </>
  );
}

function ToolBtn({ active, onClick, title, children }: { active: boolean; onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <Button
      variant={active ? "default" : "ghost"}
      size="sm"
      onClick={onClick}
      className="rounded-full h-8 w-8 p-0"
      title={title}
    >
      {children}
    </Button>
  );
}
