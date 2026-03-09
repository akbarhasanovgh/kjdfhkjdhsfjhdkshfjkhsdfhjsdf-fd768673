import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';

const APPS: { id: string; label: string; url: string }[] = [
  { id: 'graphing', label: 'Grafik', url: 'https://www.geogebra.org/graphing' },
  { id: 'calculator', label: 'Kalkulyator', url: 'https://www.geogebra.org/calculator' },
  { id: 'geometry', label: 'Geometriya', url: 'https://www.geogebra.org/geometry' },
  { id: '3d', label: '3D', url: 'https://www.geogebra.org/3d' },
  { id: 'classic', label: 'Classic', url: 'https://www.geogebra.org/classic' },
];

export function GeoGebraWidget({ widgetId }: { widgetId: string }) {
  const widgets = useBoardStore(s => s.widgets);
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widget = widgets.find(w => w.id === widgetId);
  const savedApp = widget?.config?.appId || 'graphing';

  const [activeApp, setActiveApp] = useState(savedApp);
  const currentUrl = APPS.find(a => a.id === activeApp)?.url || APPS[0].url;

  const switchApp = (id: string) => {
    setActiveApp(id);
    updateWidget(widgetId, { config: { ...widget?.config, appId: id } });
  };

  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      <div className="flex gap-1 p-1.5 border-b border-border overflow-x-auto shrink-0">
        {APPS.map(app => (
          <button
            key={app.id}
            onClick={() => switchApp(app.id)}
            className={`px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
              activeApp === app.id
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-secondary text-muted-foreground'
            }`}
          >
            {app.label}
          </button>
        ))}
      </div>
      <div className="flex-1 min-h-0">
        <iframe
          key={activeApp}
          src={currentUrl}
          className="w-full h-full border-0"
          allow="fullscreen"
          title="GeoGebra"
        />
      </div>
    </div>
  );
}
