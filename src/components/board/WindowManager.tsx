import { useBoardStore } from '@/stores/boardStore';
import { AppWindow } from './AppWindow';
import { EmptyBoard } from './EmptyBoard';
import { CanvasControls } from './CanvasControls';
import { CanvasToolbar, CanvasTool, PenSettings, ShapeSettings, TextSettings } from './CanvasToolbar';
import { DrawingLayer } from './DrawingLayer';
import { YouTubeWidget } from '@/components/board/widgets/YouTubeWidget';
import { NotesWidget } from '@/components/board/widgets/NotesWidget';
import { TasksWidget } from '@/components/board/widgets/TasksWidget';
import { StickyNoteWidget } from '@/components/board/widgets/StickyNoteWidget';
import { TextLabelWidget } from '@/components/board/widgets/TextLabelWidget';
import { PomodoroWidget } from '@/components/board/widgets/PomodoroWidget';
import { SATTestWidget } from '@/components/board/widgets/SATTestWidget';
import { PdfViewerWidget } from '@/components/board/widgets/PdfViewerWidget';
import { AISearchWidget } from '@/components/board/widgets/AISearchWidget';
import { AITutorWidget } from '@/components/board/widgets/AITutorWidget';
import { WikipediaWidget } from '@/components/board/widgets/WikipediaWidget';
import { PhETWidget } from '@/components/board/widgets/PhETWidget';
import { PeriodicTableWidget } from '@/components/board/widgets/PeriodicTableWidget';
import { DictionaryWidget } from '@/components/board/widgets/DictionaryWidget';
import { FlashcardWidget } from '@/components/board/widgets/FlashcardWidget';
import { GeoGebraWidget } from '@/components/board/widgets/GeoGebraWidget';
import { DesmosWidget } from '@/components/board/widgets/DesmosWidget';
import { KhanAcademyWidget } from '@/components/board/widgets/KhanAcademyWidget';
import { WebEmbedWidget } from '@/components/board/widgets/WebEmbedWidget';
import { EssayWidget } from '@/components/board/widgets/EssayWidget';
import { WidgetType, ShapeType } from '@/types/board';
import { Pen, X } from 'lucide-react';
import { ComponentType, useMemo, useRef, useState, useCallback, useEffect } from 'react';

const WIDGET_COMPONENTS: Record<WidgetType, ComponentType<{ widgetId: string }>> = {
  'youtube': YouTubeWidget,
  'notes': NotesWidget,
  'tasks': TasksWidget,
  'sticky-note': StickyNoteWidget,
  'text': TextLabelWidget,
  'pomodoro': PomodoroWidget,
  'sat-test': SATTestWidget,
  'pdf': PdfViewerWidget,
  'ai-search': AISearchWidget,
  'ai-tutor': AITutorWidget,
  'wikipedia': WikipediaWidget,
  'phet': PhETWidget,
  'periodic-table': PeriodicTableWidget,
  'dictionary': DictionaryWidget,
  'flashcards': FlashcardWidget,
  'geogebra': GeoGebraWidget,
  'desmos': DesmosWidget,
  'khan-academy': KhanAcademyWidget,
  'web-embed': WebEmbedWidget,
  'essay': EssayWidget,
};

const FRAMELESS_TYPES: Set<WidgetType> = new Set(['sticky-note', 'text']);
const PLACEMENT_TOOLS: Set<CanvasTool> = new Set(['sticky-note', 'text']);

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.1;
const ZOOM_SCROLL_FACTOR = 0.001;

