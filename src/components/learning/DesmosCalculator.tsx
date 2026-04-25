import { useEffect, useRef, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { X, Minus, Maximize2, Minimize2, GripHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Official Desmos API loader (same engine used by College Board Bluebook)
const DESMOS_SRC =
  "https://www.desmos.com/api/v1.10/calculator.js?apiKey=dcb31709b452b1cf9dc26972add0fda6";

let desmosLoadingPromise: Promise<void> | null = null;

function loadDesmos(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  // @ts-ignore
  if (window.Desmos) return Promise.resolve();
  if (desmosLoadingPromise) return desmosLoadingPromise;

  desmosLoadingPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src^="https://www.desmos.com/api/"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Desmos failed to load")));
      return;
    }
    const s = document.createElement("script");
    s.src = DESMOS_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Desmos failed to load"));
    document.head.appendChild(s);
  });

  return desmosLoadingPromise;
}

interface DesmosCalculatorProps {
  open: boolean;
  onClose: () => void;
}

const DEFAULT_W = 520;
const DEFAULT_H = 600;
const MIN_W = 360;
const MIN_H = 380;

export function DesmosCalculator({ open, onClose }: DesmosCalculatorProps) {
  const calcContainerRef = useRef<HTMLDivElement | null>(null);
  const calcInstanceRef = useRef<any>(null);
  const stateRef = useRef<any>(null); // preserve graph state across mounts

  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [minimized, setMinimized] = useState(false);
  const [maximized, setMaximized] = useState(false);

  // Position & size
  const [pos, setPos] = useState(() => {
    if (typeof window === "undefined") return { x: 80, y: 80 };
    return {
      x: Math.max(20, window.innerWidth - DEFAULT_W - 40),
      y: 90,
    };
  });
  const [size, setSize] = useState({ w: DEFAULT_W, h: DEFAULT_H });

  // Drag handling
  const dragRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);
  const onDragStart = (e: React.PointerEvent) => {
    if (maximized) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, ox: pos.x, oy: pos.y };
  };
  const onDragMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const nx = Math.max(0, Math.min(window.innerWidth - 80, dragRef.current.ox + dx));
    const ny = Math.max(0, Math.min(window.innerHeight - 40, dragRef.current.oy + dy));
    setPos({ x: nx, y: ny });
  };
  const onDragEnd = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).hasPointerCapture?.(e.pointerId)) {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
  };

  // Resize handling (bottom-right corner)
  const resizeRef = useRef<{ startX: number; startY: number; ow: number; oh: number } | null>(null);
  const onResizeStart = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    resizeRef.current = { startX: e.clientX, startY: e.clientY, ow: size.w, oh: size.h };
  };
  const onResizeMove = (e: React.PointerEvent) => {
    if (!resizeRef.current) return;
    const dw = e.clientX - resizeRef.current.startX;
    const dh = e.clientY - resizeRef.current.startY;
    const nw = Math.max(MIN_W, Math.min(window.innerWidth - 40, resizeRef.current.ow + dw));
    const nh = Math.max(MIN_H, Math.min(window.innerHeight - 40, resizeRef.current.oh + dh));
    setSize({ w: nw, h: nh });
    // notify Desmos to recompute layout
    try {
      calcInstanceRef.current?.resize?.();
    } catch {}
  };
  const onResizeEnd = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).hasPointerCapture?.(e.pointerId)) {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    }
    resizeRef.current = null;
    try {
      calcInstanceRef.current?.resize?.();
    } catch {}
  };

  // Initialize Desmos when opened
  useEffect(() => {
    if (!open || minimized) return;
    let cancelled = false;
    setError(null);

    loadDesmos()
      .then(() => {
        if (cancelled) return;
        // @ts-ignore
        const Desmos = window.Desmos;
        if (!Desmos || !calcContainerRef.current) return;

        // Destroy any prior instance
        if (calcInstanceRef.current) {
          try {
            calcInstanceRef.current.destroy();
          } catch {}
          calcInstanceRef.current = null;
        }

        // Bluebook-like configuration: graphing calculator with full features
        const calc = Desmos.GraphingCalculator(calcContainerRef.current, {
          keypad: true,
          graphpaper: true,
          expressions: true,
          settingsMenu: true,
          zoomButtons: true,
          expressionsTopbar: true,
          pointsOfInterest: true,
          trace: true,
          border: false,
          lockViewport: false,
          expressionsCollapsed: false,
          autosize: true,
          showResetButtonOnGraphpaper: true,
        });

        // Restore prior graph state if present
        if (stateRef.current) {
          try {
            calc.setState(stateRef.current);
          } catch {}
        }

        calcInstanceRef.current = calc;
        setReady(true);
        // Force a resize to fit container
        requestAnimationFrame(() => {
          try {
            calc.resize();
          } catch {}
        });
      })
      .catch((err) => {
        console.error("Desmos load error", err);
        if (!cancelled) setError("Kalkulyatorni yuklab bo'lmadi. Internetni tekshiring.");
      });

    return () => {
      cancelled = true;
      if (calcInstanceRef.current) {
        try {
          stateRef.current = calcInstanceRef.current.getState();
        } catch {}
        try {
          calcInstanceRef.current.destroy();
        } catch {}
        calcInstanceRef.current = null;
      }
    };
  }, [open, minimized]);

  // Resize when size or maximized state changes
  useEffect(() => {
    if (!calcInstanceRef.current) return;
    const t = setTimeout(() => {
      try {
        calcInstanceRef.current?.resize?.();
      } catch {}
    }, 50);
    return () => clearTimeout(t);
  }, [size.w, size.h, maximized]);

  const handleClose = useCallback(() => {
    if (calcInstanceRef.current) {
      try {
        stateRef.current = calcInstanceRef.current.getState();
      } catch {}
    }
    onClose();
  }, [onClose]);

  if (!open) return null;

  const frameStyle: React.CSSProperties = maximized
    ? { left: 16, top: 16, width: "calc(100vw - 32px)", height: "calc(100vh - 32px)" }
    : minimized
    ? { left: pos.x, top: pos.y, width: 280, height: 44 }
    : { left: pos.x, top: pos.y, width: size.w, height: size.h };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="fixed z-[200] rounded-xl bg-background border border-border shadow-2xl overflow-hidden flex flex-col"
      style={frameStyle}
    >
      {/* Title bar */}
      <div
        className="flex items-center justify-between px-2.5 h-9 bg-muted/60 border-b border-border select-none touch-none"
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        style={{ cursor: maximized ? "default" : "grab" }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripHorizontal className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="text-xs font-semibold tracking-wide text-foreground/90 truncate">
            Desmos Graphing Calculator
          </span>
        </div>
        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-md"
            onClick={(e) => {
              e.stopPropagation();
              setMinimized((m) => !m);
              if (maximized) setMaximized(false);
            }}
            title={minimized ? "Restore" : "Minimize"}
          >
            <Minus className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-md"
            onClick={(e) => {
              e.stopPropagation();
              setMaximized((m) => !m);
              if (minimized) setMinimized(false);
            }}
            title={maximized ? "Restore" : "Maximize"}
          >
            {maximized ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-md hover:bg-destructive/10 hover:text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              handleClose();
            }}
            title="Yopish"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Body */}
      {!minimized && (
        <div className="relative flex-1 min-h-0 bg-white">
          {!ready && !error && (
            <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
              Desmos yuklanmoqda…
            </div>
          )}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center text-xs text-destructive px-4 text-center">
              {error}
            </div>
          )}
          <div ref={calcContainerRef} className="absolute inset-0" />

          {/* Resize handle */}
          {!maximized && (
            <div
              role="presentation"
              onPointerDown={onResizeStart}
              onPointerMove={onResizeMove}
              onPointerUp={onResizeEnd}
              onPointerCancel={onResizeEnd}
              className={cn(
                "absolute bottom-0 right-0 h-4 w-4 cursor-nwse-resize z-10",
                "after:absolute after:right-1 after:bottom-1 after:w-2 after:h-2",
                "after:border-r-2 after:border-b-2 after:border-muted-foreground/60"
              )}
            />
          )}
        </div>
      )}
    </motion.div>
  );
}
