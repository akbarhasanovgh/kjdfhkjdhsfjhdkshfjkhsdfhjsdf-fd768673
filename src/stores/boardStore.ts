import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import { Board, BoardPage, WidgetInstance, WidgetType, DrawingStroke, CanvasShape, TaskItem, ShapeType } from '@/types/board';

const uid = () => Math.random().toString(36).slice(2, 10);

/**
 * Quota-safe localStorage wrapper.
 * Boards (especially with many drawing strokes) easily exceed the 5MB
 * localStorage quota. Strokes / shapes are also persisted to the cloud via
 * useBoardSync, so on QuotaExceededError we progressively shed the largest
 * non-essential slices and silently retry. As a last resort we simply skip
 * the write — the in-memory state stays intact and the next cloud sync will
 * preserve the data.
 */
const safeBoardStorage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch {
      /* noop */
    }
  },
  setItem: (name, value) => {
    const tryWrite = (payload: string): boolean => {
      try {
        localStorage.setItem(name, payload);
        return true;
      } catch (err: any) {
        const isQuota =
          err?.name === 'QuotaExceededError' ||
          err?.code === 22 ||
          err?.code === 1014;
        if (!isQuota) {
          console.warn('[boardStore] persist write failed:', err);
          return true; // not a quota issue — give up but don't crash
        }
        return false;
      }
    };

    if (tryWrite(value)) return;

    // Tier 1: drop drawing strokes + canvas shapes (cloud-synced).
    try {
      const parsed = JSON.parse(value);
      if (parsed?.state) {
        parsed.state.drawingStrokes = [];
        parsed.state.canvasShapes = [];
        if (tryWrite(JSON.stringify(parsed))) {
          console.warn('[boardStore] localStorage quota hit — dropped strokes/shapes from local cache (still safe in cloud).');
          return;
        }

        // Tier 2: also drop widgets (still safe in cloud).
        parsed.state.widgets = [];
        parsed.state.notes = {};
        parsed.state.tasks = [];
        if (tryWrite(JSON.stringify(parsed))) {
          console.warn('[boardStore] localStorage quota hit — only board metadata persisted locally.');
          return;
        }
      }
    } catch {
      /* fall through */
    }

    // Tier 3: clear the slot so future writes have room.
    try {
      localStorage.removeItem(name);
    } catch {
      /* noop */
    }
    console.warn('[boardStore] localStorage quota exhausted — skipping local persist (cloud sync will recover state).');
  },
};

const WIDGET_DEFAULTS: Record<WidgetType, { w: number; h: number }> = {
  'youtube': { w: 560, h: 400 },
  'notes': { w: 400, h: 350 },
  'tasks': { w: 320, h: 380 },
  'sticky-note': { w: 200, h: 200 },
  'text': { w: 240, h: 48 },
  'pomodoro': { w: 280, h: 400 },
  'focus': { w: 320, h: 540 },
  'sat-test': { w: 480, h: 550 },
  'pdf': { w: 500, h: 600 },
  'ai-tutor': { w: 420, h: 520 },
  'wikipedia': { w: 460, h: 550 },
  'phet': { w: 560, h: 500 },
  'periodic-table': { w: 680, h: 480 },
  'dictionary': { w: 380, h: 480 },
  'flashcards': { w: 380, h: 500 },
  'geogebra': { w: 600, h: 500 },
  'desmos': { w: 560, h: 480 },
  'web-embed': { w: 560, h: 480 },
  'essay': { w: 460, h: 550 },
  'symbolab': { w: 560, h: 500 },
  'ophysics': { w: 600, h: 520 },
  'molviewer': { w: 520, h: 500 },
  'molview': { w: 580, h: 500 },
  'course': { w: 480, h: 560 },
  'book': { w: 520, h: 640 },
  'stories': { w: 460, h: 560 },
  'vocab-sat': { w: 400, h: 520 },
  'vocab-ielts': { w: 400, h: 520 },
  'vocab-revision': { w: 400, h: 520 },
};

export type BoardTheme = 'light' | 'dark';

// --- Undo/Redo types ---
type UndoAction =
  | { type: 'addStroke'; stroke: DrawingStroke }
  | { type: 'removeStroke'; stroke: DrawingStroke }
  | { type: 'updateStroke'; from: DrawingStroke; to: DrawingStroke }
  | { type: 'addShape'; shape: CanvasShape }
  | { type: 'removeShape'; shape: CanvasShape }
  | { type: 'updateShape'; from: CanvasShape; to: CanvasShape }
  | { type: 'addWidget'; widget: WidgetInstance }
  | { type: 'removeWidget'; widget: WidgetInstance }
  | { type: 'moveWidget'; id: string; from: { x: number; y: number }; to: { x: number; y: number } };

