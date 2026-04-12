import { useBoardStore } from '@/stores/boardStore';
import { useState, useCallback, useRef, useEffect } from 'react';

import { supabase } from '@/integrations/supabase/client';
import { ArrowSquareOut, CaretLeft, CaretRight, File, FileArrowUp, FileText, MagnifyingGlassMinus, MagnifyingGlassPlus, ProjectorScreen } from "@phosphor-icons/react";
// Dynamic import to avoid bundling 4.4MB pdfjs-dist in main chunk
let pdfjsLib: typeof import('pdfjs-dist') | null = null;
const getPdfjs = async () => {
  if (!pdfjsLib) {
    pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
  }
  return pdfjsLib;
};

type DocType = 'pdf' | 'pptx' | 'docx' | 'ppt' | 'doc' | 'unknown';

const ACCEPT_TYPES = '.pdf,.pptx,.ppt,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword';

function detectDocType(filename: string): DocType {
  const ext = filename.split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return 'pdf';
  if (ext === 'pptx' || ext === 'ppt') return 'pptx';
  if (ext === 'docx' || ext === 'doc') return 'docx';
  return 'unknown';
}

function getDocIcon(docType: DocType) {
  switch (docType) {
    case 'pptx': case 'ppt': return ProjectorScreen;
    case 'docx': case 'doc': return FileText;
    default: return File;
  }
}

export function PdfViewerWidget({ widgetId }: { widgetId: string }) {
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const updateWidget = useBoardStore(s => s.updateWidget);
  const pdfData = (widget?.config?.pdfData as string) || '';
  const pdfName = (widget?.config?.pdfName as string) || '';
  const docType = (widget?.config?.docType as DocType) || 'pdf';
  const publicUrl = (widget?.config?.publicUrl as string) || '';
  const [uploading, setUploading] = useState(false);

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Enforce 20MB file size limit
    const MAX_FILE_SIZE = 20 * 1024 * 1024;
    if (file.size > MAX_FILE_SIZE) {
      alert('Fayl hajmi 20MB dan oshmasligi kerak');
      return;
    }

    const type = detectDocType(file.name);

    if (type === 'pdf') {
      // PDF: use local base64 rendering via pdf.js
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        updateWidget(widgetId, {
          config: { ...widget?.config, pdfData: base64, pdfName: file.name, docType: 'pdf', publicUrl: '' },
        });
      };
      reader.readAsDataURL(file);
    } else {
      // PPTX/DOCX: upload to storage, use Office Online viewer
      setUploading(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        const ext = file.name.split('.').pop();
        const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        
        const { error } = await supabase.storage
          .from('board-documents')
          .upload(path, file, { contentType: file.type, upsert: true });

        if (error) throw error;

        const { data: urlData } = supabase.storage
          .from('board-documents')
          .getPublicUrl(path);

        updateWidget(widgetId, {
          config: {
            ...widget?.config,
            pdfData: '',
            pdfName: file.name,
            docType: type,
            publicUrl: urlData.publicUrl,
            storagePath: path,
          },
        });
      } catch (err) {
        console.error('Upload error:', err);
      } finally {
        setUploading(false);
      }
    }
  }, [widgetId, widget?.config, updateWidget]);

  const handleUrlSubmit = useCallback((url: string) => {
    if (!url.trim()) return;
    const type = detectDocType(url);
    if (type === 'pdf') {
      updateWidget(widgetId, {
        config: { ...widget?.config, pdfData: url.trim(), pdfName: url.split('/').pop() || 'Document', docType: 'pdf', publicUrl: '' },
      });
    } else {
      // For PPTX/DOCX URLs, use Office viewer directly
      updateWidget(widgetId, {
        config: { ...widget?.config, pdfData: '', pdfName: url.split('/').pop() || 'Document', docType: type === 'unknown' ? 'docx' : type, publicUrl: url.trim() },
      });
    }
  }, [widgetId, widget?.config, updateWidget]);

  const handleClear = useCallback(async () => {
    // Clean up storage if applicable
    const storagePath = widget?.config?.storagePath as string;
    if (storagePath) {
      await supabase.storage.from('board-documents').remove([storagePath]);
    }
    updateWidget(widgetId, {
      config: { ...widget?.config, pdfData: '', pdfName: '', docType: 'pdf', publicUrl: '', storagePath: '' },
    });
  }, [widgetId, widget?.config, updateWidget]);

  if (!pdfData && !publicUrl) {
    return <EmptyState onFileSelect={handleFileSelect} onUrlSubmit={handleUrlSubmit} uploading={uploading} />;
  }

  const DocIcon = getDocIcon(docType);

  return (
    <div className="flex flex-col h-full w-full">
      <div className="flex items-center justify-between px-2 py-1 border-b border-foreground/10 shrink-0">
        <div className="flex items-center gap-1.5 truncate max-w-[70%]">
          <DocIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="text-[11px] font-bold text-foreground truncate">{pdfName}</span>
        </div>
        <button
          onClick={handleClear}
          className="text-[10px] text-muted-foreground hover:text-foreground px-1.5 py-0.5 hover:bg-secondary/50 transition-colors shrink-0"
        >
          Almashtirish
        </button>
      </div>
      {docType === 'pdf' && pdfData ? (
        <PdfRenderer pdfData={pdfData} />
      ) : publicUrl ? (
        <OfficeViewer url={publicUrl} />
      ) : null}
    </div>
  );
}

