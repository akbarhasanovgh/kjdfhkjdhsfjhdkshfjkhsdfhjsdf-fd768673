import { useState, useRef, useCallback } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { Globe, ExternalLink, ShieldCheck, ShieldX, ArrowLeft, ArrowRight, RotateCcw, Search } from 'lucide-react';

const ALLOWED_DOMAINS: { domain: string; label: string; placeholder: string }[] = [
  { domain: 'docs.google.com', label: 'Google Docs', placeholder: 'https://docs.google.com/document/d/...' },
  { domain: 'sheets.google.com', label: 'Google Sheets', placeholder: 'https://docs.google.com/spreadsheets/d/...' },
  { domain: 'drive.google.com', label: 'Google Drive', placeholder: 'https://drive.google.com/file/d/...' },
  { domain: 'slides.google.com', label: 'Google Slides', placeholder: 'https://docs.google.com/presentation/d/...' },
  { domain: 'canva.com', label: 'Canva', placeholder: 'https://www.canva.com/design/...' },
  { domain: 'notion.site', label: 'Notion', placeholder: 'https://notion.site/...' },
  { domain: 'notion.so', label: 'Notion', placeholder: 'https://www.notion.so/...' },
  { domain: 'figma.com', label: 'Figma', placeholder: 'https://www.figma.com/file/...' },
  { domain: 'youtube.com', label: 'YouTube', placeholder: 'https://www.youtube.com/embed/...' },
  { domain: 'youtu.be', label: 'YouTube', placeholder: 'https://youtu.be/...' },
  { domain: 'wikipedia.org', label: 'Wikipedia', placeholder: 'https://en.wikipedia.org/wiki/...' },
  { domain: 'khanacademy.org', label: 'Khan Academy', placeholder: 'https://www.khanacademy.org/...' },
  { domain: 'geogebra.org', label: 'GeoGebra', placeholder: 'https://www.geogebra.org/...' },
  { domain: 'desmos.com', label: 'Desmos', placeholder: 'https://www.desmos.com/calculator/...' },
  { domain: 'quizlet.com', label: 'Quizlet', placeholder: 'https://quizlet.com/...' },
  { domain: 'codepen.io', label: 'CodePen', placeholder: 'https://codepen.io/...' },
  { domain: 'scratch.mit.edu', label: 'Scratch', placeholder: 'https://scratch.mit.edu/projects/...' },
  { domain: 'phet.colorado.edu', label: 'PhET', placeholder: 'https://phet.colorado.edu/...' },
  { domain: 'perplexity.ai', label: 'Perplexity', placeholder: 'https://www.perplexity.ai/' },
  { domain: 'symbolab.com', label: 'Symbolab', placeholder: 'https://www.symbolab.com/' },
  // Google Search
  { domain: 'google.com', label: 'Google', placeholder: 'https://www.google.com/search?igu=1&q=...' },
  { domain: 'google.co.uz', label: 'Google UZ', placeholder: 'https://www.google.co.uz/search?igu=1&q=...' },
];

