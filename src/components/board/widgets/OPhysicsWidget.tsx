import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';

import { ScrollArea } from '@/components/ui/scroll-area';
import { ArrowCounterClockwise, ArrowLeft, ArrowRight, ArrowSquareOut, MagnifyingGlass, Planet } from "@phosphor-icons/react";

const OPHYSICS_SIMS = [
  { label: 'Proyektil harakati', url: 'https://ophysics.com/k2.html', cat: 'Kinematika' },
  { label: 'Erkin tushish', url: 'https://ophysics.com/k4.html', cat: 'Kinematika' },
  { label: 'Tekis tezlanuvchan harakat', url: 'https://ophysics.com/k1.html', cat: 'Kinematika' },
  { label: 'Tezlik va tezlanish grafiklari', url: 'https://ophysics.com/k8.html', cat: 'Kinematika' },
  { label: 'Nyuton 2-qonuni', url: 'https://ophysics.com/f1.html', cat: 'Kuchlar' },
  { label: 'Ishqalanish kuchi', url: 'https://ophysics.com/f2.html', cat: 'Kuchlar' },
  { label: 'Qiyalik bo\'ylab harakat', url: 'https://ophysics.com/f3.html', cat: 'Kuchlar' },
  { label: 'Aylana bo\'ylab harakat', url: 'https://ophysics.com/f5.html', cat: 'Kuchlar' },
  { label: 'Oddiy garmonik tebranish', url: 'https://ophysics.com/w1.html', cat: 'To\'lqinlar' },
  { label: 'Prujina-yuk tizimi', url: 'https://ophysics.com/w2.html', cat: 'To\'lqinlar' },
  { label: 'To\'lqin interferensiyasi', url: 'https://ophysics.com/w5.html', cat: 'To\'lqinlar' },
  { label: 'Turuvchi to\'lqinlar', url: 'https://ophysics.com/w4.html', cat: 'To\'lqinlar' },
  { label: 'Elektr maydon', url: 'https://ophysics.com/em1.html', cat: 'Elektr' },
  { label: 'Kulon qonuni', url: 'https://ophysics.com/em2.html', cat: 'Elektr' },
  { label: 'Elektr zanjir', url: 'https://ophysics.com/em5.html', cat: 'Elektr' },
  { label: 'Magnit maydoni', url: 'https://ophysics.com/em8.html', cat: 'Magnit' },
  { label: 'Yorug\'lik sinishi', url: 'https://ophysics.com/l1.html', cat: 'Optika' },
  { label: 'Linzalar', url: 'https://ophysics.com/l2.html', cat: 'Optika' },
  { label: 'Energiya saqlanishi', url: 'https://ophysics.com/e1.html', cat: 'Energiya' },
  { label: 'Impuls saqlanishi', url: 'https://ophysics.com/e5.html', cat: 'Energiya' },
];

const CATEGORIES = [...new Set(OPHYSICS_SIMS.map(s => s.cat))];

export function OPhysicsWidget({ widgetId }: { widgetId: string }) {
  const widgets = useBoardStore(s => s.widgets);
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widget = widgets.find(w => w.id === widgetId);
  const currentUrl = (widget?.config?.url as string) || '';
  const currentTitle = (widget?.config?.title as string) || '';

  const [history, setHistory] = useState<string[]>(currentUrl ? [currentUrl] : []);
  const [historyIdx, setHistoryIdx] = useState(currentUrl ? 0 : -1);
  const [filter, setFilter] = useState('Barchasi');
  const [search, setSearch] = useState('');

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

  const filtered = OPHYSICS_SIMS.filter(s => {
    if (filter !== 'Barchasi' && s.cat !== filter) return false;
    if (search.trim() && !s.label.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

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
          <button onClick={() => { const f = document.querySelector(`#ophysics-${widgetId}`) as HTMLIFrameElement; if (f) f.src = f.src; }}
            className="p-1 rounded hover:bg-accent text-muted-foreground transition-colors">
            <ArrowCounterClockwise className="h-3 w-3" />
          </button>
          <div className="flex-1 flex items-center bg-background/80 border border-foreground/10 rounded px-2 py-0.5 gap-1 mx-1 min-w-0">
            <Planet className="h-3 w-3 text-primary shrink-0" />
            <span className="text-[10px] text-muted-foreground truncate">{currentTitle || 'oPhysics'}</span>
          </div>
          <button onClick={() => updateWidget(widgetId, { config: { ...widget?.config, url: '', title: '' } })}
            className="text-[10px] font-bold text-destructive hover:underline shrink-0 px-1">✕</button>
        </div>
        <div className="flex-1 min-h-0">
          <iframe id={`ophysics-${widgetId}`} src={currentUrl} className="w-full h-full border-0"
            allow="fullscreen" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" title="oPhysics" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full bg-background">
      <div className="flex flex-col items-center pt-4 pb-2 px-4 shrink-0">
        <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-1.5">
          <Planet className="h-5 w-5 text-primary" />
        </div>
        <h3 className="font-black text-sm uppercase tracking-wide">oPhysics</h3>
        <p className="text-[11px] text-muted-foreground mt-0.5">Interaktiv fizika simulyatsiyalari</p>
      </div>

      <div className="px-3 pb-1.5 shrink-0">
        <div className="relative">
          <MagnifyingGlass className="h-3 w-3 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Simulyatsiya qidiring..."
            className="w-full h-7 pl-7 pr-2 text-xs bg-accent/20 border border-foreground/10 rounded-md focus:outline-none focus:border-primary" />
        </div>
      </div>

      <div className="flex gap-1 px-3 pb-2 flex-wrap shrink-0">
        {['Barchasi', ...CATEGORIES].map(c => (
          <button key={c} onClick={() => setFilter(c)}
            className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${filter === c ? 'bg-primary text-primary-foreground' : 'bg-accent/30 text-muted-foreground hover:bg-accent/50'}`}>
            {c}
          </button>
        ))}
      </div>

      <ScrollArea className="flex-1 min-h-0">
        <div className="px-3 pb-3 space-y-1">
          {filtered.length === 0 && <p className="text-xs text-muted-foreground text-center py-6">Topilmadi</p>}
          {filtered.map(sim => (
            <button key={sim.url} onClick={() => navigateTo(sim.url, sim.label)}
              className="w-full flex items-center gap-2.5 p-2.5 rounded-lg border border-foreground/8 hover:border-foreground/25 hover:bg-accent/30 transition-all text-left">
              <div className="h-8 w-8 rounded-lg bg-accent/40 flex items-center justify-center shrink-0">
                <Planet className="h-4 w-4 text-foreground/70" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-foreground truncate">{sim.label}</p>
                <p className="text-[10px] text-muted-foreground">{sim.cat}</p>
              </div>
            </button>
          ))}
        </div>
      </ScrollArea>

      <div className="px-3 py-1.5 border-t border-border shrink-0">
        <a href="https://ophysics.com" target="_blank" rel="noopener noreferrer"
          className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors">
          <ArrowSquareOut className="h-2.5 w-2.5" /> ophysics.com da ochish
        </a>
      </div>
    </div>
  );
}
