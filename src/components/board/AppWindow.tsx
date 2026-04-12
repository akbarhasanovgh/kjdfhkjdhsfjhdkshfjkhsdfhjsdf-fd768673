import { Rnd } from 'react-rnd';
import { useBoardStore } from '@/stores/boardStore';
import { WidgetInstance } from '@/types/board';

import { ReactNode, useState, memo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, CheckSquare, FileText, Globe, MagnifyingGlass, Note, TextT, Timer, X, YoutubeLogo } from "@phosphor-icons/react";

const ICONS: Record<string, typeof YoutubeLogo> = {
  'youtube': YoutubeLogo,
  'notes': FileText,
  'tasks': CheckSquare,
  'sticky-note': Note,
  'text': TextT,
  'pomodoro': Timer,
  'pdf': FileText,
  'ai-search': MagnifyingGlass,
  'ai-tutor': BookOpen,
  'wikipedia': Globe,
};

const TITLES: Record<string, string> = {
  'youtube': 'YouTube',
  'notes': 'Eslatma',
  'tasks': 'Vazifalar',
  'sticky-note': 'Stiker',
  'text': 'Matn',
  'pomodoro': 'Pomodoro',
  'pdf': 'PDF',
  'ai-search': 'AI Qidiruv',
  'ai-tutor': 'AI Tutor',
  'wikipedia': 'Wikipedia',
};

interface AppWindowProps {
  widget: WidgetInstance;
  children: ReactNode;
  zoom?: number;
  frameless?: boolean;
  classroomMode?: boolean;
}

const windowAnimation = {
  initial: { scale: 0.92, opacity: 0 },
  visible: { scale: 1, opacity: 1, transition: { type: 'spring' as const, stiffness: 400, damping: 28 } },
  exit: { scale: 0.6, opacity: 0, transition: { duration: 0.18 } },
};

// Visible corner resize handles for classroom/stylus use
function ResizeCorners({ compact }: { compact?: boolean }) {
  const size = compact ? 'h-4 w-4' : 'h-5 w-5';
  const dot = compact ? 'h-1.5 w-1.5' : 'h-2 w-2';
  const offset = compact ? '-6px' : '-8px';

  const corners = [
    { pos: { top: offset, left: offset }, cursor: 'nw-resize' },
    { pos: { top: offset, right: offset }, cursor: 'ne-resize' },
    { pos: { bottom: offset, left: offset }, cursor: 'sw-resize' },
    { pos: { bottom: offset, right: offset }, cursor: 'se-resize' },
  ];

  return (
    <>
      {corners.map((c, i) => (
        <div
          key={i}
          className={`absolute ${size} flex items-center justify-center z-20 pointer-events-none`}
          style={{ ...c.pos }}
        >
          <div className={`${dot} rounded-full bg-primary border-2 border-background shadow-md`} />
        </div>
      ))}
    </>
  );
}

// Edge resize handles — wider touch targets for stylus
function ResizeEdges({ compact }: { compact?: boolean }) {
  const thickness = compact ? '6px' : '10px';

  return (
    <>
      {/* Top */}
      <div className="absolute top-0 left-3 right-3 z-10 cursor-n-resize" style={{ height: thickness, marginTop: `-${parseInt(thickness)/2}px` }} />
      {/* Bottom */}
      <div className="absolute bottom-0 left-3 right-3 z-10 cursor-s-resize" style={{ height: thickness, marginBottom: `-${parseInt(thickness)/2}px` }} />
      {/* Left */}
      <div className="absolute left-0 top-3 bottom-3 z-10 cursor-w-resize" style={{ width: thickness, marginLeft: `-${parseInt(thickness)/2}px` }} />
      {/* Right */}
      <div className="absolute right-0 top-3 bottom-3 z-10 cursor-e-resize" style={{ width: thickness, marginRight: `-${parseInt(thickness)/2}px` }} />
    </>
  );
}

