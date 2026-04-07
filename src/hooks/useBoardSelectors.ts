import { useMemo } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { WidgetInstance, DrawingStroke, CanvasShape } from '@/types/board';

/**
 * Memoized selectors for board-scoped data.
 * Avoids re-filtering the entire arrays on every render.
 */

export function useBoardWidgets(): WidgetInstance[] {
  const widgets = useBoardStore(s => s.widgets);
  const activeBoardId = useBoardStore(s => s.activeBoardId);
  const activePageId = useBoardStore(s => s.activePageId);
  return useMemo(
    () => widgets.filter(w => w.boardId === activeBoardId && (!w.pageId || w.pageId === activePageId)),
    [widgets, activeBoardId, activePageId]
  );
}

export function useBoardStrokes(): DrawingStroke[] {
  const strokes = useBoardStore(s => s.drawingStrokes);
  const activeBoardId = useBoardStore(s => s.activeBoardId);
  const activePageId = useBoardStore(s => s.activePageId);
  return useMemo(
    () => strokes.filter(s => s.boardId === activeBoardId && (!s.pageId || s.pageId === activePageId)),
    [strokes, activeBoardId, activePageId]
  );
}

export function useBoardShapes(): CanvasShape[] {
  const shapes = useBoardStore(s => s.canvasShapes);
  const activeBoardId = useBoardStore(s => s.activeBoardId);
  const activePageId = useBoardStore(s => s.activePageId);
  return useMemo(
    () => shapes.filter(s => s.boardId === activeBoardId && (!s.pageId || s.pageId === activePageId)),
    [shapes, activeBoardId, activePageId]
  );
}
