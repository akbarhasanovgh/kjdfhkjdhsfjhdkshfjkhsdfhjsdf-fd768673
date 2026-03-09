import { useBoardStore } from '@/stores/boardStore';
import { useState, useCallback } from 'react';
import { FileUp, ExternalLink, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';

export function PdfViewerWidget({ widgetId }: { widgetId: string }) {
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const updateWidget = useBoardStore(s => s.updateWidget);
  const pdfUrl = (widget?.config?.pdfUrl as string) || '';
  const pdfName = (widget?.config?.pdfName as string) || '';

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.type !== 'application/pdf') return;
    const url = URL.createObjectURL(file);
    updateWidget(widgetId, {
      config: { ...widget?.config, pdfUrl: url, pdfName: file.name },
    });
  }, [widgetId, widget?.config, updateWidget]);

  const handleUrlSubmit = useCallback((url: string) => {
    if (!url.trim()) return;
    updateWidget(widgetId, {
      config: { ...widget?.config, pdfUrl: url.trim(), pdfName: url.split('/').pop() || 'PDF' },
    });
  }, [widgetId, widget?.config, updateWidget]);

  if (!pdfUrl) {
    return <EmptyState onFileSelect={handleFileSelect} onUrlSubmit={handleUrlSubmit} />;
  }

  return (
    <div className="flex flex-col h-full w-full">
      <div className="flex items-center justify-between px-2 py-1 border-b border-foreground/10 shrink-0">
        <span className="text-[11px] font-bold text-foreground truncate max-w-[60%]">{pdfName}</span>
        <div className="flex items-center gap-1">
          <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className="h-6 w-6 flex items-center justify-center hover:bg-secondary/50 text-muted-foreground hover:text-foreground transition-colors">
            <ExternalLink className="h-3 w-3" />
          </a>
          <button
            onClick={() => updateWidget(widgetId, { config: { ...widget?.config, pdfUrl: '', pdfName: '' } })}
            className="text-[10px] text-muted-foreground hover:text-foreground px-1.5 py-0.5 hover:bg-secondary/50 transition-colors"
          >
            Almashtirish
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0">
        <embed
          src={`${pdfUrl}#toolbar=1&navpanes=0`}
          type="application/pdf"
          className="w-full h-full"
        />
      </div>
    </div>
  );
}

function EmptyState({ onFileSelect, onUrlSubmit }: { onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void; onUrlSubmit: (url: string) => void }) {
  const [urlInput, setUrlInput] = useState('');
  const [mode, setMode] = useState<'pick' | 'url'>('pick');

  return (
    <div className="flex flex-col items-center justify-center h-full gap-3 p-4">
      {mode === 'pick' ? (
        <>
          <label className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-foreground/20 hover:border-foreground/50 cursor-pointer transition-all w-full">
            <FileUp className="h-8 w-8 text-muted-foreground" />
            <span className="text-xs font-bold text-foreground">PDF faylni tanlang</span>
            <span className="text-[10px] text-muted-foreground">Kompyuterdan yuklash</span>
            <input type="file" accept=".pdf,application/pdf" onChange={onFileSelect} className="hidden" />
          </label>
          <button onClick={() => setMode('url')} className="text-[11px] text-muted-foreground hover:text-foreground underline transition-colors">
            yoki URL kiriting
          </button>
        </>
      ) : (
        <>
          <div className="w-full space-y-2">
            <input
              value={urlInput}
              onChange={e => setUrlInput(e.target.value)}
              placeholder="https://example.com/file.pdf"
              className="w-full text-xs px-3 py-2 bg-secondary/50 border border-foreground/20 focus:border-foreground focus:outline-none text-foreground placeholder:text-muted-foreground/50"
              onKeyDown={e => e.key === 'Enter' && onUrlSubmit(urlInput)}
            />
            <button
              onClick={() => onUrlSubmit(urlInput)}
              disabled={!urlInput.trim()}
              className="w-full text-xs font-bold py-2 bg-foreground text-background hover:bg-foreground/80 disabled:opacity-40 transition-all"
            >
              Ochish
            </button>
          </div>
          <button onClick={() => setMode('pick')} className="text-[11px] text-muted-foreground hover:text-foreground underline transition-colors">
            orqaga
          </button>
        </>
      )}
    </div>
  );
}