/** Renders PPTX/DOCX via Microsoft Office Online viewer */
function OfficeViewer({ url }: { url: string }) {
  const encodedUrl = encodeURIComponent(url);
  const viewerUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodedUrl}`;

  return (
    <div className="flex-1 min-h-0">
      <iframe
        src={viewerUrl}
        className="w-full h-full border-0"
        sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
        title="Document Viewer"
      />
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
        if (pdfData.startsWith('data:')) {
          const base64 = pdfData.split(',')[1];
          const binary = atob(base64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          src = bytes;
        }
        const pdfjs = await getPdfjs();
        const doc = await pdfjs.getDocument(src).promise;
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
      <div className="flex items-center justify-center gap-1 py-1 px-2 border-b border-foreground/10 shrink-0">
        <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1} className="h-6 w-6 flex items-center justify-center hover:bg-secondary/50 disabled:opacity-30 text-foreground transition-colors">
          <CaretLeft className="h-3.5 w-3.5" />
        </button>
        <span className="text-[11px] text-foreground font-bold min-w-[60px] text-center">{page} / {totalPages}</span>
        <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="h-6 w-6 flex items-center justify-center hover:bg-secondary/50 disabled:opacity-30 text-foreground transition-colors">
          <CaretRight className="h-3.5 w-3.5" />
        </button>
        <div className="w-px h-4 bg-foreground/10 mx-1" />
        <button onClick={() => setScale(s => Math.max(0.5, s - 0.25))} disabled={scale <= 0.5} className="h-6 w-6 flex items-center justify-center hover:bg-secondary/50 disabled:opacity-30 text-foreground transition-colors">
          <MagnifyingGlassMinus className="h-3.5 w-3.5" />
        </button>
        <span className="text-[10px] text-muted-foreground min-w-[36px] text-center">{Math.round(scale * 100)}%</span>
        <button onClick={() => setScale(s => Math.min(3, s + 0.25))} disabled={scale >= 3} className="h-6 w-6 flex items-center justify-center hover:bg-secondary/50 disabled:opacity-30 text-foreground transition-colors">
          <MagnifyingGlassPlus className="h-3.5 w-3.5" />
        </button>
      </div>
      <div ref={containerRef} className="flex-1 min-h-0 overflow-auto flex justify-center bg-secondary/20 p-2">
        <canvas ref={canvasRef} className="shadow-sm" />
      </div>
    </div>
  );
}

function EmptyState({ onFileSelect, onUrlSubmit, uploading }: { onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void; onUrlSubmit: (url: string) => void; uploading: boolean }) {
  const [urlInput, setUrlInput] = useState('');
  const [mode, setMode] = useState<'pick' | 'url'>('pick');

  return (
    <div className="flex flex-col items-center justify-center h-full gap-3 p-4">
      {mode === 'pick' ? (
        <>
          <label className={`flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-foreground/20 hover:border-foreground/50 cursor-pointer transition-all w-full ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
            <FileArrowUp className="h-8 w-8 text-muted-foreground" />
            <span className="text-xs font-bold text-foreground">
              {uploading ? 'Yuklanmoqda...' : 'Hujjat tanlang'}
            </span>
            <span className="text-[10px] text-muted-foreground text-center">PDF, PowerPoint (PPTX), Word (DOCX)</span>
            <input type="file" accept={ACCEPT_TYPES} onChange={onFileSelect} className="hidden" disabled={uploading} />
          </label>
          <div className="flex items-center gap-2 w-full">
            <div className="flex-1 h-px bg-foreground/10" />
            <span className="text-[10px] text-muted-foreground">yoki</span>
            <div className="flex-1 h-px bg-foreground/10" />
          </div>
          <button onClick={() => setMode('url')} className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">
            <ArrowSquareOut className="h-3 w-3" />
            URL orqali ochish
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
            <p className="text-[10px] text-muted-foreground">PDF, PPTX, DOCX URL manzilini kiriting</p>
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
