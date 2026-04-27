import { useBoardStore } from '@/stores/boardStore';
import { useBoardWidgets, useBoardStrokes, useBoardShapes } from '@/hooks/useBoardSelectors';
import getStroke from 'perfect-freehand';
import { AppWindow } from './AppWindow';
import { EmptyBoard } from './EmptyBoard';
import { CanvasControls } from './CanvasControls';
import { CanvasToolbar, CanvasTool, PenSettings, ShapeSettings, TextSettings } from './CanvasToolbar';
import { DrawingLayer } from './DrawingLayer';
import { LazyWidgetWrapper } from './LazyWidgets';
import { WidgetType, ShapeType, CanvasShape, DrawingStroke } from '@/types/board';
import { Pen, X } from 'lucide-react';
import { useMemo, useRef, useState, useCallback, useEffect } from 'react';

const uid = () => Math.random().toString(36).slice(2, 10);

const FRAMELESS_TYPES: Set<WidgetType> = new Set(['sticky-note', 'text']);
const PLACEMENT_TOOLS: Set<CanvasTool> = new Set(['sticky-note', 'text']);

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.1;
const ZOOM_SCROLL_FACTOR = 0.001;

const EMPTY_SET = new Set<string>();

export function WindowManager({ hiddenUI = false, classroomMode = false }: { hiddenUI?: boolean; classroomMode?: boolean }) {
  const activeBoardId = useBoardStore(s => s.activeBoardId);
  const activePageId = useBoardStore(s => s.activePageId);
  const addDrawingStroke = useBoardStore(s => s.addDrawingStroke);
  const removeDrawingStroke = useBoardStore(s => s.removeDrawingStroke);
  const updateDrawingStroke = useBoardStore(s => s.updateDrawingStroke);
  const clearBoardDrawings = useBoardStore(s => s.clearBoardDrawings);
  const addCanvasShape = useBoardStore(s => s.addCanvasShape);
  const removeCanvasShape = useBoardStore(s => s.removeCanvasShape);
  const updateCanvasShape = useBoardStore(s => s.updateCanvasShape);
  const undo = useBoardStore(s => s.undo);
  const redo = useBoardStore(s => s.redo);
  const canUndo = useBoardStore(s => s._undoStack.length > 0);
  const canRedo = useBoardStore(s => s._redoStack.length > 0);

  // Memoized board-scoped data via shared selectors
  const boardWidgets = useBoardWidgets();
  const boardStrokes = useBoardStrokes();
  const boardShapes = useBoardShapes();

  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [activeTool, setActiveTool] = useState<CanvasTool>('select');
  const [penSettings, setPenSettings] = useState<PenSettings>({ color: '#262626', size: 3 });
  const [shapeSettings, setShapeSettings] = useState<ShapeSettings>({ shapeType: 'rectangle', color: '#262626', strokeWidth: 2, fill: 'none' });
  const [textSettings, setTextSettings] = useState<TextSettings>({ fontSize: 16, fontFamily: 'Inter', color: '', hasBg: false });
  const [currentStroke, setCurrentStroke] = useState<[number, number][] | null>(null);
  const [currentPressures, setCurrentPressures] = useState<number[] | null>(null);
  const [currentShape, setCurrentShape] = useState<{ type: ShapeType; x1: number; y1: number; x2: number; y2: number; color: string; strokeWidth: number; fill: string } | null>(null);
  const isPanning = useRef(false);
  const isDrawing = useRef(false);
  const isShaping = useRef(false);
  const isErasing = useRef(false);
  const isRotating = useRef(false);
  const isResizing = useRef(false);

  // Stable refs for pan/zoom to avoid callback recreation
  const panRef = useRef(pan);
  panRef.current = pan;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  // rAF throttle ref for pointer moves
  const rafId = useRef<number>(0);

  // Ref-based stroke accumulation during drawing (avoids setState per point)
  const strokeRef = useRef<[number, number][]>([]);
  const pressureRef = useRef<number[]>([]);
  // (strokeFlushTimer removed — painting is now immediate for zero latency)

  // Native Canvas2D ref for zero-latency live stroke rendering
  const liveCanvasRef = useRef<HTMLCanvasElement>(null);

  // Multi-selection state
  const [selectedShapeIds, setSelectedShapeIds] = useState<Set<string>>(EMPTY_SET);
  const [selectedStrokeIds, setSelectedStrokeIds] = useState<Set<string>>(EMPTY_SET);

  // Marquee state
  const [marquee, setMarquee] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const isMarqueeSelecting = useRef(false);

  // Multi-drag state
  const isDragging = useRef(false);
  const dragStart = useRef<{
    x: number; y: number;
    origShapes: Map<string, { x1: number; y1: number; x2: number; y2: number }>;
    origStrokes: Map<string, [number, number][]>;
  } | null>(null);

  // Single-shape rotation/resize
  const rotationStart = useRef({ angle: 0, shapeRotation: 0 });
  const rotationShapeRef = useRef<{ cx: number; cy: number } | null>(null);
  const resizeCorner = useRef<number>(-1);
  const resizeOrigShape = useRef<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const panStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  // Spacebar temporary hand tool
  const [spaceHeld, setSpaceHeld] = useState(false);
  const prevToolRef = useRef<CanvasTool>('select');

  // Pen/Stylus mode
  const [penMode, setPenMode] = useState(false);
  const penModeToolRef = useRef<CanvasTool>('select');

  // Laser trail
  const [laserTrail, setLaserTrail] = useState<{ x: number; y: number; t: number }[]>([]);
  const laserActive = useRef(false);
  const laserAnimFrame = useRef<number>(0);

  // Helper: get single selected shape id (for rotation/resize handles)
  const singleSelectedShapeId = selectedShapeIds.size === 1 && selectedStrokeIds.size === 0 ? [...selectedShapeIds][0] : null;

  // Clear selection helper
  const clearSelection = useCallback(() => {
    setSelectedShapeIds(EMPTY_SET);
    setSelectedStrokeIds(EMPTY_SET);
  }, []);

  // Clipboard for copy/paste
  const clipboardRef = useRef<{
    shapes: CanvasShape[];
    strokes: DrawingStroke[];
  } | null>(null);

  // Copy selected items
  const copySelected = useCallback(() => {
    if (selectedShapeIds.size === 0 && selectedStrokeIds.size === 0) return;
    const shapes = boardShapes.filter(s => selectedShapeIds.has(s.id));
    const strokes = boardStrokes.filter(s => selectedStrokeIds.has(s.id));
    clipboardRef.current = { shapes, strokes };
  }, [selectedShapeIds, selectedStrokeIds, boardShapes, boardStrokes]);

  // Paste clipboard items (offset by 20px)
  const pasteClipboard = useCallback(() => {
    if (!clipboardRef.current || !activeBoardId) return;
    const { shapes, strokes } = clipboardRef.current;
    const OFFSET = 20;
    const newShapeIds = new Set<string>();
    const newStrokeIds = new Set<string>();

    shapes.forEach(s => {
      const newId = uid();
      newShapeIds.add(newId);
      addCanvasShape({
        boardId: activeBoardId,
        pageId: activePageId || undefined,
        type: s.type,
        x1: s.x1 + OFFSET,
        y1: s.y1 + OFFSET,
        x2: s.x2 + OFFSET,
        y2: s.y2 + OFFSET,
        color: s.color,
        strokeWidth: s.strokeWidth,
        fill: s.fill,
        rotation: s.rotation,
      });
    });

    strokes.forEach(s => {
      const newId = uid();
      newStrokeIds.add(newId);
      addDrawingStroke({
        boardId: activeBoardId,
        pageId: activePageId || undefined,
        points: s.points.map(([x, y]) => [x + OFFSET, y + OFFSET] as [number, number]),
        pressures: s.pressures ? [...s.pressures] : undefined,
        color: s.color,
        size: s.size,
      });
    });

    // Update clipboard offset for cascading pastes
    clipboardRef.current = {
      shapes: shapes.map(s => ({ ...s, x1: s.x1 + OFFSET, y1: s.y1 + OFFSET, x2: s.x2 + OFFSET, y2: s.y2 + OFFSET })),
      strokes: strokes.map(s => ({ ...s, points: s.points.map(([x, y]) => [x + OFFSET, y + OFFSET] as [number, number]) })),
    };
  }, [activeBoardId, activePageId, addCanvasShape, addDrawingStroke]);

  // Delete all selected items
  const deleteSelected = useCallback(() => {
    selectedShapeIds.forEach(id => removeCanvasShape(id));
    selectedStrokeIds.forEach(id => removeDrawingStroke(id));
    clearSelection();
  }, [selectedShapeIds, selectedStrokeIds, removeCanvasShape, removeDrawingStroke, clearSelection]);

  // Auto-fit on board change
  const hasAutoFitted = useRef(false);
  const autoFitRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    setZoom(1); setPan({ x: 0, y: 0 }); setActiveTool('select');
    hasAutoFitted.current = false;
  }, [activeBoardId]);

  useEffect(() => {
    if (hasAutoFitted.current || boardWidgets.length === 0) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const maxWidgetRight = Math.max(...boardWidgets.map(w => w.x + w.w));
    const maxWidgetBottom = Math.max(...boardWidgets.map(w => w.y + w.h));
    if (maxWidgetRight > rect.width - 20 || maxWidgetBottom > rect.height - 20) {
      hasAutoFitted.current = true;
      requestAnimationFrame(() => autoFitRef.current?.());
    } else {
      hasAutoFitted.current = true;
    }
  }, [boardWidgets]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement).isContentEditable;

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === 'z') {
        e.preventDefault();
        undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z') || (e.shiftKey && e.key === 'Z'))) {
        e.preventDefault();
        redo();
        return;
      }

      // Copy (Ctrl+C)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'C') && !e.shiftKey) {
        if (selectedShapeIds.size > 0 || selectedStrokeIds.size > 0) {
          e.preventDefault();
          copySelected();
          return;
        }
      }

      // Paste (Ctrl+V)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'v' || e.key === 'V') && !e.shiftKey) {
        if (clipboardRef.current) {
          e.preventDefault();
          pasteClipboard();
          return;
        }
      }

      // Duplicate (Ctrl+D)
      if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) {
        if (selectedShapeIds.size > 0 || selectedStrokeIds.size > 0) {
          e.preventDefault();
          copySelected();
          pasteClipboard();
          return;
        }
      }

      if (isInput) return;

      if (e.key === ' ' && !e.repeat && !spaceHeld) {
        e.preventDefault();
        setSpaceHeld(true);
        prevToolRef.current = activeTool;
        setActiveTool('hand');
        return;
      }

      if (e.key === 'v' || e.key === 'V') setActiveTool('select');
      if (e.key === 'h' || e.key === 'H') setActiveTool('hand');
      if (e.key === 's' || e.key === 'S') setActiveTool('sticky-note');
      if (e.key === 't' || e.key === 'T') setActiveTool('text');
      if (e.key === 'p' || e.key === 'P') setActiveTool('pen');
      if (e.key === 'r' || e.key === 'R') setActiveTool('shape');
      if (e.key === 'e' || e.key === 'E') setActiveTool('eraser');
      if (e.key === 'l' || e.key === 'L') setActiveTool('laser');
      if (e.key === 'Escape') { setActiveTool('select'); clearSelection(); }
      if ((e.key === 'Delete' || e.key === 'Backspace') && (selectedShapeIds.size > 0 || selectedStrokeIds.size > 0)) {
        e.preventDefault();
        deleteSelected();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ' && spaceHeld) {
        setSpaceHeld(false);
        setActiveTool(prevToolRef.current);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => { window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('keyup', handleKeyUp); };
  }, [undo, redo, spaceHeld, activeTool, selectedShapeIds, selectedStrokeIds, deleteSelected, clearSelection, copySelected, pasteClipboard]);

  const clampZoom = useCallback((z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z)), []);

  // ── Smooth zoom engine ─────────────────────────────────────────────────────
  // All zoom inputs (wheel, touchpad pinch, touch pinch) accumulate into a pending
  // zoom-factor + focal-point and are applied once per animation frame. This removes
  // jitter, decouples render rate from input rate, and keeps zoom-to-cursor stable.
  const zoomAccumRef = useRef({
    factor: 1,        // multiplicative scale to apply
    focalX: 0,        // focal point in container-local coords
    focalY: 0,
    panDx: 0,         // pending pan offsets (for trackpad two-finger scroll)
    panDy: 0,
    rafId: 0 as number,
  });

  const flushZoomFrame = useCallback(() => {
    const acc = zoomAccumRef.current;
    acc.rafId = 0;
    const { factor, focalX, focalY, panDx, panDy } = acc;
    acc.factor = 1;
    acc.panDx = 0;
    acc.panDy = 0;

    if (panDx !== 0 || panDy !== 0) {
      setPan(p => ({ x: p.x + panDx, y: p.y + panDy }));
    }

    if (factor !== 1) {
      setZoom(prev => {
        const next = clampZoom(prev * factor);
        if (next === prev) return prev;
        const scale = next / prev;
        setPan(p => ({
          x: focalX - (focalX - p.x) * scale,
          y: focalY - (focalY - p.y) * scale,
        }));
        return next;
      });
    }
  }, [clampZoom]);

  const scheduleZoomFrame = useCallback(() => {
    const acc = zoomAccumRef.current;
    if (acc.rafId !== 0) return;
    acc.rafId = requestAnimationFrame(flushZoomFrame);
  }, [flushZoomFrame]);

  const queueZoom = useCallback((factor: number, focalX: number, focalY: number) => {
    const acc = zoomAccumRef.current;
    acc.factor *= factor;
    acc.focalX = focalX;
    acc.focalY = focalY;
    scheduleZoomFrame();
  }, [scheduleZoomFrame]);

  const queuePan = useCallback((dx: number, dy: number) => {
    const acc = zoomAccumRef.current;
    acc.panDx += dx;
    acc.panDy += dy;
    scheduleZoomFrame();
  }, [scheduleZoomFrame]);

  // ── Wheel / touchpad ──────────────────────────────────────────────────────
  const handleWheel = useCallback((e: WheelEvent) => {
    // Touchpad pinch-zoom is delivered as wheel events with synthetic ctrlKey=true.
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      // Exponential mapping → identical perceived speed in both directions, jitter-free.
      const factor = Math.exp(-e.deltaY * 0.01);
      queueZoom(factor, e.clientX - rect.left, e.clientY - rect.top);
    } else {
      // Two-finger scroll → pan. Prevent the page from scrolling underneath the board.
      e.preventDefault();
      queuePan(-e.deltaX, -e.deltaY);
    }
  }, [queueZoom, queuePan]);

  // Attach wheel as a NON-passive native listener so preventDefault() works (React's onWheel is passive).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const listener = (e: WheelEvent) => handleWheel(e);
    el.addEventListener('wheel', listener, { passive: false });
    return () => el.removeEventListener('wheel', listener);
  }, [handleWheel]);

  // ── iOS / Safari pinch (gesture events) ───────────────────────────────────
  // Safari fires non-standard `gesturestart/change/end` events for pinch on trackpads
  // and on iPad/iPhone Safari. `event.scale` is the cumulative pinch ratio since the
  // gesture began (1.0 at start). We diff it per frame for incremental zoom.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let lastScale = 1;
    let focalX = 0;
    let focalY = 0;

    const onStart = (e: any) => {
      e.preventDefault();
      lastScale = e.scale || 1;
      const rect = el.getBoundingClientRect();
      focalX = (e.clientX ?? rect.left + rect.width / 2) - rect.left;
      focalY = (e.clientY ?? rect.top + rect.height / 2) - rect.top;
    };
    const onChange = (e: any) => {
      e.preventDefault();
      const scale = e.scale || 1;
      if (scale <= 0 || lastScale <= 0) return;
      const factor = scale / lastScale;
      lastScale = scale;
      queueZoom(factor, focalX, focalY);
    };
    const onEnd = (e: any) => {
      e.preventDefault();
      lastScale = 1;
    };

    el.addEventListener('gesturestart', onStart as EventListener, { passive: false });
    el.addEventListener('gesturechange', onChange as EventListener, { passive: false });
    el.addEventListener('gestureend', onEnd as EventListener, { passive: false });
    return () => {
      el.removeEventListener('gesturestart', onStart as EventListener);
      el.removeEventListener('gesturechange', onChange as EventListener);
      el.removeEventListener('gestureend', onEnd as EventListener);
    };
  }, [queueZoom]);

  // ── Android / standards-based touch pinch ─────────────────────────────────
  // For touchscreens that don't fire Safari gesture events (iPad in Chrome, Android, etc.),
  // we listen to raw touch events. When 2+ fingers are down, we compute pinch distance and
  // mid-point and feed the same rAF-batched zoom queue.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let pinching = false;
    let lastDist = 0;
    let lastMidX = 0;
    let lastMidY = 0;

    const distance = (a: Touch, b: Touch) => {
      const dx = a.clientX - b.clientX;
      const dy = a.clientY - b.clientY;
      return Math.sqrt(dx * dx + dy * dy);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
        pinching = true;
        const [t1, t2] = [e.touches[0], e.touches[1]];
        lastDist = distance(t1, t2);
        const rect = el.getBoundingClientRect();
        lastMidX = (t1.clientX + t2.clientX) / 2 - rect.left;
        lastMidY = (t1.clientY + t2.clientY) / 2 - rect.top;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!pinching || e.touches.length < 2) return;
      e.preventDefault();
      const [t1, t2] = [e.touches[0], e.touches[1]];
      const dist = distance(t1, t2);
      if (lastDist <= 0 || dist <= 0) return;

      const rect = el.getBoundingClientRect();
      const midX = (t1.clientX + t2.clientX) / 2 - rect.left;
      const midY = (t1.clientY + t2.clientY) / 2 - rect.top;

      const factor = dist / lastDist;
      // Two-finger drag also pans the canvas for natural feel.
      const panDx = midX - lastMidX;
      const panDy = midY - lastMidY;

      lastDist = dist;
      lastMidX = midX;
      lastMidY = midY;

      if (panDx !== 0 || panDy !== 0) queuePan(panDx, panDy);
      if (factor !== 1) queueZoom(factor, midX, midY);
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        pinching = false;
        lastDist = 0;
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: false });
    el.addEventListener('touchcancel', onTouchEnd, { passive: false });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [queuePan, queueZoom]);

  // Cancel any pending zoom rAF on unmount.
  useEffect(() => {
    return () => {
      const acc = zoomAccumRef.current;
      if (acc.rafId !== 0) {
        cancelAnimationFrame(acc.rafId);
        acc.rafId = 0;
      }
    };
  }, []);


  // Use refs for stable screenToCanvas (avoids recreating all callbacks on pan/zoom change)
  const screenToCanvas = useCallback((clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: (clientX - rect.left - panRef.current.x) / zoomRef.current, y: (clientY - rect.top - panRef.current.y) / zoomRef.current };
  }, []);

  // --- Cache canvas dimensions to avoid per-frame resize ---
  const canvasSizeRef = useRef({ w: 0, h: 0 });

  const ensureCanvasSize = useCallback(() => {
    const canvas = liveCanvasRef.current;
    if (!canvas) return false;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvasSizeRef.current.w !== w || canvasSizeRef.current.h !== h) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvasSizeRef.current = { w, h };
    }
    return true;
  }, []);

  // --- Live stroke painting (full perfect-freehand quality, identical to final committed stroke) ---
  // We re-render the entire smoothed outline each frame, rAF-throttled so weak devices stay smooth.
  const livePaintRafId = useRef<number | null>(null);
  const livePaintScheduled = useRef(false);
  const lastPaintedIndex = useRef(0); // kept for compatibility with reset paths

  const paintLiveStrokeFrame = useCallback(() => {
    livePaintRafId.current = null;
    livePaintScheduled.current = false;

    const canvas = liveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { desynchronized: true });
    if (!ctx) return;

    const points = strokeRef.current;
    if (points.length === 0) return;

    const dpr = window.devicePixelRatio || 1;

    // Clear and redraw the full stroke each frame at the same fidelity as the committed SVG path.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.translate(panRef.current.x, panRef.current.y);
    ctx.scale(zoomRef.current, zoomRef.current);

    const pressures = pressureRef.current;
    const hasPressure =
      pressures.length === points.length && pressures.some(p => p !== 0.5);

    const inputPoints = points.map((pt, i) => [
      pt[0],
      pt[1],
      hasPressure ? (pressures[i] ?? 0.5) : 0.5,
    ]);

    // Same options as DrawingLayer for pixel-identical handoff
    const options = hasPressure
      ? {
          size: penSettings.size * 2,
          thinning: 0.6,
          smoothing: 0.4,
          streamline: 0.4,
          simulatePressure: false,
          easing: (t: number) => t,
          start: { cap: true, taper: 0 },
          end: { cap: true, taper: 0 },
          last: false,
        }
      : {
          size: penSettings.size * 2,
          thinning: 0.5,
          smoothing: 0.5,
          streamline: 0.5,
          simulatePressure: true,
          easing: (t: number) => t,
          start: { cap: true, taper: 0 },
          end: { cap: true, taper: 0 },
          last: false,
        };

    const outline = getStroke(inputPoints, options);

    if (outline.length >= 3) {
      ctx.beginPath();
      ctx.moveTo(outline[0][0], outline[0][1]);
      for (let i = 1; i < outline.length; i++) {
        const [x0, y0] = outline[i - 1];
        const [x1, y1] = outline[i];
        ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
      }
      ctx.closePath();
      ctx.fillStyle = penSettings.color;
      ctx.fill();
    }

    ctx.restore();
  }, [penSettings.color, penSettings.size]);

  // Schedule a paint at most once per animation frame — keeps weak devices smooth without lowering quality.
  const paintLiveStrokeIncremental = useCallback(() => {
    if (livePaintScheduled.current) return;
    livePaintScheduled.current = true;
    livePaintRafId.current = requestAnimationFrame(paintLiveStrokeFrame);
  }, [paintLiveStrokeFrame]);

  // Full redraw (used after pan/zoom changes mid-stroke) — identical path now since we always full-redraw.
  const paintLiveStrokeFull = useCallback(() => {
    ensureCanvasSize();
    lastPaintedIndex.current = 0;
    paintLiveStrokeIncremental();
  }, [ensureCanvasSize, paintLiveStrokeIncremental]);


  // --- Drawing ---
  const handleDrawingPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const pos = screenToCanvas(e.clientX, e.clientY);
    const pressure = e.pressure || 0.5;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    e.preventDefault();

    if (activeTool === 'pen') {
      isDrawing.current = true;
      strokeRef.current = [[ pos.x, pos.y ]];
      pressureRef.current = [pressure];
      lastPaintedIndex.current = 0;
      setCurrentStroke(null);
      setCurrentPressures(null);
      // Ensure canvas is sized before first paint
      ensureCanvasSize();
    } else if (activeTool === 'shape') {
      isShaping.current = true;
      setCurrentShape({ type: shapeSettings.shapeType, x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y, color: shapeSettings.color, strokeWidth: shapeSettings.strokeWidth, fill: shapeSettings.fill });
    }
  }, [activeTool, screenToCanvas, shapeSettings, ensureCanvasSize]);

  const handleDrawingPointerMove = useCallback((e: React.PointerEvent) => {
    // CRITICAL: Verify the primary button is still pressed. If pointerup/cancel
    // happened outside our handler (lost capture, OS gesture, tab switch), the
    // isDrawing flag could be stale → causing ghost lines while hovering.
    if (isDrawing.current) {
      if (e.buttons === 0) {
        // Pointer is no longer pressed — finish the stroke cleanly.
        handleDrawingPointerUp();
        return;
      }
      // Use coalesced events for maximum point capture
      const events = (e.nativeEvent as PointerEvent).getCoalescedEvents?.() ?? [e.nativeEvent as PointerEvent];
      for (const evt of events) {
        const pos = screenToCanvas(evt.clientX, evt.clientY);
        const pressure = evt.pressure || 0.5;
        strokeRef.current.push([pos.x, pos.y]);
        pressureRef.current.push(pressure);
      }
      // Paint IMMEDIATELY — no rAF delay for lowest possible latency
      paintLiveStrokeIncremental();
    } else if (isShaping.current) {
      if (e.buttons === 0) {
        handleDrawingPointerUp();
        return;
      }
      const pos = screenToCanvas(e.clientX, e.clientY);
      setCurrentShape(prev => prev ? { ...prev, x2: pos.x, y2: pos.y } : null);
    }
  }, [screenToCanvas, paintLiveStrokeIncremental]);

  const handleDrawingPointerUp = useCallback(() => {
    // Cancel any pending live paint frame so we don't repaint after clearing
    if (livePaintRafId.current !== null) {
      cancelAnimationFrame(livePaintRafId.current);
      livePaintRafId.current = null;
    }
    livePaintScheduled.current = false;
    // Clear the live canvas
    const canvas = liveCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    lastPaintedIndex.current = 0;
    const finalStroke = strokeRef.current;
    const finalPressures = pressureRef.current;
    if (isDrawing.current && finalStroke.length > 1 && activeBoardId) {
      addDrawingStroke({
        boardId: activeBoardId,
        pageId: activePageId || undefined,
        points: finalStroke,
        pressures: finalPressures.length > 0 ? finalPressures : undefined,
        color: penSettings.color,
        size: penSettings.size,
      });
    }
    if (isShaping.current && currentShape && activeBoardId) {
      const dx = Math.abs(currentShape.x2 - currentShape.x1);
      const dy = Math.abs(currentShape.y2 - currentShape.y1);
      if (dx > 5 || dy > 5) {
        addCanvasShape({ boardId: activeBoardId, pageId: activePageId || undefined, type: currentShape.type, x1: currentShape.x1, y1: currentShape.y1, x2: currentShape.x2, y2: currentShape.y2, color: currentShape.color, strokeWidth: currentShape.strokeWidth, fill: currentShape.fill });
      }
    }
    isDrawing.current = false; isShaping.current = false;
    setCurrentStroke(null); setCurrentPressures(null); setCurrentShape(null);
  }, [currentShape, activeBoardId, activePageId, addDrawingStroke, addCanvasShape, penSettings]);

  // --- Hit tests ---
  const hitTestShape = useCallback((canvasX: number, canvasY: number) => {
    for (let i = boardShapes.length - 1; i >= 0; i--) {
      const shape = boardShapes[i];
      const sx = Math.min(shape.x1, shape.x2);
      const sy = Math.min(shape.y1, shape.y2);
      const sw = Math.abs(shape.x2 - shape.x1);
      const sh = Math.abs(shape.y2 - shape.y1);
      const cx = sx + sw / 2;
      const cy = sy + sh / 2;
      const rot = -(shape.rotation || 0);
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const dx = canvasX - cx;
      const dy = canvasY - cy;
      const localX = cx + dx * cos - dy * sin;
      const localY = cy + dx * sin + dy * cos;
      const pad = 8;
      if (localX >= sx - pad && localX <= sx + sw + pad && localY >= sy - pad && localY <= sy + sh + pad) {
        return shape.id;
      }
    }
    return null;
  }, [boardShapes]);

  const hitTestStroke = useCallback((canvasX: number, canvasY: number) => {
    const hitR = 12;
    for (let i = boardStrokes.length - 1; i >= 0; i--) {
      const stroke = boardStrokes[i];
      const pts = stroke.points;
      for (let j = 1; j < pts.length; j++) {
        const [ax, ay] = pts[j - 1];
        const [bx, by] = pts[j];
        const ddx = bx - ax, ddy = by - ay;
        const lenSq = ddx * ddx + ddy * ddy;
        let dist: number;
        if (lenSq === 0) {
          dist = Math.hypot(canvasX - ax, canvasY - ay);
        } else {
          const t = Math.max(0, Math.min(1, ((canvasX - ax) * ddx + (canvasY - ay) * ddy) / lenSq));
          dist = Math.hypot(canvasX - (ax + t * ddx), canvasY - (ay + t * ddy));
        }
        if (dist < hitR + stroke.size) return stroke.id;
      }
    }
    return null;
  }, [boardStrokes]);

  const hitTestRotationHandle = useCallback((canvasX: number, canvasY: number, shapeId: string) => {
    const shape = boardShapes.find(s => s.id === shapeId);
    if (!shape) return false;
    const sx = Math.min(shape.x1, shape.x2);
    const sy = Math.min(shape.y1, shape.y2);
    const sw = Math.abs(shape.x2 - shape.x1);
    const sh = Math.abs(shape.y2 - shape.y1);
    const cx = sx + sw / 2;
    const cy = sy + sh / 2;
    const rot = shape.rotation || 0;
    const pad = 6;
    const rotHandleOffset = 28;
    const handleLocalX = cx;
    const handleLocalY = sy - pad - rotHandleOffset;
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);
    const handleWorldX = cx + (handleLocalX - cx) * cosR - (handleLocalY - cy) * sinR;
    const handleWorldY = cy + (handleLocalX - cx) * sinR + (handleLocalY - cy) * cosR;
    const hitR = 12 / zoom;
    return Math.hypot(canvasX - handleWorldX, canvasY - handleWorldY) < hitR;
  }, [boardShapes, zoom]);

  const hitTestResizeHandle = useCallback((canvasX: number, canvasY: number, shapeId: string) => {
    const shape = boardShapes.find(s => s.id === shapeId);
    if (!shape) return -1;
    const sx = Math.min(shape.x1, shape.x2);
    const sy = Math.min(shape.y1, shape.y2);
    const sw = Math.abs(shape.x2 - shape.x1);
    const sh = Math.abs(shape.y2 - shape.y1);
    const cx = sx + sw / 2;
    const cy = sy + sh / 2;
    const rot = -(shape.rotation || 0);
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);
    const dx = canvasX - cx;
    const dy = canvasY - cy;
    const localX = cx + dx * cosR - dy * sinR;
    const localY = cy + dx * sinR + dy * cosR;
    const pad = 6;
    const hitR = 10 / zoom;
    const corners = [
      [sx - pad, sy - pad],
      [sx + sw + pad, sy - pad],
      [sx + sw + pad, sy + sh + pad],
      [sx - pad, sy + sh + pad],
    ];
    for (let i = 0; i < corners.length; i++) {
      if (Math.abs(localX - corners[i][0]) < hitR && Math.abs(localY - corners[i][1]) < hitR) {
        return i;
      }
    }
    return -1;
  }, [boardShapes, zoom]);

  // --- Marquee selection logic ---
  const getItemsInMarquee = useCallback((m: { x1: number; y1: number; x2: number; y2: number }) => {
    const mx1 = Math.min(m.x1, m.x2);
    const my1 = Math.min(m.y1, m.y2);
    const mx2 = Math.max(m.x1, m.x2);
    const my2 = Math.max(m.y1, m.y2);

    const shapeIds = new Set<string>();
    for (const shape of boardShapes) {
      const sx = Math.min(shape.x1, shape.x2);
      const sy = Math.min(shape.y1, shape.y2);
      const sw = Math.abs(shape.x2 - shape.x1);
      const sh = Math.abs(shape.y2 - shape.y1);
      // Check if shape bbox intersects marquee
      if (sx + sw >= mx1 && sx <= mx2 && sy + sh >= my1 && sy <= my2) {
        shapeIds.add(shape.id);
      }
    }

    const strokeIds = new Set<string>();
    for (const stroke of boardStrokes) {
      let intersects = false;
      for (const [px, py] of stroke.points) {
        if (px >= mx1 && px <= mx2 && py >= my1 && py <= my2) {
          intersects = true;
          break;
        }
      }
      if (intersects) strokeIds.add(stroke.id);
    }

    return { shapeIds, strokeIds };
  }, [boardShapes, boardStrokes]);

  // --- Start multi-drag for selected items ---
  const startMultiDrag = useCallback((pos: { x: number; y: number }, element: HTMLElement, pointerId: number) => {
    isDragging.current = true;
    const origShapes = new Map<string, { x1: number; y1: number; x2: number; y2: number }>();
    selectedShapeIds.forEach(id => {
      const shape = boardShapes.find(s => s.id === id);
      if (shape) origShapes.set(id, { x1: shape.x1, y1: shape.y1, x2: shape.x2, y2: shape.y2 });
    });
    const origStrokes = new Map<string, [number, number][]>();
    selectedStrokeIds.forEach(id => {
      const stroke = boardStrokes.find(s => s.id === id);
      if (stroke) origStrokes.set(id, stroke.points.map(p => [...p] as [number, number]));
    });
    dragStart.current = { x: pos.x, y: pos.y, origShapes, origStrokes };
    element.setPointerCapture(pointerId);
  }, [selectedShapeIds, selectedStrokeIds, boardShapes, boardStrokes]);

  // --- Canvas pointer handlers ---
  const handleCanvasPointerDown = useCallback((e: React.PointerEvent) => {
    if (activeTool === 'pen' || activeTool === 'eraser' || activeTool === 'shape') return;

    if (activeTool === 'select' && e.button === 0 && e.currentTarget === e.target) {
      const pos = screenToCanvas(e.clientX, e.clientY);

      // Check resize handles (single shape only)
      if (singleSelectedShapeId) {
        const corner = hitTestResizeHandle(pos.x, pos.y, singleSelectedShapeId);
        if (corner >= 0) {
          const shape = boardShapes.find(s => s.id === singleSelectedShapeId);
          if (shape) {
            isResizing.current = true;
            resizeCorner.current = corner;
            resizeOrigShape.current = { x1: shape.x1, y1: shape.y1, x2: shape.x2, y2: shape.y2 };
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            e.preventDefault();
            return;
          }
        }
      }
      
      // Check rotation handle (single shape only)
      if (singleSelectedShapeId && hitTestRotationHandle(pos.x, pos.y, singleSelectedShapeId)) {
        const shape = boardShapes.find(s => s.id === singleSelectedShapeId);
        if (shape) {
          isRotating.current = true;
          const sx = Math.min(shape.x1, shape.x2);
          const sy = Math.min(shape.y1, shape.y2);
          const sw = Math.abs(shape.x2 - shape.x1);
          const sh = Math.abs(shape.y2 - shape.y1);
          const cx = sx + sw / 2;
          const cy = sy + sh / 2;
          rotationShapeRef.current = { cx, cy };
          rotationStart.current = {
            angle: Math.atan2(pos.y - cy, pos.x - cx),
            shapeRotation: shape.rotation || 0,
          };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          e.preventDefault();
          return;
        }
      }

      // Check if clicking on an already-selected item → start multi-drag
      const hitShapeId = hitTestShape(pos.x, pos.y);
      if (hitShapeId && selectedShapeIds.has(hitShapeId)) {
        startMultiDrag(pos, e.currentTarget as HTMLElement, e.pointerId);
        e.preventDefault();
        return;
      }

      const hitStrokeId = hitTestStroke(pos.x, pos.y);
      if (hitStrokeId && selectedStrokeIds.has(hitStrokeId)) {
        startMultiDrag(pos, e.currentTarget as HTMLElement, e.pointerId);
        e.preventDefault();
        return;
      }

      // Click on unselected shape → select it (Shift to add)
      if (hitShapeId) {
        if (e.shiftKey) {
          setSelectedShapeIds(prev => { const next = new Set(prev); next.add(hitShapeId); return next; });
        } else {
          setSelectedShapeIds(new Set([hitShapeId]));
          setSelectedStrokeIds(EMPTY_SET);
        }
        startMultiDrag(pos, e.currentTarget as HTMLElement, e.pointerId);
        e.preventDefault();
        return;
      }

      // Click on unselected stroke → select it (Shift to add)
      if (hitStrokeId) {
        if (e.shiftKey) {
          setSelectedStrokeIds(prev => { const next = new Set(prev); next.add(hitStrokeId); return next; });
        } else {
          setSelectedStrokeIds(new Set([hitStrokeId]));
          setSelectedShapeIds(EMPTY_SET);
        }
        startMultiDrag(pos, e.currentTarget as HTMLElement, e.pointerId);
        e.preventDefault();
        return;
      }

      // Clicked empty space → start marquee
      if (!e.shiftKey) clearSelection();
      isMarqueeSelecting.current = true;
      setMarquee({ x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y });
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }

    // Placement tools
    if (PLACEMENT_TOOLS.has(activeTool) && e.button === 0 && e.currentTarget === e.target) {
      const pos = screenToCanvas(e.clientX, e.clientY);
      const type: WidgetType = activeTool as WidgetType;
      const store = useBoardStore.getState();
      const id = Math.random().toString(36).slice(2, 10);
      const textW = Math.max(240, textSettings.fontSize * 15);
      const textH = Math.max(48, Math.round(textSettings.fontSize * 1.6));
      const defaults = type === 'sticky-note' ? { w: 200, h: 200 } : { w: textW, h: textH };
      const config = type === 'text' ? { textConfig: { fontSize: textSettings.fontSize, fontFamily: textSettings.fontFamily, color: textSettings.color, hasBg: textSettings.hasBg } } : {};
      const widget = { id, boardId: store.activeBoardId!, pageId: store.activePageId || undefined, type, x: pos.x - defaults.w / 2, y: pos.y - defaults.h / 2, w: defaults.w, h: defaults.h, zIndex: store.maxZIndex + 1, config };
      useBoardStore.setState(s => ({
        widgets: [...s.widgets, widget],
        maxZIndex: s.maxZIndex + 1,
      }));
      store.pushUndo({ type: 'addWidget', widget });
      return;
    }

    // Hand tool
    if ((activeTool === 'hand' && e.button === 0 && e.currentTarget === e.target) || e.button === 1) {
      if (isRotating.current || isResizing.current) return;
      isPanning.current = true;
      panStart.current = { x: e.clientX, y: e.clientY, panX: panRef.current.x, panY: panRef.current.y };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      e.preventDefault();
    }
  }, [activeTool, screenToCanvas, textSettings, singleSelectedShapeId, selectedShapeIds, selectedStrokeIds, hitTestRotationHandle, hitTestResizeHandle, hitTestShape, hitTestStroke, boardShapes, startMultiDrag, clearSelection]);

  const handleCanvasPointerMove = useCallback((e: React.PointerEvent) => {
    // Marquee
    if (isMarqueeSelecting.current) {
      const pos = screenToCanvas(e.clientX, e.clientY);
      setMarquee(prev => prev ? { ...prev, x2: pos.x, y2: pos.y } : null);
      // Live update selection during marquee
      if (marquee) {
        const m = { x1: marquee.x1, y1: marquee.y1, x2: pos.x, y2: pos.y };
        const { shapeIds, strokeIds } = getItemsInMarquee(m);
        setSelectedShapeIds(shapeIds);
        setSelectedStrokeIds(strokeIds);
      }
      return;
    }

    // Multi-drag
    if (isDragging.current && dragStart.current) {
      const pos = screenToCanvas(e.clientX, e.clientY);
      const dx = pos.x - dragStart.current.x;
      const dy = pos.y - dragStart.current.y;
      dragStart.current.origShapes.forEach((orig, id) => {
        updateCanvasShape(id, { x1: orig.x1 + dx, y1: orig.y1 + dy, x2: orig.x2 + dx, y2: orig.y2 + dy });
      });
      dragStart.current.origStrokes.forEach((origPts, id) => {
        const newPoints: [number, number][] = origPts.map(([px, py]) => [px + dx, py + dy]);
        updateDrawingStroke(id, { points: newPoints });
      });
      return;
    }

    // Resize
    if (isResizing.current && singleSelectedShapeId && resizeOrigShape.current !== null) {
      const pos = screenToCanvas(e.clientX, e.clientY);
      const shape = boardShapes.find(s => s.id === singleSelectedShapeId);
      if (!shape) return;
      const rot = shape.rotation || 0;
      const orig = resizeOrigShape.current;
      const osx = Math.min(orig.x1, orig.x2);
      const osy = Math.min(orig.y1, orig.y2);
      const osw = Math.abs(orig.x2 - orig.x1);
      const osh = Math.abs(orig.y2 - orig.y1);
      const ocx = osx + osw / 2;
      const ocy = osy + osh / 2;
      const cos = Math.cos(-rot);
      const sin = Math.sin(-rot);
      const ddx = pos.x - ocx;
      const ddy = pos.y - ocy;
      const localX = ocx + ddx * cos - ddy * sin;
      const localY = ocy + ddx * sin + ddy * cos;
      const pad = 6;
      let newX1 = osx, newY1 = osy, newX2 = osx + osw, newY2 = osy + osh;
      const corner = resizeCorner.current;
      if (corner === 0) { newX1 = localX + pad; newY1 = localY + pad; }
      else if (corner === 1) { newX2 = localX - pad; newY1 = localY + pad; }
      else if (corner === 2) { newX2 = localX - pad; newY2 = localY - pad; }
      else if (corner === 3) { newX1 = localX + pad; newY2 = localY - pad; }
      if (Math.abs(newX2 - newX1) < 10) return;
      if (Math.abs(newY2 - newY1) < 10) return;
      if (e.shiftKey) {
        const size = Math.max(Math.abs(newX2 - newX1), Math.abs(newY2 - newY1));
        if (corner === 0) { newX1 = newX2 - size; newY1 = newY2 - size; }
        else if (corner === 1) { newX2 = newX1 + size; newY1 = newY2 - size; }
        else if (corner === 2) { newX2 = newX1 + size; newY2 = newY1 + size; }
        else if (corner === 3) { newX1 = newX2 - size; newY2 = newY1 + size; }
      }
      updateCanvasShape(singleSelectedShapeId, { x1: newX1, y1: newY1, x2: newX2, y2: newY2 });
      return;
    }

    // Rotation
    if (isRotating.current && rotationShapeRef.current && singleSelectedShapeId) {
      const pos = screenToCanvas(e.clientX, e.clientY);
      const { cx, cy } = rotationShapeRef.current;
      const currentAngle = Math.atan2(pos.y - cy, pos.x - cx);
      const deltaAngle = currentAngle - rotationStart.current.angle;
      let newRotation = rotationStart.current.shapeRotation + deltaAngle;
      if (e.shiftKey) {
        const snap = Math.PI / 12;
        newRotation = Math.round(newRotation / snap) * snap;
      }
      updateCanvasShape(singleSelectedShapeId, { rotation: newRotation });
      return;
    }
    if (!isPanning.current) return;
    setPan({ x: panStart.current.panX + (e.clientX - panStart.current.x), y: panStart.current.panY + (e.clientY - panStart.current.y) });
  }, [screenToCanvas, singleSelectedShapeId, updateCanvasShape, updateDrawingStroke, boardShapes, marquee, getItemsInMarquee]);

  const handleCanvasPointerUp = useCallback((_e: React.PointerEvent) => {
    // Marquee end
    if (isMarqueeSelecting.current && marquee) {
      const { shapeIds, strokeIds } = getItemsInMarquee(marquee);
      setSelectedShapeIds(shapeIds);
      setSelectedStrokeIds(strokeIds);
      isMarqueeSelecting.current = false;
      setMarquee(null);
      return;
    }

    // Multi-drag end
    if (isDragging.current && dragStart.current) {
      const store = useBoardStore.getState();
      // Push undo for each moved shape
      dragStart.current.origShapes.forEach((orig, id) => {
        const shape = boardShapes.find(s => s.id === id);
        if (shape) {
          const oldShape = { ...shape, ...orig };
          store.pushUndo({ type: 'updateShape', from: oldShape, to: shape });
        }
      });
      // Push undo for each moved stroke
      dragStart.current.origStrokes.forEach((origPts, id) => {
        const stroke = boardStrokes.find(s => s.id === id);
        if (stroke) {
          const oldStroke = { ...stroke, points: origPts };
          store.pushUndo({ type: 'updateStroke', from: oldStroke, to: stroke });
        }
      });
      isDragging.current = false;
      dragStart.current = null;
      return;
    }

    // Resize end
    if (isResizing.current && singleSelectedShapeId) {
      const shape = boardShapes.find(s => s.id === singleSelectedShapeId);
      if (shape && resizeOrigShape.current) {
        const oldShape = { ...shape, ...resizeOrigShape.current };
        useBoardStore.getState().pushUndo({ type: 'updateShape', from: oldShape, to: shape });
      }
      isResizing.current = false;
      resizeCorner.current = -1;
      resizeOrigShape.current = null;
      return;
    }
    // Rotation end
    if (isRotating.current && singleSelectedShapeId) {
      const shape = boardShapes.find(s => s.id === singleSelectedShapeId);
      if (shape) {
        const oldShape = { ...shape, rotation: rotationStart.current.shapeRotation };
        useBoardStore.getState().pushUndo({ type: 'updateShape', from: oldShape, to: shape });
      }
      isRotating.current = false;
      rotationShapeRef.current = null;
      return;
    }
    isPanning.current = false;
  }, [singleSelectedShapeId, boardShapes, boardStrokes, marquee, getItemsInMarquee]);

  const handleZoomIn = useCallback(() => setZoom(z => clampZoom(z + ZOOM_STEP)), [clampZoom]);
  const handleZoomOut = useCallback(() => setZoom(z => clampZoom(z - ZOOM_STEP)), [clampZoom]);

  const handleFitToCenter = useCallback(() => {
    if (boardWidgets.length === 0) { setPan({ x: 0, y: 0 }); setZoom(1); return; }
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    boardWidgets.forEach(w => { minX = Math.min(minX, w.x); minY = Math.min(minY, w.y); maxX = Math.max(maxX, w.x + w.w); maxY = Math.max(maxY, w.y + w.h); });
    // Also include strokes and shapes in bounding box
    boardStrokes.forEach(s => { s.points.forEach(([x, y]) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }); });
    boardShapes.forEach(s => { minX = Math.min(minX, s.x1, s.x2); minY = Math.min(minY, s.y1, s.y2); maxX = Math.max(maxX, s.x1, s.x2); maxY = Math.max(maxY, s.y1, s.y2); });
    const padding = Math.min(80, rect.width * 0.05);
    const contentW = maxX - minX;
    const contentH = maxY - minY;
    if (contentW <= 0 || contentH <= 0) { setPan({ x: 0, y: 0 }); setZoom(1); return; }
    const newZoom = clampZoom(Math.min((rect.width - padding * 2) / contentW, (rect.height - padding * 2) / contentH, 1.5));
    setPan({ x: rect.width / 2 - ((minX + maxX) / 2) * newZoom, y: rect.height / 2 - ((minY + maxY) / 2) * newZoom });
    setZoom(newZoom);
  }, [boardWidgets, boardStrokes, boardShapes, clampZoom]);

  // Keep ref updated for auto-fit on load
  autoFitRef.current = handleFitToCenter;

  const handleClearDrawings = useCallback(() => { if (activeBoardId) clearBoardDrawings(activeBoardId); }, [activeBoardId, clearBoardDrawings]);

  // --- Eraser ---
  const ERASER_RADIUS = 12;

  const distToSegment = useCallback((px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
    const dx = bx - ax, dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }, []);

  const eraseAtPoint = useCallback((canvasX: number, canvasY: number) => {
    const r = ERASER_RADIUS / zoom;
    for (const stroke of boardStrokes) {
      for (let i = 0; i < stroke.points.length - 1; i++) {
        const [x1, y1] = stroke.points[i];
        const [x2, y2] = stroke.points[i + 1];
        if (distToSegment(canvasX, canvasY, x1, y1, x2, y2) < r + stroke.size / 2) {
          removeDrawingStroke(stroke.id);
          break;
        }
      }
      if (stroke.points.length === 1) {
        const [x1, y1] = stroke.points[0];
        if (Math.hypot(canvasX - x1, canvasY - y1) < r) {
          removeDrawingStroke(stroke.id);
        }
      }
    }
    for (const shape of boardShapes) {
      const cx = (shape.x1 + shape.x2) / 2;
      const cy = (shape.y1 + shape.y2) / 2;
      const hw = Math.abs(shape.x2 - shape.x1) / 2 + r;
      const hh = Math.abs(shape.y2 - shape.y1) / 2 + r;
      if (Math.abs(canvasX - cx) < hw && Math.abs(canvasY - cy) < hh) {
        removeCanvasShape(shape.id);
      }
    }
    const removeWidget = useBoardStore.getState().removeWidget;
    for (const w of boardWidgets) {
      if (w.type === 'text' || w.type === 'sticky-note') {
        if (canvasX >= w.x && canvasX <= w.x + w.w && canvasY >= w.y && canvasY <= w.y + w.h) {
          removeWidget(w.id);
        }
      }
    }
  }, [zoom, boardStrokes, boardShapes, boardWidgets, removeDrawingStroke, removeCanvasShape, distToSegment]);

  const handleEraserPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0) return;
    isErasing.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const pos = screenToCanvas(e.clientX, e.clientY);
    eraseAtPoint(pos.x, pos.y);
    e.preventDefault(); e.stopPropagation();
  }, [screenToCanvas, eraseAtPoint]);

  const handleEraserPointerMove = useCallback((e: React.PointerEvent) => {
    const cursor = document.getElementById('eraser-cursor');
    if (cursor) {
      cursor.style.left = `${e.clientX}px`;
      cursor.style.top = `${e.clientY}px`;
    }
    if (!isErasing.current) return;
    const pos = screenToCanvas(e.clientX, e.clientY);
    eraseAtPoint(pos.x, pos.y);
  }, [screenToCanvas, eraseAtPoint]);

  const handleEraserPointerUp = useCallback(() => {
    isErasing.current = false;
  }, []);

  // Laser fade animation loop
  useEffect(() => {
    if (activeTool !== 'laser') {
      setLaserTrail([]);
      return;
    }
    const FADE_MS = 1200;
    const tick = () => {
      const now = Date.now();
      setLaserTrail(prev => {
        const filtered = prev.filter(p => now - p.t < FADE_MS);
        return filtered.length !== prev.length ? filtered : prev;
      });
      laserAnimFrame.current = requestAnimationFrame(tick);
    };
    laserAnimFrame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(laserAnimFrame.current);
  }, [activeTool]);

  if (!activeBoardId) return <div className="flex-1 bg-background" />;

  const isEmpty = boardWidgets.length === 0 && boardStrokes.length === 0 && boardShapes.length === 0;

  const cursorStyle = activeTool === 'pen' ? 'crosshair'
    : activeTool === 'eraser' ? 'none'
    : activeTool === 'shape' ? 'crosshair'
    : activeTool === 'sticky-note' ? 'crosshair'
    : activeTool === 'text' ? 'text'
    : activeTool === 'laser' ? 'none'
    : activeTool === 'hand' ? (isPanning.current ? 'grabbing' : 'grab')
    : activeTool === 'select' && isMarqueeSelecting.current ? 'crosshair'
    : 'default';

  return (
    <div
      ref={containerRef}
      data-board-canvas
      className="flex-1 relative overflow-hidden bg-secondary/30"
      style={{ cursor: cursorStyle, touchAction: 'none' }}
      onPointerDown={(e) => {
        // Auto pen mode detection (skip in classroom mode — stylus is default there)
        if (!classroomMode && e.pointerType === 'pen' && !penMode) {
          setPenMode(true);
          penModeToolRef.current = activeTool;
          setActiveTool('pen');
        }
        // Palm rejection: in pen mode OR classroom mode, ignore touch for drawing
        if ((penMode || classroomMode) && e.pointerType === 'touch') {
          e.preventDefault();
          return;
        }
        handleCanvasPointerDown(e);
      }}
      onPointerMove={(e) => {
        if ((penMode || classroomMode) && e.pointerType === 'touch') return;
        handleCanvasPointerMove(e);
      }}
      onPointerUp={(e) => {
        if ((penMode || classroomMode) && e.pointerType === 'touch') return;
        if (rafId.current) { cancelAnimationFrame(rafId.current); rafId.current = 0; }
        handleCanvasPointerUp(e);
      }}
    >
      {/* Pen mode banner */}
      {penMode && !hiddenUI && !classroomMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-3 bg-primary/95 text-primary-foreground px-4 py-2 rounded-xl shadow-2xl backdrop-blur-xl border border-primary-foreground/10"
          style={{ boxShadow: '0 8px 32px -8px rgba(0,0,0,0.3)' }}>
          <Pen className="h-4 w-4" />
          <span className="text-sm font-semibold">Pero rejimi</span>
          <span className="text-xs opacity-70">Stylus aniqlandi — barmoq bilan surish, pero bilan chizish</span>
          <button
            onClick={() => {
              setPenMode(false);
              setActiveTool(penModeToolRef.current);
            }}
            className="ml-2 flex items-center gap-1.5 px-3 py-1 rounded-lg bg-primary-foreground/15 hover:bg-primary-foreground/25 transition-colors text-xs font-semibold"
          >
            <X className="h-3 w-3" />
            Chiqish
          </button>
        </div>
      )}

      {/* Dot grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle, hsl(var(--muted-foreground) / 0.08) 1px, transparent 1px)`,
          backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
          backgroundPosition: `${pan.x % (24 * zoom)}px ${pan.y % (24 * zoom)}px`,
        }}
      />

      {/* Widget layer */}
      <div
        data-board-transform
        className="absolute origin-top-left"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          willChange: 'transform',
          width: 0,
          height: 0,
          zIndex: (activeTool === 'pen' || activeTool === 'shape' || activeTool === 'eraser') ? 10 : 40,
        }}
      >
        {boardWidgets.map(widget => {
          const frameless = FRAMELESS_TYPES.has(widget.type);
          return (
            <AppWindow key={widget.id} widget={widget} zoom={zoom} frameless={frameless} classroomMode={classroomMode}>
              <LazyWidgetWrapper type={widget.type} widgetId={widget.id} />
            </AppWindow>
          );
        })}
      </div>

      {/* Drawing layer */}
      <DrawingLayer
        strokes={boardStrokes} shapes={boardShapes}
        currentStroke={currentStroke} currentPressures={currentPressures}
        currentColor={penSettings.color} currentSize={penSettings.size}
        currentShape={currentShape}
        pan={pan} zoom={zoom}
        selectedShapeIds={activeTool === 'select' ? selectedShapeIds : EMPTY_SET}
        selectedStrokeIds={activeTool === 'select' ? selectedStrokeIds : EMPTY_SET}
        marquee={activeTool === 'select' ? marquee : null}
      />

      {/* Live stroke canvas — renders directly via Canvas2D, zero React overhead */}
      <canvas
        ref={liveCanvasRef}
        className="absolute inset-0 pointer-events-none z-[25]"
        style={{ width: '100%', height: '100%' }}
      />

      {/* Drawing/shape overlay */}
      {(activeTool === 'pen' || activeTool === 'shape') && (
        <div className="absolute inset-0 z-30" style={{ cursor: 'crosshair', touchAction: 'none' }}
          onPointerDown={(e) => {
            if ((penMode || classroomMode) && e.pointerType === 'touch') { e.preventDefault(); return; }
            handleDrawingPointerDown(e);
          }}
          onPointerMove={(e) => {
            if ((penMode || classroomMode) && e.pointerType === 'touch') return;
            handleDrawingPointerMove(e);
          }}
          onPointerUp={(e) => {
            if ((penMode || classroomMode) && e.pointerType === 'touch') return;
            handleDrawingPointerUp();
          }}
          onPointerCancel={() => {
            // OS/browser cancelled the pointer (gesture, modal, lost focus).
            // Always reset the drawing state so we don't ghost-draw on next move.
            handleDrawingPointerUp();
          }}
          onPointerLeave={(e) => {
            // If the user releases outside the canvas, the up event may never
            // reach us. If buttons are no longer pressed, end the stroke.
            if (e.buttons === 0 && (isDrawing.current || isShaping.current)) {
              handleDrawingPointerUp();
            }
          }}
        />
      )}

      {/* Eraser overlay */}
      {activeTool === 'eraser' && (
        <div className="absolute inset-0 z-30"
          style={{ cursor: 'none', touchAction: 'none' }}
          onPointerDown={(e) => {
            if ((penMode || classroomMode) && e.pointerType === 'touch') { e.preventDefault(); return; }
            handleEraserPointerDown(e);
          }}
          onPointerMove={(e) => {
            if ((penMode || classroomMode) && e.pointerType === 'touch') return;
            handleEraserPointerMove(e);
          }}
          onPointerUp={(e) => {
            if ((penMode || classroomMode) && e.pointerType === 'touch') return;
            handleEraserPointerUp();
          }}
        >
          <div className={`pointer-events-none fixed rounded-full border-2 border-destructive bg-destructive/20 -translate-x-1/2 -translate-y-1/2 ${classroomMode ? 'w-10 h-10' : 'w-6 h-6'}`}
            style={{ left: 'var(--eraser-x, -100px)', top: 'var(--eraser-y, -100px)' }} id="eraser-cursor" />
        </div>
      )}

      {/* Laser overlay */}
      {activeTool === 'laser' && (
        <div className="absolute inset-0 z-30"
          style={{ cursor: 'none', touchAction: 'none' }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            laserActive.current = true;
            const pos = screenToCanvas(e.clientX, e.clientY);
            setLaserTrail(prev => [...prev, { x: pos.x, y: pos.y, t: Date.now() }]);
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            e.preventDefault();
          }}
          onPointerMove={(e) => {
            const dot = document.getElementById('laser-cursor');
            if (dot) { dot.style.left = `${e.clientX}px`; dot.style.top = `${e.clientY}px`; }
            if (!laserActive.current) return;
            const pos = screenToCanvas(e.clientX, e.clientY);
            setLaserTrail(prev => [...prev, { x: pos.x, y: pos.y, t: Date.now() }]);
          }}
          onPointerUp={() => { laserActive.current = false; }}
        >
          {/* Laser cursor dot */}
          <div id="laser-cursor" className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2"
            style={{ left: '-100px', top: '-100px' }}>
            <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_2px_rgba(239,68,68,0.6)]" />
          </div>
          {/* Laser trail SVG */}
          <svg className="absolute inset-0 pointer-events-none" style={{ width: '100%', height: '100%' }}>
            <defs>
              <filter id="laser-glow">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {laserTrail.length > 1 && (() => {
                const FADE_MS = 1200;
                const now = Date.now();
                const segments: JSX.Element[] = [];
                for (let i = 1; i < laserTrail.length; i++) {
                  const p0 = laserTrail[i - 1];
                  const p1 = laserTrail[i];
                  const age = now - p1.t;
                  const opacity = Math.max(0, 1 - age / FADE_MS);
                  if (opacity <= 0) continue;
                  segments.push(
                    <line
                      key={i}
                      x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y}
                      stroke={`rgba(239, 68, 68, ${opacity})`}
                      strokeWidth={3 / zoom}
                      strokeLinecap="round"
                      filter="url(#laser-glow)"
                    />
                  );
                }
                return segments;
              })()}
            </g>
          </svg>
        </div>
      )}

      {!hiddenUI && (
        <CanvasToolbar
          activeTool={activeTool}
          onToolChange={(tool) => { setActiveTool(tool); if (tool !== 'select') clearSelection(); }}
          penSettings={penSettings}
          onPenSettingsChange={setPenSettings}
          shapeSettings={shapeSettings}
          onShapeSettingsChange={setShapeSettings}
          textSettings={textSettings}
          onTextSettingsChange={setTextSettings}
          onClearDrawings={handleClearDrawings}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={undo}
          onRedo={redo}
          classroomMode={classroomMode}
        />
      )}
      {!hiddenUI && <CanvasControls zoom={zoom} onZoomIn={handleZoomIn} onZoomOut={handleZoomOut} onFitToCenter={handleFitToCenter} classroomMode={classroomMode} />}
      {isEmpty && !hiddenUI && <EmptyBoard />}
    </div>
  );
}
