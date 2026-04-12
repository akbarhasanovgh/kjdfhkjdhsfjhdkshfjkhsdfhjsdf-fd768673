import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';

import { ComponentType } from 'react';
import { ArrowSquareOut, ArrowsOut, Calculator, ChartLine, Polygon } from "@phosphor-icons/react";

interface DesmosMode {
  id: string;
  label: string;
  url: string;
  icon: ComponentType<{ className?: string }>;
  desc: string;
}

const MODES: DesmosMode[] = [
  { id: 'graphing', label: 'Graphing', url: 'https://www.desmos.com/calculator', icon: ChartLine, desc: 'Funksiyalar grafigi' },
  { id: 'scientific', label: 'Scientific', url: 'https://www.desmos.com/scientific', icon: Calculator, desc: 'Ilmiy kalkulyator' },
  { id: 'fourfunction', label: 'Basic', url: 'https://www.desmos.com/fourfunction', icon: Calculator, desc: 'Oddiy kalkulyator' },
  { id: 'geometry', label: 'Geometry', url: 'https://www.desmos.com/geometry', icon: Polygon, desc: 'Geometriya chizish' },
];

export function DesmosWidget({ widgetId }: { widgetId: string }) {
  const widgets = useBoardStore(s => s.widgets);
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widget = widgets.find(w => w.id === widgetId);
  const savedMode = widget?.config?.modeId || '';

  const [activeMode, setActiveMode] = useState(savedMode);
  const current = MODES.find(m => m.id === activeMode);

  const switchMode = (id: string) => {
    setActiveMode(id);
    updateWidget(widgetId, { config: { ...widget?.config, modeId: id } });
  };

  // Landing screen — mode picker
  if (!current) {
    return (
      <div className="flex flex-col h-full bg-background text-foreground">
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <ChartLine className="h-6 w-6 text-primary" />
          </div>
          <h3 className="font-black text-base mb-1">Desmos</h3>
          <p className="text-[11px] text-muted-foreground mb-6 text-center">
            Rejimni tanlang
          </p>
          <div className="grid grid-cols-2 gap-2 w-full max-w-xs">
            {MODES.map(mode => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  onClick={() => switchMode(mode.id)}
                  className="flex flex-col items-center gap-2 p-4 border-2 border-border hover:border-primary hover:bg-primary/5 transition-all group"
                >
                  <Icon className="h-6 w-6 text-muted-foreground group-hover:text-primary transition-colors" />
                  <div className="text-center">
                    <div className="text-xs font-bold">{mode.label}</div>
                    <div className="text-[10px] text-muted-foreground leading-tight">{mode.desc}</div>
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
      {/* Compact toolbar */}
      <div className="flex items-center gap-1 px-2 py-1 border-b border-border shrink-0">
        {MODES.map(mode => {
          const Icon = mode.icon;
          return (
            <button
              key={mode.id}
              onClick={() => switchMode(mode.id)}
              title={mode.desc}
              className={`flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold transition-colors ${
                activeMode === mode.id
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-secondary text-muted-foreground'
              }`}
            >
              <Icon className="h-3 w-3" />
              {mode.label}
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

      {/* Iframe */}
      <div className="flex-1 min-h-0">
        <iframe
          key={activeMode}
          src={current.url}
          className="w-full h-full border-0"
          allow="fullscreen"
          title={`Desmos ${current.label}`}
        />
      </div>
    </div>
  );
}
