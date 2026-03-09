import { useBoardStore } from '@/stores/boardStore';
import { useState, useCallback, useRef, useEffect } from 'react';
import { FileUp, ExternalLink, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';

// Set worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

export function PdfViewerWidget({ widgetId }: { widgetId: string }) {
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const updateWidget = useBoardStore(s => s.updateWidget);
  const pdfData = (widget?.config?.pdfData as string) || '';
  const pdfName = (widget?.config?.pdfName as string) || '';

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.type !== 'application/pdf') return;
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      updateWidget(widgetId, {
        config: { ...widget?.config, pdfData: base64, pdfName: file.name },
      });
    };
    reader.readAsDataURL(file);
  }, [widgetId, widget?.config, updateWidget]);

  const handleUrlSubmit = useCallback((url: string) => {
    if (!url.trim()) return;
    updateWidget(widgetId, {
      config: { ...widget?.config, pdfData: url.trim(), pdfName: url.split('/').pop() || 'PDF' },
    });
  }, [widgetId, widget?.config, updateWidget]);

  if (!pdfData) {
    return <EmptyState onFileSelect={handleFileSelect} onUrlSubmit={handleUrlSubmit} />;
  }

  return (
    <div className="flex flex-col h-full w-full">
      <div className="flex items-center justify-between px-2 py-1 border-b border-foreground/10 shrink-0">
        <span className="text-[11px] font-bold text-foreground truncate max-w-[60%]">{pdfName}</span>
        <button
          onClick={() => updateWidget(widgetId, { config: { ...widget?.config, pdfData: '', pdfName: '' } })}
          className="text-[10px] text-muted-foreground hover:text-foreground px-1.5 py-0.5 hover:bg-secondary/50 transition-colors"
        >
          Almashtirish
        </button>
      </div>
      <PdfRenderer pdfData={pdfData} />
    </div>
  );
}

function PdfRenderer({ pdfData }: { pdfData: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1);
  const pdfDocRef = useRef<any>(null);

  useEffect(() => {
    let cancelled = false;

    const loadPdf = async () => {
      try {
        let src: string | Uint8Array = pdfData;
        // If it's a data URL, convert to Uint8Array
        if (pdfData.startsWith('data:')) {
          const base64 = pdfData.split(',')[1];
          const binary = atob(base64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          src = bytes;
        }
        const doc = await pdfjsLib.getDocument(src).promise;
        if (cancelled) return;
        pdfDocRef.current = doc;
        setTotalPages(doc.numPages);
        setPage(1);
      } catch (err) {
        console.error('PDF load error:', err);
      }
    };

    loadPdf();
    return () => { cancelled = true; };
  }, [pdfData]);

  useEffect(() => {
    if (!pdfDocRef.current || !canvasRef.current || !containerRef.current) return;
    let cancelled = false;

    const renderPage = async () => {
      try {
        const pg = await pdfDocRef.current.getPage(page);
        if (cancelled) return;

        const containerWidth = containerRef.current!.clientWidth;
        const unscaledViewport = pg.getViewport({ scale: 1 });
        const fitScale = containerWidth / unscaledViewport.width;
        const finalScale = fitScale * scale;
        const viewport = pg.getViewport({ scale: finalScale });

        const canvas = canvasRef.current!;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;

        const ctx = canvas.getContext('2d')!;
        await pg.render({ canvasContext: ctx, viewport }).promise;
      } catch (err) {
        console.error('PDF render error:', err);
      }
    };

    renderPage();
    return () => { cancelled = true; };
  }, [page, scale, totalPages]);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Controls */}
      <div className="flex items-center justify-center gap-1 py-1 px-2 border-b border-foreground/10 shrink-0">
        <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1} className="h-6 w-6 flex items-center justify-center hover:bg-secondary/50 disabled:opacity-30 text-foreground transition-colors">
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <span className="text-[11px] text-foreground font-bold min-w-[60px] text-center">{page} / {totalPages}</span>
        <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="h-6 w-6 flex items-center justify-center hover:bg-secondary/50 disabled:opacity-30 text-foreground transition-colors">
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <div className="w-px h-4 bg-foreground/10 mx-1" />
        <button onClick={() => setScale(s => Math.max(0.5, s - 0.25))} disabled={scale <= 0.5} className="h-6 w-6 flex items-center justify-center hover:bg-secondary/50 disabled:opacity-30 text-foreground transition-colors">
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <span className="text-[10px] text-muted-foreground min-w-[36px] text-center">{Math.round(scale * 100)}%</span>
        <button onClick={() => setScale(s => Math.min(3, s + 0.25))} disabled={scale >= 3} className="h-6 w-6 flex items-center justify-center hover:bg-secondary/50 disabled:opacity-30 text-foreground transition-colors">
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
      </div>
      {/* Canvas */}
      <div ref={containerRef} className="flex-1 min-h-0 overflow-auto flex justify-center bg-secondary/20 p-2">
        <canvas ref={canvasRef} className="shadow-sm" />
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
