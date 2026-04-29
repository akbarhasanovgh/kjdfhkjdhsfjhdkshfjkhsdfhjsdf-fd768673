import { useEffect, useRef, useState, useCallback } from "react";
import { Pen, Eraser, Trash2, Undo2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Tool = "pen" | "eraser";
type Stroke = { points: { x: number; y: number }[]; color: string; size: number; tool: Tool };

const COLORS = ["#0a0a0a", "#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"];

interface Props {
  /** Stable storage key (e.g. book id + page) so notes persist per book */
  storageKey?: string;
  className?: string;
}

/**
 * Self-contained side-by-side drawing/notes canvas for the book reader.
 * Lightweight — does NOT depend on the doska/board store.
 * Persists strokes to localStorage so the user keeps their notes per book.
 */
export function BookDrawingPane({ storageKey, className }: Props) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(3);
  const strokesRef = useRef<Stroke[]>([]);
  const drawingRef = useRef<Stroke | null>(null);
  const dprRef = useRef(1);

  // Load persisted strokes
  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(`book-draw:${storageKey}`);
      if (raw) {
        strokesRef.current = JSON.parse(raw);
        requestAnimationFrame(redrawAll);
      } else {
        strokesRef.current = [];
        requestAnimationFrame(redrawAll);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const persist = useCallback(() => {
    if (!storageKey) return;
    try {
      localStorage.setItem(`book-draw:${storageKey}`, JSON.stringify(strokesRef.current));
    } catch {}
  }, [storageKey]);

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
    for (const stroke of strokesRef.current) {
      drawStroke(ctx, stroke);
    }
    ctx.restore();
  }, []);

  const drawStroke = (ctx: CanvasRenderingContext2D, stroke: Stroke) => {
    if (stroke.points.length < 1) return;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = stroke.size;
    if (stroke.tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "rgba(0,0,0,1)";
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = stroke.color;
    }
    ctx.beginPath();
    const [first, ...rest] = stroke.points;
    ctx.moveTo(first.x, first.y);
    for (const p of rest) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  // Resize handling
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

  // Pointer drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const getPos = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      (e.target as Element).setPointerCapture?.(e.pointerId);
      const stroke: Stroke = {
        points: [getPos(e)],
        color,
        size: tool === "eraser" ? size * 4 : size,
        tool,
      };
      drawingRef.current = stroke;
    };

    const onMove = (e: PointerEvent) => {
      const stroke = drawingRef.current;
      if (!stroke) return;
      stroke.points.push(getPos(e));
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      // Incremental draw of the latest segment for performance
      const dpr = dprRef.current;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = stroke.size;
      if (stroke.tool === "eraser") {
        ctx.globalCompositeOperation = "destination-out";
        ctx.strokeStyle = "rgba(0,0,0,1)";
      } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = stroke.color;
      }
      const pts = stroke.points;
      const a = pts[pts.length - 2];
      const b = pts[pts.length - 1];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    };

    const onUp = () => {
      const stroke = drawingRef.current;
      if (!stroke) return;
      strokesRef.current.push(stroke);
      drawingRef.current = null;
      persist();
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onUp);
    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onUp);
    };
  }, [tool, color, size, persist]);

  const handleUndo = () => {
    strokesRef.current.pop();
    persist();
    redrawAll();
  };
  const handleClear = () => {
    if (strokesRef.current.length === 0) return;
    if (!confirm("Barcha yozuvlarni tozalashni xohlaysizmi?")) return;
    strokesRef.current = [];
    persist();
    redrawAll();
  };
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

  return (
    <div className={cn("flex flex-col h-full bg-background", className)}>
      {/* Toolbar */}
      <div className="border-b border-border/60 bg-card/40 backdrop-blur-xl px-3 py-2 flex items-center gap-1.5 flex-wrap">
        <Button
          variant={tool === "pen" ? "default" : "ghost"}
          size="sm"
          onClick={() => setTool("pen")}
          className="rounded-full h-8 px-3 gap-1.5"
        >
          <Pen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline text-xs">Ruchka</span>
        </Button>
        <Button
          variant={tool === "eraser" ? "default" : "ghost"}
          size="sm"
          onClick={() => setTool("eraser")}
          className="rounded-full h-8 px-3 gap-1.5"
        >
          <Eraser className="h-3.5 w-3.5" />
          <span className="hidden sm:inline text-xs">O'chirish</span>
        </Button>

        <div className="w-px h-5 bg-border mx-1" />

        {/* Color swatches */}
        <div className="flex items-center gap-1">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => {
                setColor(c);
                setTool("pen");
              }}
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

        {/* Size */}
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
          <Button variant="ghost" size="sm" onClick={handleUndo} className="rounded-full h-8 w-8 p-0" title="Orqaga">
            <Undo2 className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDownload} className="rounded-full h-8 w-8 p-0" title="Yuklab olish">
            <Download className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleClear} className="rounded-full h-8 w-8 p-0" title="Tozalash">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Drawing surface */}
      <div ref={wrapperRef} className="flex-1 min-h-0 relative bg-[radial-gradient(circle,_hsl(var(--border))_1px,_transparent_1px)] [background-size:18px_18px]">
        <canvas
          ref={canvasRef}
          className={cn(
            "absolute inset-0 touch-none",
            tool === "eraser" ? "cursor-cell" : "cursor-crosshair",
          )}
        />
      </div>
    </div>
  );
}
