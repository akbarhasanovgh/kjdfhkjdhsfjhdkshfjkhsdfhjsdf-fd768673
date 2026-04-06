import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useBoardStore } from '@/stores/boardStore';
import { Calculator, ArrowLeft, ArrowRight, RotateCcw, ExternalLink, Search, ScanLine, Maximize2, ChevronDown, Loader2 } from 'lucide-react';
import { captureBoardAsImage, ScanRegion } from '@/lib/boardCapture';
import { ScanSelectionOverlay } from '@/components/board/ScanSelectionOverlay';
import { streamFromEdgeFunction } from '@/lib/streamChat';
import { toast } from 'sonner';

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
  const activeBoardId = useBoardStore(s => s.activeBoardId);
  const widget = widgets.find(w => w.id === widgetId);
  const currentUrl = (widget?.config?.url as string) || '';
  const currentTitle = (widget?.config?.title as string) || '';

  const [history, setHistory] = useState<string[]>(currentUrl ? [currentUrl] : []);
  const [historyIdx, setHistoryIdx] = useState(currentUrl ? 0 : -1);
  const [searchInput, setSearchInput] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [showScanMenu, setShowScanMenu] = useState(false);
  const [showRegionSelector, setShowRegionSelector] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const scanMenuRef = useRef<HTMLDivElement>(null);

  const canBack = historyIdx > 0;
  const canFwd = historyIdx < history.length - 1;

  // Close scan menu on outside click
  useEffect(() => {
    if (!showScanMenu) return;
    const handle = (e: MouseEvent) => {
      if (scanMenuRef.current && !scanMenuRef.current.contains(e.target as Node)) {
        setShowScanMenu(false);
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [showScanMenu]);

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
    setScanResult(null);
  }, [searchInput, navigateTo]);

  // Scan board → AI recognizes math → send to Symbolab
  const doScan = useCallback(async (region?: ScanRegion) => {
    if (!activeBoardId) {
      toast.error('Board topilmadi');
      return;
    }
    if (isScanning) return;
    
    setIsScanning(true);
    setShowScanMenu(false);
    console.log('[Symbolab] Starting scan, boardId:', activeBoardId);
    
    try {
      const imageData = await captureBoardAsImage(activeBoardId, region);
      console.log('[Symbolab] Capture result:', imageData ? `${imageData.length} chars` : 'null');
      
      if (!imageData) {
        toast.error(region ? 'Tanlangan joyda hech narsa yo\'q!' : 'Doska bo\'sh — avval yozing!');
        setIsScanning(false);
        return;
      }

      toast.info('Skanlanmoqda...');
      let recognized = '';
      
      await streamFromEdgeFunction({
        functionName: 'ai-tutor',
        body: {
          messages: [{
            role: 'user',
            content: 'Look at this board image. Extract ONLY the math expression or equation written on the board. Return ONLY the raw math expression in plain text format that can be typed into a calculator. Examples of correct output: "x^2+5x+6=0", "integral of sin(x)", "derivative of x^3+2x", "2x+3=7". Do NOT include any explanation, commentary, LaTeX formatting, or markdown. Just the bare math expression, nothing else.',
            image_data: imageData,
          }],
        },
        onDelta: (chunk: string) => { 
          recognized += chunk;
        },
        onDone: () => {
          console.log('[Symbolab] AI raw response:', recognized);
          
          // Clean up
          let clean = recognized
            .replace(/```[^`]*```/gs, '')
            .replace(/\*\*/g, '')
            .replace(/`/g, '')
            .replace(/\\\[|\\\]|\\\(|\\\)/g, '')
            .replace(/\\boxed\{([^}]*)\}/g, '$1')
            .replace(/^#+\s*/gm, '')
            .trim();
          
          const lines = clean.split('\n').map(l => l.trim()).filter(l => l.length > 0);
          clean = lines[0] || '';
          
          console.log('[Symbolab] Cleaned expression:', clean);
          
          if (clean && clean.length > 0 && clean.length < 300) {
            setScanResult(clean);
            const symbolabUrl = `https://www.symbolab.com/solver/step-by-step/${encodeURIComponent(clean)}`;
            setHistory(prev => {
              const newHist = [...prev, symbolabUrl];
              setHistoryIdx(newHist.length - 1);
              return newHist;
            });
            updateWidget(widgetId, { config: { url: symbolabUrl, title: `Scan: ${clean.slice(0, 40)}` } });
            toast.success(`Topildi: ${clean}`);
          } else {
            toast.error('Matematik ifoda topilmadi. Aniqroq yozing.');
          }
          setIsScanning(false);
        },
        onError: (err: string) => {
          console.error('[Symbolab] AI error:', err);
          toast.error(`Scan xatolik: ${err}`);
          setIsScanning(false);
        },
      });
    } catch (e) {
      console.error('[Symbolab] Scan error:', e);
      toast.error('Scan amalga oshmadi');
      setIsScanning(false);
    }
  }, [activeBoardId, isScanning, widgetId, updateWidget]);

  const handleScanAll = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setShowScanMenu(false);
    doScan();
  }, [doScan]);

  const handleScanRegion = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setShowScanMenu(false);
    setShowRegionSelector(true);
  }, []);

  const handleRegionSelected = useCallback((region: ScanRegion) => {
    setShowRegionSelector(false);
    doScan(region);
  }, [doScan]);

  const handleRegionCancel = useCallback(() => {
    setShowRegionSelector(false);
  }, []);

  const toggleScanMenu = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setShowScanMenu(v => !v);
  }, []);

  // Scan dropdown menu (rendered inline, not as sub-component)
  const scanDropdown = showScanMenu ? (
    <div className="absolute z-[200] bg-background border border-border rounded-lg shadow-xl min-w-[180px] py-1"
      style={{ bottom: '100%', left: 0, marginBottom: 4 }}
      onMouseDown={e => e.stopPropagation()}
    >
      <button onClick={handleScanAll}
        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent/50 transition-colors text-left">
        <ScanLine className="h-3.5 w-3.5 text-primary" />
        <div>
          <div className="text-xs font-bold">Butun doska</div>
          <div className="text-[10px] text-muted-foreground">Barcha yozuvlarni skanla</div>
        </div>
      </button>
      <button onClick={handleScanRegion}
        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent/50 transition-colors text-left">
        <Maximize2 className="h-3.5 w-3.5 text-primary" />
        <div>
          <div className="text-xs font-bold">Joy tanlash</div>
          <div className="text-[10px] text-muted-foreground">Faqat tanlangan joyni skanla</div>
        </div>
      </button>
    </div>
  ) : null;

  // Embedded view
  if (currentUrl) {
    return (
      <>
        {showRegionSelector && createPortal(
          <ScanSelectionOverlay onRegionSelected={handleRegionSelected} onCancel={handleRegionCancel} />,
          document.body
        )}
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
              <RotateCcw className="h-3 w-3" />
            </button>

            <div className="flex-1 flex items-center bg-background/80 border border-foreground/10 rounded px-2 py-0.5 gap-1 mx-1 min-w-0">
              <Calculator className="h-3 w-3 text-primary shrink-0" />
              <span className="text-[10px] text-muted-foreground truncate">{currentTitle || 'Symbolab'}</span>
            </div>

            {/* Compact scan button in toolbar */}
            <div className="relative" ref={scanMenuRef} onMouseDown={e => e.stopPropagation()}>
              <button
                onClick={toggleScanMenu}
                disabled={isScanning}
                className="p-1 rounded hover:bg-accent text-muted-foreground transition-all disabled:opacity-50"
              >
                {isScanning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ScanLine className="h-3.5 w-3.5" />}
              </button>
              {showScanMenu && (
                <div className="absolute z-[200] bg-background border border-border rounded-lg shadow-xl min-w-[180px] py-1"
                  style={{ top: '100%', right: 0, marginTop: 4 }}
                  onMouseDown={e => e.stopPropagation()}
                >
                  <button onClick={handleScanAll}
                    className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent/50 transition-colors text-left">
                    <ScanLine className="h-3.5 w-3.5 text-primary" />
                    <div>
                      <div className="text-xs font-bold">Butun doska</div>
                      <div className="text-[10px] text-muted-foreground">Barcha yozuvlarni skanla</div>
                    </div>
                  </button>
                  <button onClick={handleScanRegion}
                    className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent/50 transition-colors text-left">
                    <Maximize2 className="h-3.5 w-3.5 text-primary" />
                    <div>
                      <div className="text-xs font-bold">Joy tanlash</div>
                      <div className="text-[10px] text-muted-foreground">Faqat tanlangan joyni skanla</div>
                    </div>
                  </button>
                </div>
              )}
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
                <Search className="h-3 w-3 text-muted-foreground" />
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
      </>
    );
  }

  // Landing screen
  return (
    <>
      {showRegionSelector && createPortal(
        <ScanSelectionOverlay onRegionSelected={handleRegionSelected} onCancel={handleRegionCancel} />,
        document.body
      )}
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

        {/* Search */}
        <div className="px-4 pb-2 shrink-0">
          <div className="flex items-center border border-foreground/15 rounded-lg overflow-hidden bg-accent/10 hover:shadow transition-shadow">
            <Search className="h-4 w-4 text-muted-foreground ml-3 shrink-0" />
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

        {/* Scan button - full width */}
        <div className="px-4 pb-3 shrink-0" onMouseDown={e => e.stopPropagation()}>
          <div className="relative" ref={scanMenuRef}>
            <button
              onClick={toggleScanMenu}
              disabled={isScanning}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-accent/50 hover:bg-accent text-foreground rounded-lg border border-foreground/10 transition-all disabled:opacity-50"
            >
              {isScanning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ScanLine className="h-4 w-4" />
              )}
              <span className="text-xs font-bold">{isScanning ? 'Skanlanmoqda...' : '📷 Doskani skanla'}</span>
              {!isScanning && <ChevronDown className="h-3 w-3 text-muted-foreground" />}
            </button>
            {scanDropdown}
          </div>
          {scanResult && (
            <div className="mt-1.5 text-[10px] text-muted-foreground bg-accent/20 rounded px-2 py-1">
              Oxirgi scan: <span className="font-mono font-bold text-foreground">{scanResult}</span>
            </div>
          )}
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
            <ExternalLink className="h-2.5 w-2.5" />
            Symbolab.com da ochish
          </a>
        </div>
      </div>
    </>
  );
}
