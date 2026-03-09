import { useBoardStore } from '@/stores/boardStore';
import { useCallback, useRef, useState, useEffect } from 'react';

export function TextLabelWidget({ widgetId }: { widgetId: string }) {
  const notes = useBoardStore(s => s.notes);
  const updateNote = useBoardStore(s => s.updateNote);
  const content = notes[widgetId] ?? '';
  const [editing, setEditing] = useState(!content);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (editing) inputRef.current?.focus(); }, [editing]);

  const handleBlur = useCallback((val: string) => {
    updateNote(widgetId, val);
    if (val.trim()) setEditing(false);
  }, [widgetId, updateNote]);

  if (editing) {
    return (
      <div className="h-full flex items-center -m-3">
        <input ref={inputRef} defaultValue={content} placeholder="Matn yozing..." onBlur={e => handleBlur(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') handleBlur((e.target as HTMLInputElement).value); }}
          className="w-full h-full px-3 text-sm bg-transparent focus:outline-none text-foreground placeholder:text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="h-full flex items-center -m-3 px-3 cursor-text" onDoubleClick={() => setEditing(true)}>
      <span className="text-sm text-foreground leading-snug">{content}</span>
    </div>
  );
}