const MAX_UNDO = 100;

interface BoardState {
  boards: Board[];
  activeBoardId: string | null;
  activePageId: string | null;
  widgets: WidgetInstance[];
  notes: Record<string, string>;
  tasks: TaskItem[];
  drawingStrokes: DrawingStroke[];
  canvasShapes: CanvasShape[];
  maxZIndex: number;
  boardTheme: BoardTheme;
  classroomMode: boolean;
  compactUI: boolean;

  // Undo/Redo stacks (not persisted)
  _undoStack: UndoAction[];
  _redoStack: UndoAction[];

  createBoard: (title: string) => string;
  deleteBoard: (id: string) => void;
  renameBoard: (id: string, title: string) => void;
  setActiveBoard: (id: string) => void;

  // Page management
  addPage: () => string;
  deletePage: (pageId: string) => void;
  setActivePage: (pageId: string) => void;
  goToNextPage: () => void;
  goToPrevPage: () => void;
  getActivePages: () => BoardPage[];
  getActivePageIndex: () => number;

  addWidget: (type: WidgetType, initialConfig?: Record<string, any>) => void;
  removeWidget: (id: string) => void;
  updateWidget: (id: string, updates: Partial<WidgetInstance>) => void;
  bringToFront: (id: string) => void;

  updateNote: (widgetId: string, content: string) => void;

  addTask: (text: string) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;

  addDrawingStroke: (stroke: Omit<DrawingStroke, 'id'>) => void;
  removeDrawingStroke: (id: string) => void;
  updateDrawingStroke: (id: string, updates: Partial<DrawingStroke>) => void;
  clearBoardDrawings: (boardId: string) => void;

  addCanvasShape: (shape: Omit<CanvasShape, 'id'>) => void;
  removeCanvasShape: (id: string) => void;
  updateCanvasShape: (id: string, updates: Partial<CanvasShape>) => void;

  setBoardTheme: (theme: BoardTheme) => void;
  toggleBoardTheme: () => void;

  setClassroomMode: (on: boolean) => void;
  toggleClassroomMode: () => void;
  toggleCompactUI: () => void;

  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  pushUndo: (action: UndoAction) => void;
}

