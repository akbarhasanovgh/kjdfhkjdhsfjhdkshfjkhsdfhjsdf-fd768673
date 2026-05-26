export type WidgetType = 'youtube' | 'notes' | 'tasks' | 'sticky-note' | 'text' | 'pomodoro' | 'focus' | 'sat-test' | 'pdf' | 'ai-tutor' | 'wikipedia' | 'phet' | 'periodic-table' | 'dictionary' | 'flashcards' | 'geogebra' | 'desmos' | 'web-embed' | 'essay' | 'symbolab' | 'ophysics' | 'molviewer' | 'molview' | 'course' | 'book' | 'stories' | 'vocab-sat' | 'vocab-ielts' | 'vocab-revision';
export type ShapeType = 'rectangle' | 'circle' | 'arrow' | 'line' | 'diamond' | 'triangle' | 'star' | 'hexagon';

export interface DrawingStroke {
  id: string;
  boardId: string;
  pageId?: string;
  points: [number, number][];
  pressures?: number[];
  color: string;
  size: number;
}

export interface CanvasShape {
  id: string;
  boardId: string;
  pageId?: string;
  type: ShapeType;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  strokeWidth: number;
  fill: string;
  rotation?: number;
}

export interface BoardPage {
  id: string;
  boardId: string;
  order: number;
}

export interface Board {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  pages?: BoardPage[];
}

export interface WidgetInstance {
  id: string;
  boardId: string;
  pageId?: string;
  type: WidgetType;
  x: number;
  y: number;
  w: number;
  h: number;
  zIndex: number;
  config: Record<string, any>;
}

export interface TaskItem {
  id: string;
  boardId: string;
  text: string;
  done: boolean;
}