export function WindowManager({ hiddenUI = false }: { hiddenUI?: boolean }) {
  const activeBoardId = useBoardStore(s => s.activeBoardId);
  const widgets = useBoardStore(s => s.widgets);
  const drawingStrokes = useBoardStore(s => s.drawingStrokes);
  const canvasShapes = useBoardStore(s => s.canvasShapes);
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

  const boardWidgets = useMemo(() => widgets.filter(w => w.boardId === activeBoardId), [widgets, activeBoardId]);
  const boardStrokes = useMemo(() => drawingStrokes.filter(s => s.boardId === activeBoardId), [drawingStrokes, activeBoardId]);
  const boardShapes = useMemo(() => canvasShapes.filter(s => s.boardId === activeBoardId), [canvasShapes, activeBoardId]);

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
  const isDraggingShape = useRef(false);
  const dragShapeStart = useRef<{ x: number; y: number; x1: number; y1: number; x2: number; y2: number } | null>(null);
  const isDraggingStroke = useRef(false);
  const dragStrokeStart = useRef<{ x: number; y: number; origPoints: [number, number][] } | null>(null);
  const panStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(null);
  const [selectedStrokeId, setSelectedStrokeId] = useState<string | null>(null);
  const rotationStart = useRef({ angle: 0, shapeRotation: 0 });
  const rotationShapeRef = useRef<{ cx: number; cy: number } | null>(null);
  // Resize state: which corner (0=TL,1=TR,2=BR,3=BL), original shape, and anchor point
  const resizeCorner = useRef<number>(-1);
  const resizeOrigShape = useRef<{ x1: number; y1: number; x2: number; y2: number } | null>(null);

  // Spacebar temporary hand tool (like tldraw)
  const [spaceHeld, setSpaceHeld] = useState(false);
  const prevToolRef = useRef<CanvasTool>('select');

  // Pen/Stylus mode (like tldraw's "Режим пера")
  const [penMode, setPenMode] = useState(false);
  const penModeToolRef = useRef<CanvasTool>('select');

  // Laser trail
  const [laserTrail, setLaserTrail] = useState<{ x: number; y: number; t: number }[]>([]);
  const laserActive = useRef(false);
  const laserAnimFrame = useRef<number>(0);

  useEffect(() => { setZoom(1); setPan({ x: 0, y: 0 }); setActiveTool('select'); }, [activeBoardId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement).isContentEditable;

      // Undo/Redo always works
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

      if (isInput) return;

      // Spacebar = temporary hand tool
      if (e.key === ' ' && !e.repeat && !spaceHeld) {
        e.preventDefault();
        setSpaceHeld(true);
        prevToolRef.current = activeTool;
        setActiveTool('hand');
        return;
      }

      // Tool shortcuts
      if (e.key === 'v' || e.key === 'V') setActiveTool('select');
      if (e.key === 'h' || e.key === 'H') setActiveTool('hand');
      if (e.key === 's' || e.key === 'S') setActiveTool('sticky-note');
      if (e.key === 't' || e.key === 'T') setActiveTool('text');
      if (e.key === 'p' || e.key === 'P') setActiveTool('pen');
      if (e.key === 'r' || e.key === 'R') setActiveTool('shape');
      if (e.key === 'e' || e.key === 'E') setActiveTool('eraser');
      if (e.key === 'l' || e.key === 'L') setActiveTool('laser');
      if (e.key === 'Escape') { setActiveTool('select'); setSelectedShapeId(null); }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedShapeId) {
        removeCanvasShape(selectedShapeId);
        setSelectedShapeId(null);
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
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [undo, redo, spaceHeld, activeTool, selectedShapeId, removeCanvasShape]);

  const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      setZoom(prevZoom => {
        const newZoom = clampZoom(prevZoom - e.deltaY * ZOOM_SCROLL_FACTOR * prevZoom);
        const scale = newZoom / prevZoom;
        setPan(prevPan => ({ x: mouseX - scale * (mouseX - prevPan.x), y: mouseY - scale * (mouseY - prevPan.y) }));
        return newZoom;
      });
    } else {
      setPan(p => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
    }
  }, []);

  const screenToCanvas = useCallback((clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: (clientX - rect.left - pan.x) / zoom, y: (clientY - rect.top - pan.y) / zoom };
  }, [pan, zoom]);

  // --- Drawing ---
  const handleDrawingPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0) return;
    // Don't filter pressure on pointerdown — many graphic pads report pressure=0 initially

    if (activeTool === 'pen') {
      const pos = screenToCanvas(e.clientX, e.clientY);
      // Use pressure if available, fallback to 0.5; some pads start at 0 then report real pressure on move
      const pressure = e.pointerType === 'pen' ? Math.max(e.pressure, 0.1) : 0.5;
      isDrawing.current = true;
      setCurrentStroke([[pos.x, pos.y]]);
      setCurrentPressures([pressure]);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      e.preventDefault(); e.stopPropagation();
    } else if (activeTool === 'shape') {
      const pos = screenToCanvas(e.clientX, e.clientY);
      isShaping.current = true;
      setCurrentShape({ type: shapeSettings.shapeType, x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y, color: shapeSettings.color, strokeWidth: shapeSettings.strokeWidth, fill: shapeSettings.fill });
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      e.preventDefault(); e.stopPropagation();
    }
  }, [activeTool, screenToCanvas, shapeSettings]);

  const handleDrawingPointerMove = useCallback((e: React.PointerEvent) => {
    // Skip pen hover events (no contact) only when NOT actively drawing
    if (e.pointerType === 'pen' && e.pressure === 0 && !isDrawing.current && !isShaping.current) return;

    if (isDrawing.current) {
      const pos = screenToCanvas(e.clientX, e.clientY);
      // Clamp pressure to minimum so strokes don't disappear mid-draw
      const pressure = e.pointerType === 'pen' ? Math.max(e.pressure, 0.05) : 0.5;
      setCurrentStroke(prev => prev ? [...prev, [pos.x, pos.y]] : [[pos.x, pos.y]]);
      setCurrentPressures(prev => prev ? [...prev, pressure] : [pressure]);
    } else if (isShaping.current) {
      const pos = screenToCanvas(e.clientX, e.clientY);
      setCurrentShape(prev => prev ? { ...prev, x2: pos.x, y2: pos.y } : null);
    }
  }, [screenToCanvas]);

  const handleDrawingPointerUp = useCallback(() => {
    if (isDrawing.current && currentStroke && currentStroke.length > 1 && activeBoardId) {
      addDrawingStroke({
        boardId: activeBoardId,
        points: currentStroke,
        pressures: currentPressures || undefined,
        color: penSettings.color,
        size: penSettings.size,
      });
    }
    if (isShaping.current && currentShape && activeBoardId) {
      const dx = Math.abs(currentShape.x2 - currentShape.x1);
      const dy = Math.abs(currentShape.y2 - currentShape.y1);
      if (dx > 5 || dy > 5) {
        addCanvasShape({ boardId: activeBoardId, type: currentShape.type, x1: currentShape.x1, y1: currentShape.y1, x2: currentShape.x2, y2: currentShape.y2, color: currentShape.color, strokeWidth: currentShape.strokeWidth, fill: currentShape.fill });
      }
    }
    isDrawing.current = false; isShaping.current = false;
    setCurrentStroke(null); setCurrentPressures(null); setCurrentShape(null);
  }, [currentStroke, currentPressures, currentShape, activeBoardId, addDrawingStroke, addCanvasShape, penSettings]);

  // --- Shape hit test ---
  const hitTestShape = useCallback((canvasX: number, canvasY: number) => {
    // Check shapes in reverse order (top shapes first)
    for (let i = boardShapes.length - 1; i >= 0; i--) {
      const shape = boardShapes[i];
      const sx = Math.min(shape.x1, shape.x2);
      const sy = Math.min(shape.y1, shape.y2);
      const sw = Math.abs(shape.x2 - shape.x1);
      const sh = Math.abs(shape.y2 - shape.y1);
      // For rotated shapes, transform click point into shape's local space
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

  // --- Stroke hit test (proximity to any segment) ---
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

  // --- Rotation handle hit test ---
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
    // Rotation handle position in shape's local space
    const handleLocalX = cx;
    const handleLocalY = sy - pad - rotHandleOffset;
    // Transform to world space
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const dx = handleLocalX - cx;
    const dy = handleLocalY - cy;
    const worldX = cx + dx * cos - dy * sin;
    const worldY = cy + dx * sin + dy * cos;
    const hitR = 12 / zoom;
    return Math.hypot(canvasX - worldX, canvasY - worldY) < hitR;
  }, [boardShapes, zoom]);

  // --- Resize handle hit test ---
  // corners: 0=TL, 1=TR, 2=BR, 3=BL
  const hitTestResizeHandle = useCallback((canvasX: number, canvasY: number, shapeId: string): number => {
    const shape = boardShapes.find(s => s.id === shapeId);
    if (!shape) return -1;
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

  // --- Canvas panning (select tool or hand tool) ---
  const handleCanvasPointerDown = useCallback((e: React.PointerEvent) => {
    if (activeTool === 'pen' || activeTool === 'eraser' || activeTool === 'shape') return;

    // Select mode: check rotation handle first, then shape selection
    if (activeTool === 'select' && e.button === 0 && e.currentTarget === e.target) {
      const pos = screenToCanvas(e.clientX, e.clientY);

      // Check resize handles first
      if (selectedShapeId) {
        const corner = hitTestResizeHandle(pos.x, pos.y, selectedShapeId);
        if (corner >= 0) {
          const shape = boardShapes.find(s => s.id === selectedShapeId);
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
      
      // Check rotation handle on selected shape
      if (selectedShapeId && hitTestRotationHandle(pos.x, pos.y, selectedShapeId)) {
        const shape = boardShapes.find(s => s.id === selectedShapeId);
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

      // Check shape click → start drag
      const hitId = hitTestShape(pos.x, pos.y);
      if (hitId) {
        setSelectedShapeId(hitId);
        const shape = boardShapes.find(s => s.id === hitId);
        if (shape) {
          isDraggingShape.current = true;
          dragShapeStart.current = { x: pos.x, y: pos.y, x1: shape.x1, y1: shape.y1, x2: shape.x2, y2: shape.y2 };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }
        e.preventDefault();
        return;
      }
      
      // Check stroke click → start drag
      const hitStrokeId = hitTestStroke(pos.x, pos.y);
      if (hitStrokeId) {
        setSelectedStrokeId(hitStrokeId);
        setSelectedShapeId(null);
        const stroke = boardStrokes.find(s => s.id === hitStrokeId);
        if (stroke) {
          isDraggingStroke.current = true;
          dragStrokeStart.current = { x: pos.x, y: pos.y, origPoints: stroke.points.map(p => [...p] as [number, number]) };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }
        e.preventDefault();
        return;
      }

      // Clicked empty space - deselect
      setSelectedShapeId(null);
      setSelectedStrokeId(null);
    }

    // Placement tools (sticky-note, text)
    if (PLACEMENT_TOOLS.has(activeTool) && e.button === 0 && e.currentTarget === e.target) {
      const pos = screenToCanvas(e.clientX, e.clientY);
      const type: WidgetType = activeTool as WidgetType;
      const store = useBoardStore.getState();
      const id = Math.random().toString(36).slice(2, 10);
      const textW = Math.max(240, textSettings.fontSize * 15);
      const textH = Math.max(48, Math.round(textSettings.fontSize * 1.6));
      const defaults = type === 'sticky-note' ? { w: 200, h: 200 } : { w: textW, h: textH };
      const config = type === 'text' ? { textConfig: { fontSize: textSettings.fontSize, fontFamily: textSettings.fontFamily, color: textSettings.color, hasBg: textSettings.hasBg } } : {};
      const widget = { id, boardId: store.activeBoardId!, type, x: pos.x - defaults.w / 2, y: pos.y - defaults.h / 2, w: defaults.w, h: defaults.h, zIndex: store.maxZIndex + 1, config };
      useBoardStore.setState(s => ({
        widgets: [...s.widgets, widget],
        maxZIndex: s.maxZIndex + 1,
      }));
      store.pushUndo({ type: 'addWidget', widget });
      return;
    }

    // Hand tool pans on left-click, middle-click always pans (only on canvas itself)
    if ((activeTool === 'hand' && e.button === 0 && e.currentTarget === e.target) || e.button === 1) {
      if (isRotating.current || isResizing.current) return;
      isPanning.current = true;
      panStart.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      e.preventDefault();
    }
  }, [pan, activeTool, screenToCanvas, textSettings, selectedShapeId, hitTestRotationHandle, hitTestResizeHandle, hitTestShape, hitTestStroke, boardShapes, boardStrokes]);

  const handleCanvasPointerMove = useCallback((e: React.PointerEvent) => {
    // Stroke dragging
    if (isDraggingStroke.current && selectedStrokeId && dragStrokeStart.current) {
      const pos = screenToCanvas(e.clientX, e.clientY);
      const ds = dragStrokeStart.current;
      const dx = pos.x - ds.x;
      const dy = pos.y - ds.y;
      const newPoints: [number, number][] = ds.origPoints.map(([px, py]) => [px + dx, py + dy]);
      updateDrawingStroke(selectedStrokeId, { points: newPoints });
      return;
    }

    // Shape dragging
    if (isDraggingShape.current && selectedShapeId && dragShapeStart.current) {
      const pos = screenToCanvas(e.clientX, e.clientY);
      const ds = dragShapeStart.current;
      const dx = pos.x - ds.x;
      const dy = pos.y - ds.y;
      updateCanvasShape(selectedShapeId, { x1: ds.x1 + dx, y1: ds.y1 + dy, x2: ds.x2 + dx, y2: ds.y2 + dy });
      return;
    }

    // Resize
    if (isResizing.current && selectedShapeId && resizeOrigShape.current !== null) {
      const pos = screenToCanvas(e.clientX, e.clientY);
      const shape = boardShapes.find(s => s.id === selectedShapeId);
      if (!shape) return;
      const rot = shape.rotation || 0;
      const orig = resizeOrigShape.current;
      const osx = Math.min(orig.x1, orig.x2);
      const osy = Math.min(orig.y1, orig.y2);
      const osw = Math.abs(orig.x2 - orig.x1);
      const osh = Math.abs(orig.y2 - orig.y1);
      const ocx = osx + osw / 2;
      const ocy = osy + osh / 2;

      // Transform mouse into shape's local space
      const cos = Math.cos(-rot);
      const sin = Math.sin(-rot);
      const dx = pos.x - ocx;
      const dy = pos.y - ocy;
      const localX = ocx + dx * cos - dy * sin;
      const localY = ocy + dx * sin + dy * cos;

      const pad = 6;
      let newX1 = osx, newY1 = osy, newX2 = osx + osw, newY2 = osy + osh;
      const corner = resizeCorner.current;
      // 0=TL, 1=TR, 2=BR, 3=BL
      if (corner === 0) { newX1 = localX + pad; newY1 = localY + pad; }
      else if (corner === 1) { newX2 = localX - pad; newY1 = localY + pad; }
      else if (corner === 2) { newX2 = localX - pad; newY2 = localY - pad; }
      else if (corner === 3) { newX1 = localX + pad; newY2 = localY - pad; }

      // Enforce minimum size
      if (Math.abs(newX2 - newX1) < 10) return;
      if (Math.abs(newY2 - newY1) < 10) return;

      // If shift held, constrain to square
      if (e.shiftKey) {
        const size = Math.max(Math.abs(newX2 - newX1), Math.abs(newY2 - newY1));
        if (corner === 0) { newX1 = newX2 - size; newY1 = newY2 - size; }
        else if (corner === 1) { newX2 = newX1 + size; newY1 = newY2 - size; }
        else if (corner === 2) { newX2 = newX1 + size; newY2 = newY1 + size; }
        else if (corner === 3) { newX1 = newX2 - size; newY2 = newY1 + size; }
      }

      updateCanvasShape(selectedShapeId, { x1: newX1, y1: newY1, x2: newX2, y2: newY2 });
      return;
    }

    // Rotation
    if (isRotating.current && rotationShapeRef.current && selectedShapeId) {
      const pos = screenToCanvas(e.clientX, e.clientY);
      const { cx, cy } = rotationShapeRef.current;
      const currentAngle = Math.atan2(pos.y - cy, pos.x - cx);
      const deltaAngle = currentAngle - rotationStart.current.angle;
      let newRotation = rotationStart.current.shapeRotation + deltaAngle;
      if (e.shiftKey) {
        const snap = Math.PI / 12;
        newRotation = Math.round(newRotation / snap) * snap;
      }
      updateCanvasShape(selectedShapeId, { rotation: newRotation });
      return;
    }
    if (!isPanning.current) return;
    setPan({ x: panStart.current.panX + (e.clientX - panStart.current.x), y: panStart.current.panY + (e.clientY - panStart.current.y) });
  }, [screenToCanvas, selectedShapeId, selectedStrokeId, updateCanvasShape, updateDrawingStroke, boardShapes]);

  const handleCanvasPointerUp = useCallback((e: React.PointerEvent) => {
    // Stroke drag end
    if (isDraggingStroke.current && selectedStrokeId && dragStrokeStart.current) {
      const stroke = boardStrokes.find(s => s.id === selectedStrokeId);
      if (stroke) {
        const oldStroke = { ...stroke, points: dragStrokeStart.current.origPoints };
        useBoardStore.getState().pushUndo({ type: 'updateStroke', from: oldStroke, to: stroke });
      }
      isDraggingStroke.current = false;
      dragStrokeStart.current = null;
      return;
    }
    if (isDraggingShape.current && selectedShapeId && dragShapeStart.current) {
      const shape = boardShapes.find(s => s.id === selectedShapeId);
      if (shape) {
        const ds = dragShapeStart.current;
        const oldShape = { ...shape, x1: ds.x1, y1: ds.y1, x2: ds.x2, y2: ds.y2 };
        useBoardStore.getState().pushUndo({ type: 'updateShape', from: oldShape, to: shape });
      }
      isDraggingShape.current = false;
      dragShapeStart.current = null;
      return;
    }
    if (isResizing.current && selectedShapeId) {
      const shape = boardShapes.find(s => s.id === selectedShapeId);
      if (shape && resizeOrigShape.current) {
        const oldShape = { ...shape, ...resizeOrigShape.current };
        useBoardStore.getState().pushUndo({ type: 'updateShape', from: oldShape, to: shape });
      }
      isResizing.current = false;
      resizeCorner.current = -1;
      resizeOrigShape.current = null;
      return;
    }
    if (isRotating.current && selectedShapeId) {
      const shape = boardShapes.find(s => s.id === selectedShapeId);
      if (shape) {
        const oldShape = { ...shape, rotation: rotationStart.current.shapeRotation };
        useBoardStore.getState().pushUndo({ type: 'updateShape', from: oldShape, to: shape });
      }
      isRotating.current = false;
      rotationShapeRef.current = null;
      return;
    }
    isPanning.current = false;
  }, [selectedShapeId, selectedStrokeId, boardShapes, boardStrokes]);

  const handleZoomIn = useCallback(() => setZoom(z => clampZoom(z + ZOOM_STEP)), []);
  const handleZoomOut = useCallback(() => setZoom(z => clampZoom(z - ZOOM_STEP)), []);

  const handleFitToCenter = useCallback(() => {
    if (boardWidgets.length === 0) { setPan({ x: 0, y: 0 }); setZoom(1); return; }
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    boardWidgets.forEach(w => { minX = Math.min(minX, w.x); minY = Math.min(minY, w.y); maxX = Math.max(maxX, w.x + w.w); maxY = Math.max(maxY, w.y + w.h); });
    const newZoom = clampZoom(Math.min((rect.width - 160) / (maxX - minX), (rect.height - 160) / (maxY - minY), 1.5));
    setPan({ x: rect.width / 2 - ((minX + maxX) / 2) * newZoom, y: rect.height / 2 - ((minY + maxY) / 2) * newZoom });
    setZoom(newZoom);
  }, [boardWidgets]);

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
    // Don't filter pressure=0 on pointerdown for graphic pads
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

  // Laser fade animation loop (must be before early return)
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
    : 'default';


  return (
    <div
      ref={containerRef}
      className="flex-1 relative overflow-hidden bg-secondary/30"
      style={{ cursor: cursorStyle, touchAction: 'none' }}
      onWheel={handleWheel}
      onPointerDown={(e) => {
        // Auto-detect pen/stylus input and enter pen mode
        if (e.pointerType === 'pen' && !penMode) {
          setPenMode(true);
          penModeToolRef.current = activeTool;
          setActiveTool('pen');
        }
        // In pen mode, block non-pen touch input (palm rejection)
        if (penMode && e.pointerType === 'touch') {
          e.preventDefault();
          return;
        }
        handleCanvasPointerDown(e);
      }}
      onPointerMove={(e) => {
        if (penMode && e.pointerType === 'touch') return;
        handleCanvasPointerMove(e);
      }}
      onPointerUp={(e) => {
        if (penMode && e.pointerType === 'touch') return;
        handleCanvasPointerUp(e);
      }}
    >
      {/* Pen mode banner */}
      {penMode && !hiddenUI && (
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
        className="absolute origin-top-left"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          width: 0,
          height: 0,
          zIndex: (activeTool === 'pen' || activeTool === 'shape' || activeTool === 'eraser') ? 10 : 40,
        }}
      >
        {boardWidgets.map(widget => {
          const Component = WIDGET_COMPONENTS[widget.type];
          if (!Component) return null;
          const frameless = FRAMELESS_TYPES.has(widget.type);
          return (
            <AppWindow key={widget.id} widget={widget} zoom={zoom} frameless={frameless}>
              <Component widgetId={widget.id} />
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
        selectedShapeId={activeTool === 'select' ? selectedShapeId : null}
        selectedStrokeId={activeTool === 'select' ? selectedStrokeId : null}
      />

      {/* Drawing/shape overlay */}
      {(activeTool === 'pen' || activeTool === 'shape') && (
        <div className="absolute inset-0 z-30" style={{ cursor: 'crosshair', touchAction: 'none' }}
          onPointerDown={(e) => {
            if (penMode && e.pointerType === 'touch') { e.preventDefault(); return; }
            handleDrawingPointerDown(e);
          }}
          onPointerMove={(e) => {
            if (penMode && e.pointerType === 'touch') return;
            handleDrawingPointerMove(e);
          }}
          onPointerUp={(e) => {
            if (penMode && e.pointerType === 'touch') return;
            handleDrawingPointerUp();
          }}
        />
      )}

      {/* Eraser overlay */}
      {activeTool === 'eraser' && (
        <div className="absolute inset-0 z-30"
          style={{ cursor: 'none', touchAction: 'none' }}
          onPointerDown={(e) => {
            if (penMode && e.pointerType === 'touch') { e.preventDefault(); return; }
            handleEraserPointerDown(e);
          }}
          onPointerMove={(e) => {
            if (penMode && e.pointerType === 'touch') return;
            handleEraserPointerMove(e);
          }}
          onPointerUp={(e) => {
            if (penMode && e.pointerType === 'touch') return;
            handleEraserPointerUp();
          }}
        >
          <div className="pointer-events-none fixed w-6 h-6 rounded-full border-2 border-destructive bg-destructive/20 -translate-x-1/2 -translate-y-1/2"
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
            // Update laser cursor dot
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
          onToolChange={(tool) => { setActiveTool(tool); if (tool !== 'select') setSelectedShapeId(null); }}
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
        />
      )}
      {!hiddenUI && <CanvasControls zoom={zoom} onZoomIn={handleZoomIn} onZoomOut={handleZoomOut} onFitToCenter={handleFitToCenter} />}
      {isEmpty && !hiddenUI && <EmptyBoard />}
    </div>
  );
}
