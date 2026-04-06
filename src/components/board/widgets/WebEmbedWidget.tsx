import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { Globe, ExternalLink, ShieldCheck, ShieldX } from 'lucide-react';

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
  // AI Chatbots
  { domain: 'chatgpt.com', label: 'ChatGPT', placeholder: 'https://chatgpt.com/' },
  { domain: 'chat.openai.com', label: 'ChatGPT', placeholder: 'https://chat.openai.com/' },
  { domain: 'claude.ai', label: 'Claude', placeholder: 'https://claude.ai/' },
  { domain: 'grok.com', label: 'Grok', placeholder: 'https://grok.com/' },
  { domain: 'x.com', label: 'Grok (X)', placeholder: 'https://x.com/i/grok' },
  { domain: 'gemini.google.com', label: 'Gemini', placeholder: 'https://gemini.google.com/' },
  { domain: 'bard.google.com', label: 'Gemini', placeholder: 'https://bard.google.com/' },
  { domain: 'copilot.microsoft.com', label: 'Copilot', placeholder: 'https://copilot.microsoft.com/' },
  { domain: 'perplexity.ai', label: 'Perplexity', placeholder: 'https://www.perplexity.ai/' },
  { domain: 'deepseek.com', label: 'DeepSeek', placeholder: 'https://chat.deepseek.com/' },
  { domain: 'poe.com', label: 'Poe', placeholder: 'https://poe.com/' },
  { domain: 'huggingface.co', label: 'HuggingChat', placeholder: 'https://huggingface.co/chat/' },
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

// Deduplicate presets by label for the UI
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

  const applyUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setError('URL kiriting');
      return;
    }
    if (!isValidUrl(trimmed)) {
      setError("Noto'g'ri URL formati");
      return;
    }
    if (!isDomainAllowed(trimmed)) {
      setError("Bu domen ruxsat etilmagan. Faqat xavfsiz ta'lim saytlaridan embed qilish mumkin.");
      return;
    }
    setError('');
    const label = getMatchedDomain(trimmed) || new URL(trimmed).hostname;
    updateWidget(widgetId, {
      config: { ...widget?.config, embedUrl: trimmed, title: label },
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
          <ShieldCheck className="h-3.5 w-3.5 text-green-500 shrink-0" />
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
        Faqat ruxsat etilgan xavfsiz saytlardan embed qiling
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
        {error && (
          <div className="flex items-start gap-1.5">
            <ShieldX className="h-3.5 w-3.5 text-destructive shrink-0 mt-0.5" />
            <p className="text-[11px] text-destructive">{error}</p>
          </div>
        )}
        <button
          onClick={applyUrl}
          className="w-full bg-primary text-primary-foreground py-2 text-sm font-bold hover:opacity-90 transition-opacity"
        >
          Embed qilish
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5 justify-center">
        {UNIQUE_PRESETS.map(p => (
          <button
            key={p.label}
            onClick={() => { setUrlInput(p.placeholder); setError(''); }}
            className="px-2 py-0.5 text-[10px] border border-border hover:border-foreground/40 text-muted-foreground hover:text-foreground transition-colors"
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