function isValidUrl(str: string): boolean {
  try {
    const url = new URL(str);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function isDomainAllowed(urlStr: string): boolean {
  try {
    const hostname = new URL(urlStr).hostname.toLowerCase();
    return ALLOWED_DOMAINS.some(d => hostname === d.domain || hostname.endsWith('.' + d.domain));
  } catch {
    return false;
  }
}

function getMatchedDomain(urlStr: string): string | null {
  try {
    const hostname = new URL(urlStr).hostname.toLowerCase();
    const match = ALLOWED_DOMAINS.find(d => hostname === d.domain || hostname.endsWith('.' + d.domain));
    return match?.label || null;
  } catch {
    return null;
  }
}

function buildGoogleSearchUrl(query: string): string {
  return `https://www.google.com/search?igu=1&q=${encodeURIComponent(query)}`;
}

const UNIQUE_PRESETS = ALLOWED_DOMAINS.filter(
  (d, i, arr) => arr.findIndex(x => x.label === d.label) === i
);

export function WebEmbedWidget({ widgetId }: { widgetId: string }) {
  const widgets = useBoardStore(s => s.widgets);
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widget = widgets.find(w => w.id === widgetId);
  const savedUrl = (widget?.config?.embedUrl as string) || '';
  const savedTitle = (widget?.config?.title as string) || '';

  const [urlInput, setUrlInput] = useState(savedUrl);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Navigation history
  const [history, setHistory] = useState<string[]>(savedUrl ? [savedUrl] : []);
  const [historyIndex, setHistoryIndex] = useState(savedUrl ? 0 : -1);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const currentUrl = historyIndex >= 0 ? history[historyIndex] : savedUrl;
  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < history.length - 1;

  const navigateTo = useCallback((url: string, title?: string) => {
    const newHistory = [...history.slice(0, historyIndex + 1), url];
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    updateWidget(widgetId, {
      config: { ...widget?.config, embedUrl: url, title: title || getMatchedDomain(url) || new URL(url).hostname },
    });
  }, [history, historyIndex, widget, widgetId, updateWidget]);

  const goBack = useCallback(() => {
    if (!canGoBack) return;
    const newIndex = historyIndex - 1;
    setHistoryIndex(newIndex);
    const url = history[newIndex];
    updateWidget(widgetId, {
      config: { ...widget?.config, embedUrl: url, title: getMatchedDomain(url) || '' },
    });
  }, [canGoBack, history, historyIndex, widget, widgetId, updateWidget]);

  const goForward = useCallback(() => {
    if (!canGoForward) return;
    const newIndex = historyIndex + 1;
    setHistoryIndex(newIndex);
    const url = history[newIndex];
    updateWidget(widgetId, {
      config: { ...widget?.config, embedUrl: url, title: getMatchedDomain(url) || '' },
    });
  }, [canGoForward, history, historyIndex, widget, widgetId, updateWidget]);

  const reload = useCallback(() => {
    if (iframeRef.current) {
      iframeRef.current.src = iframeRef.current.src;
    }
  }, []);

  const applyUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) { setError('URL kiriting'); return; }
    if (!isValidUrl(trimmed)) { setError("Noto'g'ri URL formati"); return; }
    if (!isDomainAllowed(trimmed)) {
      setError("Bu domen ruxsat etilmagan. Faqat xavfsiz ta'lim saytlaridan embed qilish mumkin.");
      return;
    }
    setError('');
    const label = getMatchedDomain(trimmed) || new URL(trimmed).hostname;
    navigateTo(trimmed, label);
  };

  const handleGoogleSearch = () => {
    const q = searchQuery.trim();
    if (!q) return;
    const url = buildGoogleSearchUrl(q);
    navigateTo(url, `Google: ${q}`);
    setSearchQuery('');
  };

  const clearUrl = () => {
    setUrlInput('');
    setError('');
    setHistory([]);
    setHistoryIndex(-1);
    updateWidget(widgetId, { config: { ...widget?.config, embedUrl: '', title: '' } });
  };

  if (savedUrl) {
    return (
      <div className="flex flex-col h-full bg-background text-foreground">
        {/* Browser-like toolbar */}
        <div className="flex items-center gap-1 px-1.5 py-1 border-b border-border shrink-0 bg-accent/10">
          {/* Nav buttons */}
          <button
            onClick={goBack}
            disabled={!canGoBack}
            className={`p-1 rounded transition-colors ${canGoBack ? 'hover:bg-accent text-foreground' : 'text-muted-foreground/30 cursor-not-allowed'}`}
            title="Orqaga"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={goForward}
            disabled={!canGoForward}
            className={`p-1 rounded transition-colors ${canGoForward ? 'hover:bg-accent text-foreground' : 'text-muted-foreground/30 cursor-not-allowed'}`}
            title="Oldinga"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button onClick={reload} className="p-1 rounded hover:bg-accent text-muted-foreground transition-colors" title="Qayta yuklash">
            <RotateCcw className="h-3 w-3" />
          </button>

          {/* URL / Search bar */}
          <div className="flex-1 flex items-center bg-background/80 border border-foreground/10 rounded px-2 py-0.5 gap-1 mx-1">
            <ShieldCheck className="h-3 w-3 text-green-500 shrink-0" />
            <span className="text-[10px] text-muted-foreground truncate flex-1">{savedTitle || currentUrl}</span>
          </div>

          {/* Google search inline */}
          <div className="flex items-center bg-background/80 border border-foreground/10 rounded overflow-hidden">
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleGoogleSearch()}
              placeholder="Google qidirish..."
              className="h-6 w-28 px-1.5 text-[10px] bg-transparent border-none focus:outline-none"
            />
            <button
              onClick={handleGoogleSearch}
              className="h-6 w-6 flex items-center justify-center hover:bg-accent transition-colors"
            >
              <Search className="h-3 w-3 text-muted-foreground" />
            </button>
          </div>

          <a href={currentUrl} target="_blank" rel="noopener noreferrer" className="p-1 hover:bg-accent rounded transition-colors shrink-0">
            <ExternalLink className="h-3 w-3" />
          </a>
          <button onClick={clearUrl} className="text-[10px] font-bold text-destructive hover:underline shrink-0 px-1">
            ✕
          </button>
        </div>
        <div className="flex-1 min-h-0">
          <iframe
            ref={iframeRef}
            src={currentUrl}
            className="w-full h-full border-0"
            allow="fullscreen"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            title={savedTitle || 'Web Embed'}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background text-foreground items-center justify-center p-6">
      <Globe className="h-10 w-10 text-muted-foreground/40 mb-4" />
      <h3 className="font-bold text-sm mb-1">Web Embed</h3>
      <p className="text-[11px] text-muted-foreground mb-4 text-center">
        Sayt embed qiling yoki Google'da qidiring
      </p>

      {/* Google Search box */}
      <div className="w-full max-w-sm mb-3">
        <div className="flex items-center border border-foreground/15 rounded-full overflow-hidden bg-accent/10 hover:shadow transition-shadow">
          <Search className="h-4 w-4 text-muted-foreground ml-3 shrink-0" />
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleGoogleSearch()}
            placeholder="Google'da qidiring..."
            className="flex-1 bg-transparent px-2 py-2 text-sm border-none focus:outline-none"
          />
          <button
            onClick={handleGoogleSearch}
            className="px-4 py-2 bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity"
          >
            Qidirish
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 w-full max-w-sm mb-2">
        <div className="flex-1 h-px bg-foreground/10" />
        <span className="text-[10px] text-muted-foreground">yoki URL kiriting</span>
        <div className="flex-1 h-px bg-foreground/10" />
      </div>

      <div className="w-full max-w-sm space-y-2">
        <input
          value={urlInput}
          onChange={e => { setUrlInput(e.target.value); setError(''); }}
          placeholder="https://..."
          maxLength={2048}
          className="w-full bg-secondary/50 border border-border px-3 py-2 text-sm focus:outline-none focus:border-primary rounded"
          onKeyDown={e => e.key === 'Enter' && applyUrl()}
        />
        {error && (
          <div className="flex items-start gap-1.5">
            <ShieldX className="h-3.5 w-3.5 text-destructive shrink-0 mt-0.5" />
            <p className="text-[11px] text-destructive">{error}</p>
          </div>
        )}
        <button
          onClick={applyUrl}
          className="w-full bg-primary text-primary-foreground py-2 text-sm font-bold hover:opacity-90 transition-opacity rounded"
        >
          Embed qilish
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5 justify-center">
        {UNIQUE_PRESETS.map(p => (
          <button
            key={p.label}
            onClick={() => {
              if (p.label === 'Google') {
                // Focus search input
                setSearchQuery('');
              } else {
                setUrlInput(p.placeholder);
                setError('');
              }
            }}
            className="px-2 py-0.5 text-[10px] border border-border rounded hover:border-foreground/40 text-muted-foreground hover:text-foreground transition-colors"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="mt-4 px-3 py-2 bg-muted/50 rounded text-[10px] text-muted-foreground text-center max-w-sm">
        <ShieldCheck className="h-3 w-3 inline mr-1 text-green-500" />
        Xavfsizlik sababli faqat tasdiqlangan ta'lim saytlari ruxsat etilgan
      </div>
    </div>
  );
}
