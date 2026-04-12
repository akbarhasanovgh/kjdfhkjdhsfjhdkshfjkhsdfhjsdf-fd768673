import { useState, useCallback } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { ArrowCounterClockwise, ArrowLeft, ArrowRight, ArrowSquareOut, Calculator, MagnifyingGlass } from "@phosphor-icons/react";

const SYMBOLAB_TOOLS = [
  { label: 'Kalkulyator', url: 'https://www.symbolab.com/solver/step-by-step', icon: '🧮' },
  { label: 'Tenglamalar', url: 'https://www.symbolab.com/solver/equation-calculator', icon: '✏️' },
  { label: 'Integral', url: 'https://www.symbolab.com/solver/integral-calculator', icon: '∫' },
  { label: 'Hosilalar', url: 'https://www.symbolab.com/solver/derivative-calculator', icon: 'ƒ′' },
  { label: 'Limitlar', url: 'https://www.symbolab.com/solver/limit-calculator', icon: 'lim' },
  { label: 'Matritsalar', url: 'https://www.symbolab.com/solver/matrix-calculator', icon: '▦' },
  { label: 'Trigonometriya', url: 'https://www.symbolab.com/solver/trigonometric-equation-calculator', icon: 'sin' },
  { label: 'Geometriya', url: 'https://www.symbolab.com/solver/geometry-calculator', icon: '△' },
  { label: 'Kasrlar', url: 'https://www.symbolab.com/solver/fractions-calculator', icon: '½' },
  { label: 'Statistika', url: 'https://www.symbolab.com/solver/statistics-calculator', icon: '📊' },
  { label: 'Algebra', url: 'https://www.symbolab.com/solver/algebra-calculator', icon: 'x²' },
  { label: 'Chiziqli algebra', url: 'https://www.symbolab.com/solver/linear-algebra-calculator', icon: '⟨⟩' },
];

export function SymbolabWidget({ widgetId }: { widgetId: string }) {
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

  const navigateTo = useCallback((url: string, title: string) => {
    setHistory(prev => {
      const newHist = [...prev.slice(0, historyIdx + 1), url];
      setHistoryIdx(newHist.length - 1);
      return newHist;
    });
    updateWidget(widgetId, { config: { ...widget?.config, url, title } });
  }, [widgetId, historyIdx, updateWidget, widget?.config]);

  const goBack = () => {
    if (!canBack) return;
    const i = historyIdx - 1;
    setHistoryIdx(i);
    updateWidget(widgetId, { config: { ...widget?.config, url: history[i] } });
  };

  const goFwd = () => {
    if (!canFwd) return;
    const i = historyIdx + 1;
    setHistoryIdx(i);
    updateWidget(widgetId, { config: { ...widget?.config, url: history[i] } });
  };

  const handleSearch = useCallback((query?: string) => {
    const q = (query || searchInput).trim();
    if (!q) return;
    navigateTo(`https://www.symbolab.com/solver/step-by-step/${encodeURIComponent(q)}`, q);
    setSearchInput('');
  }, [searchInput, navigateTo]);

  // Embedded view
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
          <button onClick={() => {
            const iframe = document.querySelector(`#symbolab-${widgetId}`) as HTMLIFrameElement;
            if (iframe) iframe.src = iframe.src;
          }} className="p-1 rounded hover:bg-accent text-muted-foreground transition-colors">
            <ArrowCounterClockwise className="h-3 w-3" />
          </button>

          <div className="flex-1 flex items-center bg-background/80 border border-foreground/10 rounded px-2 py-0.5 gap-1 mx-1 min-w-0">
            <Calculator className="h-3 w-3 text-primary shrink-0" />
            <span className="text-[10px] text-muted-foreground truncate">{currentTitle || 'Symbolab'}</span>
          </div>

          {/* Inline search */}
          <div className="flex items-center bg-background/80 border border-foreground/10 rounded overflow-hidden shrink-0">
            <input
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="Masala..."
              className="h-6 w-24 sm:w-28 px-1.5 text-[10px] bg-transparent border-none focus:outline-none"
            />
            <button onClick={() => handleSearch()} className="h-6 w-6 flex items-center justify-center hover:bg-accent transition-colors">
              <MagnifyingGlass className="h-3 w-3 text-muted-foreground" />
            </button>
          </div>

          <button onClick={() => updateWidget(widgetId, { config: { ...widget?.config, url: '', title: '' } })}
            className="text-[10px] font-bold text-destructive hover:underline shrink-0 px-1">
            ✕
          </button>
        </div>

        <div className="flex-1 min-h-0">
          <iframe
            id={`symbolab-${widgetId}`}
            src={currentUrl}
            className="w-full h-full border-0"
            allow="fullscreen"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            title="Symbolab"
          />
        </div>
      </div>
    );
  }

  // Landing screen
  return (
    <div className="flex flex-col h-full w-full bg-background">
      <div className="flex flex-col items-center pt-5 pb-3 px-4 shrink-0">
        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-2">
          <Calculator className="h-6 w-6 text-primary" />
        </div>
        <h3 className="font-black text-sm uppercase tracking-wide">Symbolab</h3>
        <p className="text-[11px] text-muted-foreground mt-0.5 text-center">
          Matematik masalalarni qadam-baqadam yeching
        </p>
      </div>

      {/* MagnifyingGlass */}
      <div className="px-4 pb-3 shrink-0">
        <div className="flex items-center border border-foreground/15 rounded-lg overflow-hidden bg-accent/10 hover:shadow transition-shadow">
          <MagnifyingGlass className="h-4 w-4 text-muted-foreground ml-3 shrink-0" />
          <input
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="Masala kiriting: x²+5x+6=0"
            className="flex-1 bg-transparent px-2 py-2 text-sm border-none focus:outline-none min-w-0"
          />
          <button
            onClick={() => handleSearch()}
            className="px-3 py-2 bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity shrink-0"
          >
            Yechish
          </button>
        </div>
      </div>

      {/* Tools grid */}
      <div className="flex-1 min-h-0 overflow-auto px-4 pb-4">
        <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2">Kalkulyatorlar</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {SYMBOLAB_TOOLS.map(tool => (
            <button
              key={tool.label}
              onClick={() => navigateTo(tool.url, tool.label)}
              className="flex items-center gap-2 p-2.5 rounded-lg border border-foreground/8 hover:border-foreground/25 hover:bg-accent/30 transition-all text-left group"
            >
              <span className="text-base leading-none shrink-0 w-6 text-center">{tool.icon}</span>
              <span className="text-[11px] font-bold text-foreground truncate">{tool.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-border shrink-0">
        <a
          href="https://www.symbolab.com"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowSquareOut className="h-2.5 w-2.5" />
          Symbolab.com da ochish
        </a>
      </div>
    </div>
  );
}
