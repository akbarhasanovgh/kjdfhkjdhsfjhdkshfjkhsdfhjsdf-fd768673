import { useState, useCallback, useRef, useEffect } from 'react';
import { ScanRegion, screenToCanvasCoords } from '@/lib/boardCapture';

interface ScanOverlayProps {
  onRegionSelected: (region: ScanRegion) => void;
  onCancel: () => void;
  containerSelector?: string;
}

/**
 * Full-screen overlay that lets the user drag a rectangle to select a scan region.
 * Converts screen coordinates to canvas coordinates using current pan/zoom.
 */
export function ScanSelectionOverlay({ onRegionSelected, onCancel }: ScanOverlayProps) {
  const [start, setStart] = useState<{ x: number; y: number } | null>(null);
  const [current, setCurrent] = useState<{ x: number; y: number } | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Get the board container's pan/zoom from the transform style
  const getPanZoom = useCallback(() => {
    const boardContainer = document.querySelector('[data-board-canvas]') as HTMLElement | null;
    if (!boardContainer) return { pan: { x: 0, y: 0 }, zoom: 1, rect: new DOMRect() };

    // Find the transform group to extract pan/zoom
    const transformEl = boardContainer.querySelector('[data-board-transform]') as HTMLElement | null;
    let pan = { x: 0, y: 0 };
    let zoom = 1;

    if (transformEl) {
      const style = transformEl.style.transform;
      const translateMatch = style.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
      const scaleMatch = style.match(/scale\(([-\d.]+)\)/);
      if (translateMatch) {
        pan = { x: parseFloat(translateMatch[1]), y: parseFloat(translateMatch[2]) };
      }
      if (scaleMatch) {
        zoom = parseFloat(scaleMatch[1]);
      }
    }

    return { pan, zoom, rect: boardContainer.getBoundingClientRect() };
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setStart({ x: e.clientX, y: e.clientY });
    setCurrent({ x: e.clientX, y: e.clientY });
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!start) return;
    setCurrent({ x: e.clientX, y: e.clientY });
  }, [start]);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (!start || !current) {
      onCancel();
      return;
    }

    const dx = Math.abs(current.x - start.x);
    const dy = Math.abs(current.y - start.y);

    // Minimum size check (at least 30px drag)
    if (dx < 30 || dy < 30) {
      onCancel();
      return;
    }

    const { pan, zoom, rect } = getPanZoom();
    const p1 = screenToCanvasCoords(start.x, start.y, rect, pan, zoom);
    const p2 = screenToCanvasCoords(current.x, current.y, rect, pan, zoom);

    const region: ScanRegion = {
      x: Math.min(p1.x, p2.x),
      y: Math.min(p1.y, p2.y),
      w: Math.abs(p2.x - p1.x),
      h: Math.abs(p2.y - p1.y),
    };

    onRegionSelected(region);
  }, [start, current, getPanZoom, onRegionSelected, onCancel]);

  // ESC to cancel
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onCancel]);

  // Selection rectangle in screen coords
  const rect = start && current ? {
    left: Math.min(start.x, current.x),
    top: Math.min(start.y, current.y),
    width: Math.abs(current.x - start.x),
    height: Math.abs(current.y - start.y),
  } : null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[9999] cursor-crosshair"
      style={{ backgroundColor: 'rgba(0,0,0,0.15)' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {/* Instructions banner */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-background/95 backdrop-blur-sm border border-border rounded-xl px-5 py-3 shadow-lg flex items-center gap-3 z-10">
        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
          <svg className="h-4 w-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <path d="M14 3h7v7M14 14h7v7M3 14h7v7" strokeDasharray="2 2" opacity="0.4" />
          </svg>
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Drag to select scan area</p>
          <p className="text-[10px] text-muted-foreground">Press ESC to cancel</p>
        </div>
      </div>

      {/* Selection rectangle */}
      {rect && rect.width > 5 && rect.height > 5 && (
        <div
          className="absolute border-2 border-primary rounded-lg pointer-events-none"
          style={{
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
            backgroundColor: 'rgba(var(--primary), 0.08)',
            boxShadow: '0 0 0 9999px rgba(0,0,0,0.1)',
          }}
        >
          {/* Size indicator */}
          <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-[9px] font-mono px-2 py-0.5 rounded-full whitespace-nowrap">
            {Math.round(rect.width)} × {Math.round(rect.height)}
          </div>
          {/* Corner markers */}
          <div className="absolute -top-1 -left-1 w-2.5 h-2.5 bg-primary rounded-full" />
          <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-primary rounded-full" />
          <div className="absolute -bottom-1 -left-1 w-2.5 h-2.5 bg-primary rounded-full" />
          <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 bg-primary rounded-full" />
        </div>
      )}
    </div>
  );
}
