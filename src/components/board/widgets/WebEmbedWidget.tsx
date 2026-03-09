import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { Globe, ExternalLink } from 'lucide-react';

const PRESETS: { label: string; placeholder: string }[] = [
  { label: 'Google Docs', placeholder: 'https://docs.google.com/document/d/...' },
  { label: 'Google Sheets', placeholder: 'https://docs.google.com/spreadsheets/d/...' },
  { label: 'Canva', placeholder: 'https://www.canva.com/design/...' },
  { label: 'Notion', placeholder: 'https://notion.site/...' },
  { label: 'Figma', placeholder: 'https://www.figma.com/file/...' },
];

function isValidUrl(str: string): boolean {
  try {
    const url = new URL(str);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export function WebEmbedWidget({ widgetId }: { widgetId: string }) {
  const widgets = useBoardStore(s => s.widgets);
  const updateWidget = useBoardStore(s => s.updateWidget);
  const widget = widgets.find(w => w.id === widgetId);
  const savedUrl = (widget?.config?.embedUrl as string) || '';
  const savedTitle = (widget?.config?.title as string) || '';

  const [urlInput, setUrlInput] = useState(savedUrl);
  const [error, setError] = useState('');

  const applyUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setError('URL kiriting');
      return;
    }
    if (!isValidUrl(trimmed)) {
      setError('Noto\'g\'ri URL formati');
      return;
    }
    setError('');
    updateWidget(widgetId, {
      config: { ...widget?.config, embedUrl: trimmed, title: new URL(trimmed).hostname },
    });
  };

  const clearUrl = () => {
    setUrlInput('');
    setError('');
    updateWidget(widgetId, { config: { ...widget?.config, embedUrl: '', title: '' } });
  };

  if (savedUrl) {
    return (
      <div className="flex flex-col h-full bg-background text-foreground">
        <div className="flex items-center gap-2 px-2 py-1.5 border-b border-border shrink-0">
          <Globe className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="text-[11px] text-muted-foreground truncate flex-1">{savedTitle || savedUrl}</span>
          <a
            href={savedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1 hover:bg-secondary transition-colors shrink-0"
          >
            <ExternalLink className="h-3 w-3" />
          </a>
          <button
            onClick={clearUrl}
            className="text-[10px] font-bold text-destructive hover:underline shrink-0"
          >
            O'zgartirish
          </button>
        </div>
        <div className="flex-1 min-h-0">
          <iframe
            src={savedUrl}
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
        Istalgan veb-sahifani embed qiling
      </p>

      <div className="w-full max-w-sm space-y-2">
        <input
          value={urlInput}
          onChange={e => { setUrlInput(e.target.value); setError(''); }}
          placeholder="https://..."
          maxLength={2048}
          className="w-full bg-secondary/50 border border-border px-3 py-2 text-sm focus:outline-none focus:border-primary"
          onKeyDown={e => e.key === 'Enter' && applyUrl()}
        />
        {error && <p className="text-[11px] text-destructive">{error}</p>}
        <button
          onClick={applyUrl}
          className="w-full bg-primary text-primary-foreground py-2 text-sm font-bold hover:opacity-90 transition-opacity"
        >
          Embed qilish
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5 justify-center">
        {PRESETS.map(p => (
          <button
            key={p.label}
            onClick={() => { setUrlInput(p.placeholder); setError(''); }}
            className="px-2 py-0.5 text-[10px] border border-border hover:border-foreground/40 text-muted-foreground hover:text-foreground transition-colors"
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}
