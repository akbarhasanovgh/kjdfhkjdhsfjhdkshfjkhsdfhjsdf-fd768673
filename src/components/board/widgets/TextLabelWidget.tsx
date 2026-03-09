import { useBoardStore } from '@/stores/boardStore';
import { useCallback, useRef, useState, useEffect } from 'react';

export interface TextConfig {
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  hasBg?: boolean;
}

const DEFAULT_CONFIG: TextConfig = {
  fontSize: 16,
  fontFamily: 'Inter',
  color: 'hsl(var(--foreground))',
  hasBg: false,
};

export function TextLabelWidget({ widgetId }: { widgetId: string }) {
  const notes = useBoardStore(s => s.notes);
  const updateNote = useBoardStore(s => s.updateNote);
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const updateWidget = useBoardStore(s => s.updateWidget);
  const content = notes[widgetId] ?? '';
  const [editing, setEditing] = useState(!content);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const cfg: TextConfig = { ...DEFAULT_CONFIG, ...widget?.config?.textConfig };

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const handleBlur = useCallback((val: string) => {
    updateNote(widgetId, val);
    if (val.trim()) setEditing(false);
  }, [widgetId, updateNote]);

  const textStyle: React.CSSProperties = {
    fontSize: `${cfg.fontSize}px`,
    fontFamily: cfg.fontFamily,
    color: cfg.color,
    lineHeight: 1.3,
  };

  if (editing) {
    return (
      <div className="h-full flex items-start -m-3">
        <textarea
          ref={inputRef}
          defaultValue={content}
          placeholder="Matn yozing..."
          onBlur={e => handleBlur(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleBlur((e.target as HTMLTextAreaElement).value);
            }
          }}
          style={textStyle}
          className="w-full h-full px-3 py-2 bg-transparent focus:outline-none placeholder:text-muted-foreground/50 resize-none"
        />
      </div>
    );
  }

  return (
    <div className="h-full flex items-start -m-3 px-3 py-2 cursor-text" onDoubleClick={() => setEditing(true)}>
      <span style={textStyle} className="whitespace-pre-wrap break-words leading-snug">{content}</span>
    </div>
  );
}
