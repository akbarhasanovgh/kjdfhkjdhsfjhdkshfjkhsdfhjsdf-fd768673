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
  color: '',
  hasBg: false,
};

export function TextLabelWidget({ widgetId }: { widgetId: string }) {
  const notes = useBoardStore(s => s.notes);
  const updateNote = useBoardStore(s => s.updateNote);
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const content = notes[widgetId] ?? '';
  const [editing, setEditing] = useState(!content);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const cfg: TextConfig = { ...DEFAULT_CONFIG, ...(widget?.config?.textConfig as TextConfig) };

  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus();
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [editing]);

  const handleSave = useCallback((val: string) => {
    updateNote(widgetId, val);
    if (val.trim()) setEditing(false);
  }, [widgetId, updateNote]);

  const resolvedColor = cfg.color || 'hsl(var(--foreground))';

  const textStyle: React.CSSProperties = {
    fontSize: `${cfg.fontSize}px`,
    fontFamily: cfg.fontFamily,
    color: resolvedColor,
    lineHeight: 1.3,
    fontWeight: (cfg.fontSize ?? 16) >= 24 ? 700 : 400,
    letterSpacing: (cfg.fontSize ?? 16) >= 32 ? '-0.02em' : undefined,
  };

  if (editing) {
    return (
      <textarea
        ref={textareaRef}
        defaultValue={content}
        placeholder="Matn yozing..."
        onBlur={e => handleSave(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Escape') {
            handleSave((e.target as HTMLTextAreaElement).value);
          }
        }}
        style={textStyle}
        className="w-full h-full bg-transparent focus:outline-none placeholder:text-muted-foreground/40 resize-none cursor-text"
      />
    );
  }

  return (
    <div
      className="w-full h-full cursor-text select-none"
      onDoubleClick={() => setEditing(true)}
      style={textStyle}
    >
      <span className="whitespace-pre-wrap break-words">{content}</span>
    </div>
  );
}