export const useBoardStore = create<BoardState>()(
  persist(
    (set, get) => ({
      boards: [],
      activeBoardId: null,
      activePageId: null,
      widgets: [],
      notes: {},
      tasks: [],
      drawingStrokes: [],
      canvasShapes: [],
      maxZIndex: 1,
      boardTheme: 'light' as BoardTheme,
      classroomMode: false,
      compactUI: false,
      _undoStack: [],
      _redoStack: [],

      pushUndo: (action) => set(s => ({
        _undoStack: [...s._undoStack.slice(-MAX_UNDO + 1), action],
        _redoStack: [],
      })),

      undo: () => {
        const { _undoStack } = get();
        if (_undoStack.length === 0) return;
        const action = _undoStack[_undoStack.length - 1];
        set(s => {
          const newUndo = s._undoStack.slice(0, -1);
          const newRedo = [...s._redoStack, action];
          switch (action.type) {
            case 'addStroke':
              return { _undoStack: newUndo, _redoStack: newRedo, drawingStrokes: s.drawingStrokes.filter(st => st.id !== action.stroke.id) };
            case 'removeStroke':
              return { _undoStack: newUndo, _redoStack: newRedo, drawingStrokes: [...s.drawingStrokes, action.stroke] };
            case 'updateStroke':
              return { _undoStack: newUndo, _redoStack: newRedo, drawingStrokes: s.drawingStrokes.map(st => st.id === action.from.id ? action.from : st) };
            case 'addShape':
              return { _undoStack: newUndo, _redoStack: newRedo, canvasShapes: s.canvasShapes.filter(sh => sh.id !== action.shape.id) };
            case 'removeShape':
              return { _undoStack: newUndo, _redoStack: newRedo, canvasShapes: [...s.canvasShapes, action.shape] };
            case 'updateShape':
              return { _undoStack: newUndo, _redoStack: newRedo, canvasShapes: s.canvasShapes.map(sh => sh.id === action.from.id ? action.from : sh) };
            case 'addWidget':
              return { _undoStack: newUndo, _redoStack: newRedo, widgets: s.widgets.filter(w => w.id !== action.widget.id) };
            case 'removeWidget':
              return { _undoStack: newUndo, _redoStack: newRedo, widgets: [...s.widgets, action.widget] };
            case 'moveWidget':
              return { _undoStack: newUndo, _redoStack: newRedo, widgets: s.widgets.map(w => w.id === action.id ? { ...w, x: action.from.x, y: action.from.y } : w) };
            default:
              return { _undoStack: newUndo, _redoStack: newRedo };
          }
        });
      },

      redo: () => {
        const { _redoStack } = get();
        if (_redoStack.length === 0) return;
        const action = _redoStack[_redoStack.length - 1];
        set(s => {
          const newRedo = s._redoStack.slice(0, -1);
          const newUndo = [...s._undoStack, action];
          switch (action.type) {
            case 'addStroke':
              return { _undoStack: newUndo, _redoStack: newRedo, drawingStrokes: [...s.drawingStrokes, action.stroke] };
            case 'removeStroke':
              return { _undoStack: newUndo, _redoStack: newRedo, drawingStrokes: s.drawingStrokes.filter(st => st.id !== action.stroke.id) };
            case 'updateStroke':
              return { _undoStack: newUndo, _redoStack: newRedo, drawingStrokes: s.drawingStrokes.map(st => st.id === action.to.id ? action.to : st) };
            case 'addShape':
              return { _undoStack: newUndo, _redoStack: newRedo, canvasShapes: [...s.canvasShapes, action.shape] };
            case 'removeShape':
              return { _undoStack: newUndo, _redoStack: newRedo, canvasShapes: s.canvasShapes.filter(sh => sh.id !== action.shape.id) };
            case 'updateShape':
              return { _undoStack: newUndo, _redoStack: newRedo, canvasShapes: s.canvasShapes.map(sh => sh.id === action.to.id ? action.to : sh) };
            case 'addWidget':
              return { _undoStack: newUndo, _redoStack: newRedo, widgets: [...s.widgets, action.widget] };
            case 'removeWidget':
              return { _undoStack: newUndo, _redoStack: newRedo, widgets: s.widgets.filter(w => w.id !== action.widget.id) };
            case 'moveWidget':
              return { _undoStack: newUndo, _redoStack: newRedo, widgets: s.widgets.map(w => w.id === action.id ? { ...w, x: action.to.x, y: action.to.y } : w) };
            default:
              return { _undoStack: newUndo, _redoStack: newRedo };
          }
        });
      },

      canUndo: () => get()._undoStack.length > 0,
      canRedo: () => get()._redoStack.length > 0,

      createBoard: (title) => {
        const id = uid();
        const pageId = uid();
        const page: BoardPage = { id: pageId, boardId: id, order: 0 };
        const board: Board = { id, title, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), pages: [page] };
        set(s => ({ boards: [board, ...s.boards], activeBoardId: id, activePageId: pageId }));
        return id;
      },

      deleteBoard: (id) => set(s => ({
        boards: s.boards.filter(b => b.id !== id),
        widgets: s.widgets.filter(w => w.boardId !== id),
        tasks: s.tasks.filter(t => t.boardId !== id),
        drawingStrokes: s.drawingStrokes.filter(d => d.boardId !== id),
        canvasShapes: s.canvasShapes.filter(sh => sh.boardId !== id),
        activeBoardId: s.activeBoardId === id ? null : s.activeBoardId,
        activePageId: s.activeBoardId === id ? null : s.activePageId,
      })),

      renameBoard: (id, title) => set(s => ({
        boards: s.boards.map(b => b.id === id ? { ...b, title, updatedAt: new Date().toISOString() } : b),
      })),

      setActiveBoard: (id) => {
        const state = get();
        const board = state.boards.find(b => b.id === id);
        let pages = board?.pages || [];
        // Auto-create first page for legacy boards
        if (pages.length === 0) {
          const pageId = uid();
          const newPage: BoardPage = { id: pageId, boardId: id, order: 0 };
          pages = [newPage];
          set(s => ({
            boards: s.boards.map(b => b.id === id ? { ...b, pages: [newPage] } : b),
            activeBoardId: id,
            activePageId: pageId,
            _undoStack: [],
            _redoStack: [],
          }));
        } else {
          set({ activeBoardId: id, activePageId: pages[0].id, _undoStack: [], _redoStack: [] });
        }
      },

      // --- Page management ---
      addPage: () => {
        const { activeBoardId } = get();
        if (!activeBoardId) return '';
        const pageId = uid();
        set(s => {
          const board = s.boards.find(b => b.id === activeBoardId);
          const pages = board?.pages || [];
          const newPage: BoardPage = { id: pageId, boardId: activeBoardId, order: pages.length };
          return {
            boards: s.boards.map(b => b.id === activeBoardId ? { ...b, pages: [...(b.pages || []), newPage] } : b),
            activePageId: pageId,
            _undoStack: [],
            _redoStack: [],
          };
        });
        return pageId;
      },

      deletePage: (pageId) => {
        const { activeBoardId } = get();
        if (!activeBoardId) return;
        set(s => {
          const board = s.boards.find(b => b.id === activeBoardId);
          const pages = (board?.pages || []).filter(p => p.id !== pageId);
          if (pages.length === 0) return s; // Don't delete the last page
          const reordered = pages.map((p, i) => ({ ...p, order: i }));
          const newActivePageId = s.activePageId === pageId ? reordered[0].id : s.activePageId;
          return {
            boards: s.boards.map(b => b.id === activeBoardId ? { ...b, pages: reordered } : b),
            activePageId: newActivePageId,
            widgets: s.widgets.filter(w => w.pageId !== pageId),
            drawingStrokes: s.drawingStrokes.filter(d => d.pageId !== pageId),
            canvasShapes: s.canvasShapes.filter(sh => sh.pageId !== pageId),
          };
        });
      },

      setActivePage: (pageId) => set({ activePageId: pageId, _undoStack: [], _redoStack: [] }),

      goToNextPage: () => {
        const { activeBoardId, activePageId } = get();
        const board = get().boards.find(b => b.id === activeBoardId);
        const pages = board?.pages || [];
        const idx = pages.findIndex(p => p.id === activePageId);
        if (idx < pages.length - 1) {
          set({ activePageId: pages[idx + 1].id, _undoStack: [], _redoStack: [] });
        }
      },

      goToPrevPage: () => {
        const { activeBoardId, activePageId } = get();
        const board = get().boards.find(b => b.id === activeBoardId);
        const pages = board?.pages || [];
        const idx = pages.findIndex(p => p.id === activePageId);
        if (idx > 0) {
          set({ activePageId: pages[idx - 1].id, _undoStack: [], _redoStack: [] });
        }
      },

      getActivePages: () => {
        const { activeBoardId } = get();
        const board = get().boards.find(b => b.id === activeBoardId);
        return board?.pages || [];
      },

      getActivePageIndex: () => {
        const { activeBoardId, activePageId } = get();
        const board = get().boards.find(b => b.id === activeBoardId);
        const pages = board?.pages || [];
        return pages.findIndex(p => p.id === activePageId);
      },

      addWidget: (type, initialConfig) => {
        const { activeBoardId, activePageId, widgets, maxZIndex, pushUndo } = get();
        if (!activeBoardId) return;
        const existing = widgets.filter(w => w.boardId === activeBoardId);
        const defaults = WIDGET_DEFAULTS[type];
        const offset = existing.length * 30;
        
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
        const maxW = Math.max(280, vw - 40);
        const maxH = Math.max(200, vh - 120);
        const w = Math.min(defaults.w, maxW);
        const h = Math.min(defaults.h, maxH);
        
        const widget: WidgetInstance = {
          id: uid(),
          boardId: activeBoardId,
          pageId: activePageId || undefined,
          type,
          x: 60 + offset,
          y: 60 + offset,
          w,
          h,
          zIndex: maxZIndex + 1,
          config: initialConfig || {},
        };
        set(s => ({
          widgets: [...s.widgets, widget],
          maxZIndex: s.maxZIndex + 1,
          boards: s.boards.map(b => b.id === activeBoardId ? { ...b, updatedAt: new Date().toISOString() } : b),
        }));
        pushUndo({ type: 'addWidget', widget });
      },

      removeWidget: (id) => {
        const widget = get().widgets.find(w => w.id === id);
        if (widget) get().pushUndo({ type: 'removeWidget', widget });
        set(s => {
          const boardId = widget?.boardId;
          return {
            widgets: s.widgets.filter(w => w.id !== id),
            boards: boardId ? s.boards.map(b => b.id === boardId ? { ...b, updatedAt: new Date().toISOString() } : b) : s.boards,
          };
        });
      },

      updateWidget: (id, updates) => set(s => {
        const widget = s.widgets.find(w => w.id === id);
        return {
          widgets: s.widgets.map(w => w.id === id ? { ...w, ...updates } : w),
          boards: widget ? s.boards.map(b => b.id === widget.boardId ? { ...b, updatedAt: new Date().toISOString() } : b) : s.boards,
        };
      }),

      bringToFront: (id) => {
        const { maxZIndex } = get();
        const newZ = maxZIndex + 1;
        set(s => ({
          widgets: s.widgets.map(w => w.id === id ? { ...w, zIndex: newZ } : w),
          maxZIndex: newZ,
        }));
      },

      updateNote: (widgetId, content) => set(s => {
        const widget = s.widgets.find(w => w.id === widgetId);
        return {
          notes: { ...s.notes, [widgetId]: content },
          boards: widget ? s.boards.map(b => b.id === widget.boardId ? { ...b, updatedAt: new Date().toISOString() } : b) : s.boards,
        };
      }),

      addTask: (text) => {
        const { activeBoardId } = get();
        if (!activeBoardId) return;
        set(s => ({
          tasks: [...s.tasks, { id: uid(), boardId: activeBoardId, text, done: false }],
          boards: s.boards.map(b => b.id === activeBoardId ? { ...b, updatedAt: new Date().toISOString() } : b),
        }));
      },
      toggleTask: (id) => set(s => ({ tasks: s.tasks.map(t => t.id === id ? { ...t, done: !t.done } : t) })),
      removeTask: (id) => set(s => ({ tasks: s.tasks.filter(t => t.id !== id) })),

      addDrawingStroke: (stroke) => {
        const id = uid();
        const { activeBoardId } = get();
        const fullStroke = { ...stroke, id };
        set(s => ({
          drawingStrokes: [...s.drawingStrokes, fullStroke],
          boards: activeBoardId ? s.boards.map(b => b.id === activeBoardId ? { ...b, updatedAt: new Date().toISOString() } : b) : s.boards,
        }));
        get().pushUndo({ type: 'addStroke', stroke: fullStroke });
      },
      removeDrawingStroke: (id) => {
        const stroke = get().drawingStrokes.find(s => s.id === id);
        if (stroke) get().pushUndo({ type: 'removeStroke', stroke });
        set(s => ({
          drawingStrokes: s.drawingStrokes.filter(d => d.id !== id),
          boards: stroke ? s.boards.map(b => b.id === stroke.boardId ? { ...b, updatedAt: new Date().toISOString() } : b) : s.boards,
        }));
      },
      updateDrawingStroke: (id, updates) => {
        const stroke = get().drawingStrokes.find(s => s.id === id);
        if (!stroke) return;
        const updated = { ...stroke, ...updates };
        set(s => ({ drawingStrokes: s.drawingStrokes.map(d => d.id === id ? updated : d) }));
      },
      clearBoardDrawings: (boardId) => set(s => ({
        drawingStrokes: s.drawingStrokes.filter(d => d.boardId !== boardId),
        boards: s.boards.map(b => b.id === boardId ? { ...b, updatedAt: new Date().toISOString() } : b),
      })),

      addCanvasShape: (shape) => {
        const id = uid();
        const { activeBoardId } = get();
        const fullShape = { ...shape, id };
        set(s => ({
          canvasShapes: [...s.canvasShapes, fullShape],
          boards: activeBoardId ? s.boards.map(b => b.id === activeBoardId ? { ...b, updatedAt: new Date().toISOString() } : b) : s.boards,
        }));
        get().pushUndo({ type: 'addShape', shape: fullShape });
      },
      removeCanvasShape: (id) => {
        const shape = get().canvasShapes.find(s => s.id === id);
        if (shape) get().pushUndo({ type: 'removeShape', shape });
        set(s => ({
          canvasShapes: s.canvasShapes.filter(sh => sh.id !== id),
          boards: shape ? s.boards.map(b => b.id === shape.boardId ? { ...b, updatedAt: new Date().toISOString() } : b) : s.boards,
        }));
      },
      updateCanvasShape: (id, updates) => {
        const shape = get().canvasShapes.find(s => s.id === id);
        if (!shape) return;
        const updated = { ...shape, ...updates };
        set(s => ({ canvasShapes: s.canvasShapes.map(sh => sh.id === id ? updated : sh) }));
      },

      setBoardTheme: (theme) => set({ boardTheme: theme }),
      toggleBoardTheme: () => set(s => ({ boardTheme: s.boardTheme === 'light' ? 'dark' : 'light' })),

      setClassroomMode: (on) => set({ classroomMode: on }),
      toggleClassroomMode: () => set(s => ({ classroomMode: !s.classroomMode })),
      toggleCompactUI: () => set(s => ({ compactUI: !s.compactUI })),
    }),
    {
      name: 'edupath-boards',
      storage: createJSONStorage(() => safeBoardStorage),
      partialize: (state) => {
        // Don't persist undo/redo stacks
        const { _undoStack, _redoStack, ...rest } = state;
        return rest;
      },
    }
  )
);
