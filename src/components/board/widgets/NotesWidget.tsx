import { useState, useEffect, useRef } from 'react';
import { useBoardStore } from '@/stores/boardStore';

export function NotesWidget({ widgetId }: { widgetId: string }) {
  const storeContent = useBoardStore(s => s.notes[widgetId] || '');
  const updateNote = useBoardStore(s => s.updateNote);
  const [local, setLocal] = useState(storeContent);
  const isInitialMount = useRef(true);

  useEffect(() => {
    if (isInitialMount.current) { isInitialMount.current = false; setLocal(storeContent); }
  }, [storeContent]);

  useEffect(() => {
    const timer = setTimeout(() => updateNote(widgetId, local), 500);
    return () => clearTimeout(timer);
  }, [local, widgetId, updateNote]);

  return (
    <div className="flex flex-col h-full">
      <textarea
        value={local}
        onChange={e => setLocal(e.target.value)}
        placeholder="Eslatmalaringizni shu yerga yozing..."
        className="w-full flex-1 resize-none bg-transparent text-sm text-foreground focus:outline-none placeholder:text-muted-foreground/50 font-mono leading-relaxed"
      />
    </div>
  );
}
