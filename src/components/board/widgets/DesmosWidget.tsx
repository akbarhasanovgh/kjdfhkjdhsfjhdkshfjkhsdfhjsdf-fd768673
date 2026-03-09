import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';

const MODES: { id: string; label: string; url: string }[] = [
  { id: 'graphing', label: 'Graphing', url: 'https://www.desmos.com/calculator' },
  { id: 'scientific', label: 'Scientific', url: 'https://www.desmos.com/scientific' },
  { id: 'fourfunction', label: 'Basic', url: 'https://www.desmos.com/fourfunction' },
  { id: 'geometry', label: 'Geometriya', url: 'https://www.desmos.com/geometry' },
];

export function DesmosWidget({ widgetId }: { widgetId: string }) {
  const widgets = useBoardStore(s => s.widgets);
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widget = widgets.find(w => w.id === widgetId);
  const savedMode = widget?.config?.modeId || 'graphing';

  const [activeMode, setActiveMode] = useState(savedMode);
  const currentUrl = MODES.find(m => m.id === activeMode)?.url || MODES[0].url;

  const switchMode = (id: string) => {
    setActiveMode(id);
    updateWidget(widgetId, { config: { ...widget?.config, modeId: id } });
  };

  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      <div className="flex gap-1 p-1.5 border-b border-border overflow-x-auto shrink-0">
        {MODES.map(mode => (
          <button
            key={mode.id}
            onClick={() => switchMode(mode.id)}
            className={`px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
              activeMode === mode.id
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-secondary text-muted-foreground'
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>
      <div className="flex-1 min-h-0">
        <iframe
          key={activeMode}
          src={currentUrl}
          className="w-full h-full border-0"
          allow="fullscreen"
          title="Desmos"
        />
      </div>
    </div>
  );
}
