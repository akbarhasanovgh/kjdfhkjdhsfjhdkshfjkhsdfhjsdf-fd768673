import { useBoardStore } from '@/stores/boardStore';
import { useCallback, useRef } from 'react';

const COLORS = ['hsl(48, 96%, 89%)', 'hsl(142, 69%, 88%)', 'hsl(199, 89%, 86%)', 'hsl(330, 81%, 90%)', 'hsl(262, 83%, 90%)', 'hsl(24, 94%, 88%)'];

export function StickyNoteWidget({ widgetId }: { widgetId: string }) {
  const notes = useBoardStore(s => s.notes);
  const updateNote = useBoardStore(s => s.updateNote);
  const widgets = useBoardStore(s => s.widgets);
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widget = widgets.find(w => w.id === widgetId);
  const content = notes[widgetId] ?? '';
  const colorIndex = widget?.config?.colorIndex ?? 0;
  const bgColor = COLORS[colorIndex % COLORS.length];
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const handleChange = useCallback((val: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => updateNote(widgetId, val), 300);
  }, [widgetId, updateNote]);

  const cycleColor = useCallback(() => {
    updateWidget(widgetId, { config: { ...widget?.config, colorIndex: (colorIndex + 1) % COLORS.length } });
  }, [widgetId, colorIndex, widget?.config, updateWidget]);

  return (
    <div className="h-full flex flex-col -m-3" style={{ background: bgColor }}>
      <div className="flex items-center justify-end px-2 pt-1 gap-1 shrink-0">
        <button onClick={cycleColor} className="h-4 w-4 rounded-full border border-black/10 transition-transform hover:scale-110" style={{ background: COLORS[(colorIndex + 1) % COLORS.length] }} title="Rang o'zgartirish" />
      </div>
      <textarea defaultValue={content} onChange={e => handleChange(e.target.value)} placeholder="Yozing..." className="flex-1 w-full resize-none bg-transparent p-3 pt-1 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none leading-relaxed" />
    </div>
  );
}