export const AppWindow = memo(function AppWindow({ widget, children, zoom = 1, frameless = false, classroomMode = false }: AppWindowProps) {
  const updateWidget = useBoardStore(s => s.updateWidget);
  const removeWidget = useBoardStore(s => s.removeWidget);
  const bringToFront = useBoardStore(s => s.bringToFront);
  const compactUI = useBoardStore(s => s.compactUI);
  const Icon = ICONS[widget.type];
  const [closing, setClosing] = useState(false);

  const handleClose = useCallback(() => {
    setClosing(true);
    setTimeout(() => removeWidget(widget.id), 220);
  }, [removeWidget, widget.id]);

  const handleFocus = useCallback(() => bringToFront(widget.id), [bringToFront, widget.id]);

  const handleDragStop = useCallback((_: any, d: { x: number; y: number }) => {
    updateWidget(widget.id, { x: d.x, y: d.y });
  }, [updateWidget, widget.id]);

  const handleResizeStop = useCallback((_: any, __: any, ref: HTMLElement, ___: any, pos: { x: number; y: number }) => {
    updateWidget(widget.id, { w: ref.offsetWidth, h: ref.offsetHeight, x: pos.x, y: pos.y });
  }, [updateWidget, widget.id]);

  const isText = widget.type === 'text';
  const showBigHandles = classroomMode;

  // Larger resize handle padding for classroom mode
  const resizeHandleStyles = classroomMode ? {
    top: { height: '12px', top: '-6px', cursor: 'n-resize' },
    bottom: { height: '12px', bottom: '-6px', cursor: 's-resize' },
    left: { width: '12px', left: '-6px', cursor: 'w-resize' },
    right: { width: '12px', right: '-6px', cursor: 'e-resize' },
    topLeft: { width: '20px', height: '20px', top: '-10px', left: '-10px', cursor: 'nw-resize' },
    topRight: { width: '20px', height: '20px', top: '-10px', right: '-10px', cursor: 'ne-resize' },
    bottomLeft: { width: '20px', height: '20px', bottom: '-10px', left: '-10px', cursor: 'sw-resize' },
    bottomRight: { width: '20px', height: '20px', bottom: '-10px', right: '-10px', cursor: 'se-resize' },
  } : undefined;

  if (frameless) {
    return (
      <Rnd
        position={{ x: widget.x, y: widget.y }}
        size={{ width: widget.w, height: widget.h }}
        scale={zoom}
        onDragStart={handleFocus}
        onDragStop={handleDragStop}
        onResizeStop={handleResizeStop}
        minWidth={isText ? 20 : 100}
        minHeight={isText ? 20 : 40}
        style={{ zIndex: widget.zIndex }}
        className="absolute group"
        enableResizing={isText ? { bottomRight: true } : true}
        resizeHandleStyles={resizeHandleStyles}
      >
        <motion.div
          variants={windowAnimation}
          initial="initial"
          animate={closing ? 'exit' : 'visible'}
          className={`h-full relative transition-all ${
            isText
              ? 'overflow-visible'
              : 'overflow-hidden shadow-sm border border-transparent hover:border-foreground/20'
          }`}
          onMouseDown={handleFocus}
        >
          {showBigHandles && !isText && <ResizeCorners compact={compactUI} />}
          <button onClick={handleClose} className={`absolute -top-2.5 -right-2.5 z-10 h-5 w-5 flex items-center justify-center bg-background border border-foreground/30 text-muted-foreground hover:text-destructive hover:border-destructive transition-all opacity-0 group-hover:opacity-100 rounded-full shadow-sm`}>
            <X className="h-3 w-3" />
          </button>
          {isText ? (
            <div className="h-full">{children}</div>
          ) : (
            <div className="h-full overflow-hidden p-3">{children}</div>
          )}
        </motion.div>
      </Rnd>
    );
  }

  return (
    <Rnd
      position={{ x: widget.x, y: widget.y }}
      size={{ width: widget.w, height: widget.h }}
      scale={zoom}
      onDragStart={handleFocus}
      onDragStop={handleDragStop}
      onResizeStop={handleResizeStop}
      dragHandleClassName="window-drag-handle"
      minWidth={260}
      minHeight={180}
      style={{ zIndex: widget.zIndex }}
      className="absolute group"
      resizeHandleStyles={resizeHandleStyles}
    >
      <motion.div
        variants={windowAnimation}
        initial="initial"
        animate={closing ? 'exit' : 'visible'}
        className="flex flex-col h-full bg-background/90 backdrop-blur-sm border-2 border-foreground shadow-lg overflow-hidden transition-all hover:shadow-xl relative"
        onMouseDown={handleFocus}
      >
        {showBigHandles && <ResizeCorners compact={compactUI} />}
        <div className="window-drag-handle flex items-center justify-between px-3 h-10 border-b-2 border-foreground select-none shrink-0 cursor-grab active:cursor-grabbing">
          <div className="flex items-center gap-2 text-xs font-black text-foreground uppercase">
            {Icon && <Icon className="h-3.5 w-3.5" />}
            <span>{TITLES[widget.type] ?? widget.type}</span>
          </div>
          <button onClick={handleClose} className="h-5 w-5 flex items-center justify-center hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
            <X className="h-3 w-3" />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-3 min-h-0">{children}</div>
      </motion.div>
    </Rnd>
  );
});
