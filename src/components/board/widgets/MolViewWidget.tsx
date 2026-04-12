import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { ArrowCounterClockwise, ArrowLeft, ArrowRight, ArrowSquareOut, Flask, MagnifyingGlass, X } from "@phosphor-icons/react";

const MOLVIEW_PRESETS = [
  { label: 'Suv (H₂O)', q: 'water' },
  { label: 'Kofein', q: 'caffeine' },
  { label: 'Aspirin', q: 'aspirin' },
  { label: 'Glyukoza', q: 'glucose' },
  { label: 'Etanol', q: 'ethanol' },
  { label: 'Benzol', q: 'benzene' },
  { label: 'Penitsillin', q: 'penicillin' },
  { label: 'Xolesterol', q: 'cholesterol' },
  { label: 'Ibuprofen', q: 'ibuprofen' },
  { label: 'Adenin', q: 'adenine' },
  { label: 'Serotonin', q: 'serotonin' },
  { label: 'Dopamin', q: 'dopamine' },
];

export function MolViewWidget({ widgetId }: { widgetId: string }) {
  const widgets = useBoardStore(s => s.widgets);
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widget = widgets.find(w => w.id === widgetId);
  const currentUrl = (widget?.config?.url as string) || '';
  const currentTitle = (widget?.config?.title as string) || '';

  const [history, setHistory] = useState<string[]>(currentUrl ? [currentUrl] : []);
  const [historyIdx, setHistoryIdx] = useState(currentUrl ? 0 : -1);
  const [searchInput, setSearchInput] = useState('');

  const canBack = historyIdx > 0;
  const canFwd = historyIdx < history.length - 1;

  const navigateTo = (url: string, title: string) => {
    const newHist = [...history.slice(0, historyIdx + 1), url];
    setHistory(newHist);
    setHistoryIdx(newHist.length - 1);
    updateWidget(widgetId, { config: { ...widget?.config, url, title } });
  };

  const goBack = () => { if (!canBack) return; const i = historyIdx - 1; setHistoryIdx(i); updateWidget(widgetId, { config: { ...widget?.config, url: history[i] } }); };
  const goFwd = () => { if (!canFwd) return; const i = historyIdx + 1; setHistoryIdx(i); updateWidget(widgetId, { config: { ...widget?.config, url: history[i] } }); };

  const handleSearch = () => {
    const q = searchInput.trim();
    if (!q) return;
    navigateTo(`https://molview.org/?q=${encodeURIComponent(q)}`, q);
    setSearchInput('');
  };

  const openPreset = (q: string, label: string) => {
    navigateTo(`https://molview.org/?q=${encodeURIComponent(q)}`, label);
  };

  if (currentUrl) {
    return (
      <div className="flex flex-col h-full w-full bg-background">
        <div className="flex items-center gap-1 px-1.5 py-1 border-b border-border shrink-0 bg-accent/10">
          <button onClick={goBack} disabled={!canBack}
            className={`p-1 rounded transition-colors ${canBack ? 'hover:bg-accent text-foreground' : 'text-muted-foreground/30 cursor-not-allowed'}`}>
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button onClick={goFwd} disabled={!canFwd}
            className={`p-1 rounded transition-colors ${canFwd ? 'hover:bg-accent text-foreground' : 'text-muted-foreground/30 cursor-not-allowed'}`}>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => { const f = document.querySelector(`#molview-${widgetId}`) as HTMLIFrameElement; if (f) f.src = f.src; }}
            className="p-1 rounded hover:bg-accent text-muted-foreground transition-colors">
            <ArrowCounterClockwise className="h-3 w-3" />
          </button>
          <div className="flex-1 flex items-center bg-background/80 border border-foreground/10 rounded px-2 py-0.5 gap-1 mx-1 min-w-0">
            <Flask className="h-3 w-3 text-primary shrink-0" />
            <span className="text-[10px] text-muted-foreground truncate">{currentTitle || 'MolView'}</span>
          </div>
          <div className="flex items-center bg-background/80 border border-foreground/10 rounded overflow-hidden shrink-0">
            <input value={searchInput} onChange={e => setSearchInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="Molekula..." className="h-6 w-24 px-1.5 text-[10px] bg-transparent border-none focus:outline-none" />
            <button onClick={handleSearch} className="h-6 w-6 flex items-center justify-center hover:bg-accent transition-colors">
              <MagnifyingGlass className="h-3 w-3 text-muted-foreground" />
            </button>
          </div>
          <button onClick={() => updateWidget(widgetId, { config: { ...widget?.config, url: '', title: '' } })}
            className="p-1 hover:bg-accent rounded transition-colors text-destructive"><X className="h-3 w-3" /></button>
        </div>
        <div className="flex-1 min-h-0">
          <iframe id={`molview-${widgetId}`} src={currentUrl} className="w-full h-full border-0"
            allow="fullscreen" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" title="MolView" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full bg-background items-center justify-center p-5">
      <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-2">
        <Flask className="h-6 w-6 text-primary" />
      </div>
      <h3 className="font-black text-sm uppercase tracking-wide">MolView</h3>
      <p className="text-[11px] text-muted-foreground mt-0.5 mb-4 text-center">Molekulalarni quring, tahrirlang va 3D da ko'ring</p>

      <div className="w-full max-w-xs mb-3">
        <div className="flex items-center border border-foreground/15 rounded-lg overflow-hidden bg-accent/10">
          <MagnifyingGlass className="h-4 w-4 text-muted-foreground ml-3 shrink-0" />
          <input value={searchInput} onChange={e => setSearchInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="Molekula nomi: caffeine, water..."
            className="flex-1 bg-transparent px-2 py-2 text-sm border-none focus:outline-none min-w-0" />
          <button onClick={handleSearch}
            className="px-3 py-2 bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity shrink-0">
            Ochish
          </button>
        </div>
      </div>

      <button onClick={() => navigateTo('https://molview.org/', 'MolView Editor')}
        className="w-full max-w-xs mb-4 py-2.5 border-2 border-dashed border-foreground/15 rounded-lg text-xs font-bold text-muted-foreground hover:border-foreground/30 hover:text-foreground transition-all">
        🧪 Bo'sh editor ochish
      </button>

      <div className="w-full max-w-xs">
        <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2">Mashhur molekulalar</p>
        <div className="grid grid-cols-2 gap-1.5">
          {MOLVIEW_PRESETS.map(p => (
            <button key={p.q} onClick={() => openPreset(p.q, p.label)}
              className="flex items-center gap-2 p-2 rounded-lg border border-foreground/8 hover:border-foreground/25 hover:bg-accent/30 transition-all text-left">
              <Flask className="h-3.5 w-3.5 text-foreground/50 shrink-0" />
              <span className="text-[11px] font-bold text-foreground truncate">{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      <a href="https://molview.org" target="_blank" rel="noopener noreferrer"
        className="flex items-center gap-1 mt-4 text-[10px] text-muted-foreground hover:text-foreground transition-colors">
        <ArrowSquareOut className="h-2.5 w-2.5" /> molview.org
      </a>
    </div>
  );
}
