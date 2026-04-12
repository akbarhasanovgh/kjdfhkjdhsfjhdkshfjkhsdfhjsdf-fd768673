import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';

import { ComponentType, CSSProperties } from 'react';
import { ArrowSquareOut, Calculator, CodeBlock, Flask, GraduationCap, Link, Student, TrendUp } from "@phosphor-icons/react";

interface KhanSection {
  id: string;
  label: string;
  url: string;
  icon: ComponentType<{ className?: string; style?: CSSProperties }>;
  desc: string;
  color: string;
}

const SECTIONS: KhanSection[] = [
  { id: 'math', label: 'Matematika', url: 'https://www.khanacademy.org/math', icon: Calculator, desc: 'Algebra, geometriya, statistika', color: 'hsl(210 80% 55%)' },
  { id: 'science', label: 'Fan', url: 'https://www.khanacademy.org/science', icon: Flask, desc: 'Fizika, kimyo, biologiya', color: 'hsl(150 60% 45%)' },
  { id: 'computing', label: 'Kompyuter', url: 'https://www.khanacademy.org/computing', icon: CodeBlock, desc: 'Dasturlash, algoritmlar', color: 'hsl(270 60% 55%)' },
  { id: 'economics', label: 'Iqtisod', url: 'https://www.khanacademy.org/economics-finance-domain', icon: TrendUp, desc: 'Mikro/makro iqtisod, moliya', color: 'hsl(45 90% 50%)' },
  { id: 'sat', label: 'SAT Prep', url: 'https://www.khanacademy.org/digital-sat', icon: GraduationCap, desc: 'Digital SAT tayyorgarlik', color: 'hsl(340 75% 55%)' },
];

export function KhanAcademyWidget({ widgetId }: { widgetId: string }) {
  const widgets = useBoardStore(s => s.widgets);
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widget = widgets.find(w => w.id === widgetId);
  const savedSection = widget?.config?.sectionId || '';
  const customUrl = (widget?.config?.customUrl as string) || '';

  const [activeSection, setActiveSection] = useState(savedSection);
  const [urlInput, setUrlInput] = useState(customUrl);
  const [useCustom, setUseCustom] = useState(!!customUrl);
  const [showUrlBar, setShowUrlBar] = useState(false);

  const current = SECTIONS.find(s => s.id === activeSection);
  const currentUrl = useCustom && urlInput
    ? urlInput
    : current?.url || '';

  const switchSection = (id: string) => {
    setActiveSection(id);
    setUseCustom(false);
    setShowUrlBar(false);
    updateWidget(widgetId, { config: { ...widget?.config, sectionId: id, customUrl: '' } });
  };

  const applyCustomUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setUseCustom(true);
    setShowUrlBar(false);
    updateWidget(widgetId, { config: { ...widget?.config, customUrl: trimmed } });
  };

  // Landing screen
  if (!currentUrl) {
    return (
      <div className="flex flex-col h-full bg-background text-foreground">
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <Student className="h-6 w-6 text-primary" />
          </div>
          <h3 className="font-black text-base mb-1">Khan Academy</h3>
          <p className="text-[11px] text-muted-foreground mb-6 text-center">
            Bo'limni tanlang yoki URL kiriting
          </p>

          <div className="grid grid-cols-2 gap-2 w-full max-w-xs mb-4">
            {SECTIONS.map(sec => {
              const Icon = sec.icon;
              return (
                <button
                  key={sec.id}
                  onClick={() => switchSection(sec.id)}
                  className="flex flex-col items-center gap-2 p-3.5 border-2 border-border hover:border-primary hover:bg-primary/5 transition-all group"
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center transition-transform group-hover:scale-110"
                    style={{ background: `${sec.color}20` }}
                  >
                    <Icon className="h-4 w-4" style={{ color: sec.color }} />
                  </div>
                  <div className="text-center">
                    <div className="text-xs font-bold">{sec.label}</div>
                    <div className="text-[9px] text-muted-foreground leading-tight">{sec.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Custom URL input */}
          <div className="w-full max-w-xs space-y-1.5">
            <div className="flex gap-1.5">
              <input
                value={urlInput}
                onChange={e => setUrlInput(e.target.value)}
                placeholder="khanacademy.org URL kiriting..."
                maxLength={2048}
                className="flex-1 bg-secondary/50 border border-border px-2.5 py-1.5 text-[11px] focus:outline-none focus:border-primary"
                onKeyDown={e => e.key === 'Enter' && applyCustomUrl()}
              />
              <button
                onClick={applyCustomUrl}
                className="bg-primary text-primary-foreground px-3 py-1.5 text-[11px] font-bold hover:opacity-90 transition-opacity"
              >
                O'tish
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Active view
  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      {/* Toolbar */}
      <div className="flex items-center gap-1 px-2 py-1 border-b border-border shrink-0">
        {SECTIONS.map(sec => {
          const Icon = sec.icon;
          const isActive = !useCustom && activeSection === sec.id;
          return (
            <button
              key={sec.id}
              onClick={() => switchSection(sec.id)}
              title={sec.desc}
              className={`flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold transition-colors ${
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-secondary text-muted-foreground'
              }`}
            >
              <Icon className="h-3 w-3" />
              {sec.label}
            </button>
          );
        })}
        <div className="flex-1" />
        <button
          onClick={() => setShowUrlBar(!showUrlBar)}
          title="URL kiriting"
          className={`p-1 transition-colors ${showUrlBar ? 'bg-secondary' : 'hover:bg-secondary'}`}
        >
          <Link className="h-3 w-3 text-muted-foreground" />
        </button>
        <a
          href={currentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="p-1 hover:bg-secondary transition-colors"
          title="Yangi tabda ochish"
        >
          <ArrowSquareOut className="h-3 w-3 text-muted-foreground" />
        </a>
      </div>

      {/* Collapsible URL bar */}
      {showUrlBar && (
        <div className="px-2 py-1.5 border-b border-border flex gap-1.5 shrink-0">
          <input
            value={urlInput}
            onChange={e => setUrlInput(e.target.value)}
            placeholder="Khan Academy URL..."
            maxLength={2048}
            className="flex-1 bg-secondary/50 border border-border px-2 py-1 text-[11px] focus:outline-none focus:border-primary"
            onKeyDown={e => e.key === 'Enter' && applyCustomUrl()}
            autoFocus
          />
          <button
            onClick={applyCustomUrl}
            className="bg-primary text-primary-foreground px-2 py-1 text-[11px] font-bold hover:opacity-90"
          >
            O'tish
          </button>
        </div>
      )}

      {/* Iframe */}
      <div className="flex-1 min-h-0">
        <iframe
          key={currentUrl}
          src={currentUrl}
          className="w-full h-full border-0"
          allow="fullscreen"
          title="Khan Academy"
        />
      </div>
    </div>
  );
}
