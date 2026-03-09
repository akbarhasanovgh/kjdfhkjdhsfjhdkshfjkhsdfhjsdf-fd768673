import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';

const SECTIONS: { id: string; label: string; url: string }[] = [
  { id: 'math', label: 'Matematika', url: 'https://www.khanacademy.org/math' },
  { id: 'science', label: 'Fan', url: 'https://www.khanacademy.org/science' },
  { id: 'computing', label: 'Kompyuter', url: 'https://www.khanacademy.org/computing' },
  { id: 'economics', label: 'Iqtisod', url: 'https://www.khanacademy.org/economics-finance-domain' },
  { id: 'sat', label: 'SAT Prep', url: 'https://www.khanacademy.org/digital-sat' },
];

export function KhanAcademyWidget({ widgetId }: { widgetId: string }) {
  const widgets = useBoardStore(s => s.widgets);
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widget = widgets.find(w => w.id === widgetId);
  const savedSection = widget?.config?.sectionId || 'math';
  const customUrl = widget?.config?.customUrl || '';

  const [activeSection, setActiveSection] = useState(savedSection);
  const [urlInput, setUrlInput] = useState(customUrl);
  const [useCustom, setUseCustom] = useState(!!customUrl);

  const currentUrl = useCustom && urlInput
    ? urlInput
    : SECTIONS.find(s => s.id === activeSection)?.url || SECTIONS[0].url;

  const switchSection = (id: string) => {
    setActiveSection(id);
    setUseCustom(false);
    updateWidget(widgetId, { config: { ...widget?.config, sectionId: id, customUrl: '' } });
  };

  const applyCustomUrl = () => {
    if (!urlInput.trim()) return;
    setUseCustom(true);
    updateWidget(widgetId, { config: { ...widget?.config, customUrl: urlInput.trim() } });
  };

  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      <div className="flex gap-1 p-1.5 border-b border-border overflow-x-auto shrink-0">
        {SECTIONS.map(sec => (
          <button
            key={sec.id}
            onClick={() => switchSection(sec.id)}
            className={`px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
              !useCustom && activeSection === sec.id
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-secondary text-muted-foreground'
            }`}
          >
            {sec.label}
          </button>
        ))}
      </div>
      <div className="px-2 py-1.5 border-b border-border flex gap-1.5 shrink-0">
        <input
          value={urlInput}
          onChange={e => setUrlInput(e.target.value)}
          placeholder="Khan Academy URL kiriting..."
          className="flex-1 bg-secondary/50 border border-border px-2 py-1 text-[11px] focus:outline-none focus:border-primary"
          onKeyDown={e => e.key === 'Enter' && applyCustomUrl()}
        />
        <button
          onClick={applyCustomUrl}
          className="bg-primary text-primary-foreground px-2 py-1 text-[11px] font-bold hover:opacity-90"
        >
          O'tish
        </button>
      </div>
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
