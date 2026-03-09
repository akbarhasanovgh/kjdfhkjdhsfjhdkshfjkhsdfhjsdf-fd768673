import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Board, WidgetInstance, WidgetType, DrawingStroke, CanvasShape, TaskItem, ShapeType } from '@/types/board';

const uid = () => Math.random().toString(36).slice(2, 10);

const WIDGET_DEFAULTS: Record<WidgetType, { w: number; h: number }> = {
  'youtube': { w: 560, h: 400 },
  'notes': { w: 400, h: 350 },
  'tasks': { w: 320, h: 380 },
  'sticky-note': { w: 200, h: 200 },
  'text': { w: 240, h: 48 },
  'pomodoro': { w: 280, h: 400 },
  'sat-test': { w: 480, h: 550 },
  'pdf': { w: 500, h: 600 },
  'ai-search': { w: 420, h: 500 },
  'ai-tutor': { w: 420, h: 520 },
  'wikipedia': { w: 460, h: 550 },
  'phet': { w: 560, h: 500 },
  'periodic-table': { w: 680, h: 480 },
  'dictionary': { w: 380, h: 480 },
  'flashcards': { w: 380, h: 500 },
  'geogebra': { w: 600, h: 500 },
  'desmos': { w: 560, h: 480 },
  'khan-academy': { w: 600, h: 550 },
  'web-embed': { w: 560, h: 480 },
  'essay': { w: 460, h: 550 },
  'vocabulary': { w: 380, h: 480 },
};

export type BoardTheme = 'light' | 'dark';

interface BoardState {
  boards: Board[];
  activeBoardId: string | null;
  widgets: WidgetInstance[];
  notes: Record<string, string>;
  tasks: TaskItem[];
  drawingStrokes: DrawingStroke[];
  canvasShapes: CanvasShape[];
  maxZIndex: number;
  boardTheme: BoardTheme;

  createBoard: (title: string) => string;
  deleteBoard: (id: string) => void;
  renameBoard: (id: string, title: string) => void;
  setActiveBoard: (id: string) => void;

  addWidget: (type: WidgetType) => void;
  removeWidget: (id: string) => void;
  updateWidget: (id: string, updates: Partial<WidgetInstance>) => void;
  bringToFront: (id: string) => void;

  updateNote: (widgetId: string, content: string) => void;

  addTask: (text: string) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;

  addDrawingStroke: (stroke: Omit<DrawingStroke, 'id'>) => void;
  removeDrawingStroke: (id: string) => void;
  clearBoardDrawings: (boardId: string) => void;

  addCanvasShape: (shape: Omit<CanvasShape, 'id'>) => void;
  removeCanvasShape: (id: string) => void;

  setBoardTheme: (theme: BoardTheme) => void;
  toggleBoardTheme: () => void;
}

export const useBoardStore = create<BoardState>()(
  persist(
    (set, get) => ({
      boards: [],
      activeBoardId: null,
      widgets: [],
      notes: {},
      tasks: [],
      drawingStrokes: [],
      canvasShapes: [],
      maxZIndex: 1,
      boardTheme: 'light' as BoardTheme,

      createBoard: (title) => {
        const id = uid();
        const board: Board = { id, title, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        set(s => ({ boards: [board, ...s.boards], activeBoardId: id }));
        return id;
      },

      deleteBoard: (id) => set(s => ({
        boards: s.boards.filter(b => b.id !== id),
        widgets: s.widgets.filter(w => w.boardId !== id),
        tasks: s.tasks.filter(t => t.boardId !== id),
        drawingStrokes: s.drawingStrokes.filter(d => d.boardId !== id),
        canvasShapes: s.canvasShapes.filter(sh => sh.boardId !== id),
        activeBoardId: s.activeBoardId === id ? null : s.activeBoardId,
      })),

      renameBoard: (id, title) => set(s => ({
        boards: s.boards.map(b => b.id === id ? { ...b, title, updatedAt: new Date().toISOString() } : b),
      })),

      setActiveBoard: (id) => set({ activeBoardId: id }),

      addWidget: (type) => {
        const { activeBoardId, widgets, maxZIndex } = get();
        if (!activeBoardId) return;
        const existing = widgets.filter(w => w.boardId === activeBoardId);
        const defaults = WIDGET_DEFAULTS[type];
        const offset = existing.length * 30;
        const widget: WidgetInstance = {
          id: uid(),
          boardId: activeBoardId,
          type,
          x: 60 + offset,
          y: 60 + offset,
          w: defaults.w,
          h: defaults.h,
          zIndex: maxZIndex + 1,
          config: {},
        };
        set(s => ({ widgets: [...s.widgets, widget], maxZIndex: s.maxZIndex + 1 }));
      },

      removeWidget: (id) => set(s => ({ widgets: s.widgets.filter(w => w.id !== id) })),

      updateWidget: (id, updates) => set(s => ({
        widgets: s.widgets.map(w => w.id === id ? { ...w, ...updates } : w),
      })),

      bringToFront: (id) => {
        const { maxZIndex } = get();
        const newZ = maxZIndex + 1;
        set(s => ({
          widgets: s.widgets.map(w => w.id === id ? { ...w, zIndex: newZ } : w),
          maxZIndex: newZ,
        }));
      },

      updateNote: (widgetId, content) => set(s => ({ notes: { ...s.notes, [widgetId]: content } })),

      addTask: (text) => {
        const { activeBoardId } = get();
        if (!activeBoardId) return;
        set(s => ({ tasks: [...s.tasks, { id: uid(), boardId: activeBoardId, text, done: false }] }));
      },
      toggleTask: (id) => set(s => ({ tasks: s.tasks.map(t => t.id === id ? { ...t, done: !t.done } : t) })),
      removeTask: (id) => set(s => ({ tasks: s.tasks.filter(t => t.id !== id) })),

      addDrawingStroke: (stroke) => set(s => ({ drawingStrokes: [...s.drawingStrokes, { ...stroke, id: uid() }] })),
      removeDrawingStroke: (id) => set(s => ({ drawingStrokes: s.drawingStrokes.filter(d => d.id !== id) })),
      clearBoardDrawings: (boardId) => set(s => ({ drawingStrokes: s.drawingStrokes.filter(d => d.boardId !== boardId) })),

      addCanvasShape: (shape) => set(s => ({ canvasShapes: [...s.canvasShapes, { ...shape, id: uid() }] })),
      removeCanvasShape: (id) => set(s => ({ canvasShapes: s.canvasShapes.filter(sh => sh.id !== id) })),

      setBoardTheme: (theme) => set({ boardTheme: theme }),
      toggleBoardTheme: () => set(s => ({ boardTheme: s.boardTheme === 'light' ? 'dark' : 'light' })),
    }),
    { name: 'edupath-boards' }
  )
);
