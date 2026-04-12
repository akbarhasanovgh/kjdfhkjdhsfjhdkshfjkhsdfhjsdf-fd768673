import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';

import { ComponentType } from 'react';
import { ArrowSquareOut, Calculator, ChartLine, Cube, Polygon, Stack } from "@phosphor-icons/react";

interface GeoGebraApp {
  id: string;
  label: string;
  url: string;
  icon: ComponentType<{ className?: string }>;
  desc: string;
}

const APPS: GeoGebraApp[] = [
  { id: 'graphing', label: 'Grafik', url: 'https://www.geogebra.org/graphing', icon: ChartLine, desc: 'Funksiyalar va grafik chizish' },
  { id: 'calculator', label: 'Kalkulyator', url: 'https://www.geogebra.org/calculator', icon: Calculator, desc: 'CAS va hisoblash' },
  { id: 'geometry', label: 'Geometriya', url: 'https://www.geogebra.org/geometry', icon: Polygon, desc: 'Shakllar va konstruksiya' },
  { id: '3d', label: '3D', url: 'https://www.geogebra.org/3d', icon: Cube, desc: '3D grafik va jismlar' },
  { id: 'classic', label: 'Classic', url: 'https://www.geogebra.org/classic', icon: Stack, desc: 'To\'liq asboblar to\'plami' },
];

export function GeoGebraWidget({ widgetId }: { widgetId: string }) {
  const widgets = useBoardStore(s => s.widgets);
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widget = widgets.find(w => w.id === widgetId);
  const savedApp = widget?.config?.appId || '';

  const [activeApp, setActiveApp] = useState(savedApp);
  const current = APPS.find(a => a.id === activeApp);

  const switchApp = (id: string) => {
    setActiveApp(id);
    updateWidget(widgetId, { config: { ...widget?.config, appId: id } });
  };

  // Landing screen
  if (!current) {
    return (
      <div className="flex flex-col h-full bg-background text-foreground">
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <Polygon className="h-6 w-6 text-primary" />
          </div>
          <h3 className="font-black text-base mb-1">GeoGebra</h3>
          <p className="text-[11px] text-muted-foreground mb-6 text-center">
            Asbobni tanlang
          </p>
          <div className="grid grid-cols-2 gap-2 w-full max-w-xs">
            {APPS.map(app => {
              const Icon = app.icon;
              return (
                <button
                  key={app.id}
                  onClick={() => switchApp(app.id)}
                  className="flex flex-col items-center gap-2 p-4 border-2 border-border hover:border-primary hover:bg-primary/5 transition-all group"
                >
                  <Icon className="h-6 w-6 text-muted-foreground group-hover:text-primary transition-colors" />
                  <div className="text-center">
                    <div className="text-xs font-bold">{app.label}</div>
                    <div className="text-[10px] text-muted-foreground leading-tight">{app.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      <div className="flex items-center gap-1 px-2 py-1 border-b border-border shrink-0">
        {APPS.map(app => {
          const Icon = app.icon;
          return (
            <button
              key={app.id}
              onClick={() => switchApp(app.id)}
              title={app.desc}
              className={`flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold transition-colors ${
                activeApp === app.id
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-secondary text-muted-foreground'
              }`}
            >
              <Icon className="h-3 w-3" />
              {app.label}
            </button>
          );
        })}
        <div className="flex-1" />
        <a
          href={current.url}
          target="_blank"
          rel="noopener noreferrer"
          className="p-1 hover:bg-secondary transition-colors"
          title="Yangi tabda ochish"
        >
          <ArrowSquareOut className="h-3 w-3 text-muted-foreground" />
        </a>
      </div>
      <div className="flex-1 min-h-0">
        <iframe
          key={activeApp}
          src={current.url}
          className="w-full h-full border-0"
          allow="fullscreen"
          title={`GeoGebra ${current.label}`}
        />
      </div>
    </div>
  );
}
