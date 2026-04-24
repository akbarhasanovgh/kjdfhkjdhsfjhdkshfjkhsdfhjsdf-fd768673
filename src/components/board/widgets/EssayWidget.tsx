import { useState, useRef, useEffect } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { supabase } from '@/integrations/supabase/client';
import { PenLine, Sparkles, Loader2, RotateCcw, Copy, Check, Hash } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export function EssayWidget({ widgetId }: { widgetId: string }) {
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const updateWidget = useBoardStore(s => s.updateWidget);

  const [essayText, setEssayText] = useState(widget?.config?.essayText || '');
  const [essayTitle, setEssayTitle] = useState(widget?.config?.essayTitle || '');
  const [analysis, setAnalysis] = useState(widget?.config?.analysis || '');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(!!widget?.config?.analysis);
  const [copied, setCopied] = useState(false);
  const analysisRef = useRef<HTMLDivElement>(null);

  // Persist text to widget config
  useEffect(() => {
    const t = setTimeout(() => {
      updateWidget(widgetId, { config: { ...widget?.config, essayText, essayTitle, analysis } });
    }, 800);
    return () => clearTimeout(t);
  }, [essayText, essayTitle, analysis]);

  const wordCount = essayText.trim() ? essayText.trim().split(/\s+/).length : 0;
  const charCount = essayText.length;
  const canAnalyze = wordCount >= 100 && !isAnalyzing;

  const handleAnalyze = async () => {
    if (wordCount < 100) {
      toast.error("Kamida 100 so'z yozing!");
      return;
    }

    setIsAnalyzing(true);
    setShowAnalysis(true);
    setAnalysis('');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Tizimga kiring");
        setIsAnalyzing(false);
        return;
      }

      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/essay-analyze`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ essayText, essayTitle: essayTitle || 'Untitled' }),
        }
      );

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: 'Xatolik yuz berdi' }));
        toast.error(err.error || 'Xatolik yuz berdi');
        setIsAnalyzing(false);
        return;
      }

      const reader = resp.body?.getReader();
      if (!reader) throw new Error('No stream');
      const decoder = new TextDecoder();
      let buf = '';
      let full = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });

        let idx: number;
        while ((idx = buf.indexOf('\n')) !== -1) {
          let line = buf.slice(0, idx);
          buf = buf.slice(idx + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (!line.startsWith('data: ')) continue;
          const json = line.slice(6).trim();
          if (json === '[DONE]') break;
          try {
            const parsed = JSON.parse(json);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              full += content;
              setAnalysis(full);
            }
          } catch {}
        }
      }

      setAnalysis(full);
      updateWidget(widgetId, { config: { ...widget?.config, essayText, essayTitle, analysis: full } });
    } catch (e) {
      console.error(e);
      toast.error("Tahlil qilishda xatolik");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setAnalysis('');
    setShowAnalysis(false);
    updateWidget(widgetId, { config: { ...widget?.config, analysis: '' } });
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(analysis);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-card/40 backdrop-blur-sm">
      {/* Header bar */}
      <div className="flex items-center justify-between px-3 h-9 border-b border-border/60 shrink-0 bg-background/40">
        <div className="flex items-center gap-1.5">
          <div className="w-5 h-5 rounded-md bg-amber-500/15 ring-1 ring-amber-500/30 flex items-center justify-center">
            <PenLine className="h-3 w-3 text-amber-500" strokeWidth={2.4} />
          </div>
          <span className="text-[11px] font-semibold tracking-tight text-foreground">
            Insho Tahlili
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Hash className="h-2.5 w-2.5" /> {wordCount}
          </span>
          <span className="opacity-50">·</span>
          <span>{charCount} belgi</span>
        </div>
      </div>

      {showAnalysis ? (
        /* Analysis view */
        <div className="flex flex-col flex-1 overflow-hidden">
          <div className="flex items-center justify-between px-3 h-8 border-b border-border/60 bg-violet-500/5 shrink-0">
            <span className="text-[11px] font-semibold text-violet-600 dark:text-violet-400 flex items-center gap-1.5">
              <Sparkles className="h-3 w-3" /> AI Tahlil
            </span>
            <div className="flex items-center gap-0.5">
              <button
                onClick={handleCopy}
                className="h-6 w-6 rounded-full hover:bg-secondary/80 text-muted-foreground flex items-center justify-center transition-colors"
                title="Nusxalash"
              >
                {copied ? (
                  <Check className="h-3 w-3 text-emerald-500" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
              <button
                onClick={handleReset}
                className="h-6 w-6 rounded-full hover:bg-secondary/80 text-muted-foreground flex items-center justify-center transition-colors"
                title="Qayta yozish"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
          </div>
          <div
            ref={analysisRef}
            className="flex-1 overflow-y-auto p-3 text-[12px] text-foreground/90 leading-relaxed whitespace-pre-wrap"
          >
            {analysis ||
              (isAnalyzing && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-500" />
                  Tahlil qilinmoqda…
                </div>
              ))}
            {analysis && isAnalyzing && (
              <span className="inline-block w-1 h-3 bg-violet-500 animate-pulse ml-0.5 align-middle rounded-sm" />
            )}
          </div>
        </div>
      ) : (
        /* Writing view */
        <div className="flex flex-col flex-1 overflow-hidden">
          <input
            type="text"
            value={essayTitle}
            onChange={e => setEssayTitle(e.target.value)}
            placeholder="Insho sarlavhasi…"
            className="px-3 py-2 text-[13px] font-semibold tracking-tight bg-transparent border-b border-border/40 focus:outline-none focus:border-amber-500/40 text-foreground placeholder:text-muted-foreground/50 transition-colors"
          />
          <textarea
            value={essayText}
            onChange={e => setEssayText(e.target.value)}
            placeholder={"Inshongizni shu yerga yozing…\n\nKamida 100 so'z yozing va AI tahlilini boshlang."}
            className="flex-1 resize-none bg-transparent px-3 py-2.5 text-[12.5px] text-foreground/90 focus:outline-none placeholder:text-muted-foreground/50 leading-relaxed"
          />
          <div className="px-2.5 py-2 border-t border-border/60 shrink-0">
            <button
              onClick={handleAnalyze}
              disabled={!canAnalyze}
              className={cn(
                "w-full flex items-center justify-center gap-1.5 h-8 rounded-full text-[11px] font-semibold transition-all",
                canAnalyze
                  ? "bg-violet-500 text-white hover:bg-violet-600 shadow-[0_4px_12px_-4px_hsl(270_90%_60%/0.5)]"
                  : "bg-secondary/60 text-muted-foreground cursor-not-allowed"
              )}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Tahlil qilinmoqda…
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" /> AI Tahlil qilish
                  {wordCount < 100 && (
                    <span className="text-[10px] opacity-70 tabular-nums">
                      · {100 - wordCount} so'z qoldi
                    </span>
                  )}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
