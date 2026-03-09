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
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const content = notes[widgetId] ?? '';
  const [editing, setEditing] = useState(!content);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const cfg: TextConfig = { ...DEFAULT_CONFIG, ...widget?.config?.textConfig };

  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus();
      // Place cursor at end
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [editing]);

  const handleSave = useCallback((val: string) => {
    updateNote(widgetId, val);
    if (val.trim()) setEditing(false);
  }, [widgetId, updateNote]);

  const textStyle: React.CSSProperties = {
    fontSize: `${cfg.fontSize}px`,
    fontFamily: cfg.fontFamily,
    color: cfg.color || undefined,
    lineHeight: 1.4,
    fontWeight: (cfg.fontSize ?? 16) >= 24 ? 700 : 400,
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
