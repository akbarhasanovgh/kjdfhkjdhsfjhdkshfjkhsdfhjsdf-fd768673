import { useState, useRef, useEffect } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { supabase } from '@/integrations/supabase/client';

import { toast } from 'sonner';
import { ArrowCounterClockwise, Check, Copy, PenNib, Sparkle, SpinnerGap } from "@phosphor-icons/react";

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
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header bar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border shrink-0 bg-secondary/30">
        <div className="flex items-center gap-1.5">
          <PenNib className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-bold text-foreground">Insho Tahlili</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
          <span>{wordCount} so'z</span>
          <span>{charCount} belgi</span>
        </div>
      </div>

      {showAnalysis ? (
        /* Analysis view */
        <div className="flex flex-col flex-1 overflow-hidden">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-primary/5 shrink-0">
            <span className="text-xs font-bold text-primary flex items-center gap-1">
              <Sparkle className="h-3 w-3" /> AI Tahlil
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={handleCopy}
                className="p-1 rounded hover:bg-secondary/80 text-muted-foreground"
                title="Nusxalash"
              >
                {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
              </button>
              <button
                onClick={handleReset}
                className="p-1 rounded hover:bg-secondary/80 text-muted-foreground"
                title="Qayta yozish"
              >
                <ArrowCounterClockwise className="h-3 w-3" />
              </button>
            </div>
          </div>
          <div ref={analysisRef} className="flex-1 overflow-y-auto p-3 text-xs text-foreground leading-relaxed whitespace-pre-wrap font-mono">
            {analysis || (isAnalyzing && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <SpinnerGap className="h-4 w-4 animate-spin" /> Tahlil qilinmoqda...
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Writing view */
        <div className="flex flex-col flex-1 overflow-hidden">
          <input
            type="text"
            value={essayTitle}
            onChange={e => setEssayTitle(e.target.value)}
            placeholder="Insho sarlavhasi..."
            className="px-3 py-2 text-sm font-bold bg-transparent border-b border-border/50 focus:outline-none text-foreground placeholder:text-muted-foreground/40"
          />
          <textarea
            value={essayText}
            onChange={e => setEssayText(e.target.value)}
            placeholder="Inshongizni shu yerga yozing...&#10;&#10;Kamida 100 so'z yozing va AI tahlilini boshlang."
            className="flex-1 resize-none bg-transparent px-3 py-2 text-sm text-foreground focus:outline-none placeholder:text-muted-foreground/40 leading-relaxed"
          />
          <div className="px-3 py-2 border-t border-border shrink-0">
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing || wordCount < 100}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-md bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isAnalyzing ? (
                <><SpinnerGap className="h-3.5 w-3.5 animate-spin" /> Tahlil qilinmoqda...</>
              ) : (
                <><Sparkle className="h-3.5 w-3.5" /> AI Tahlil qilish</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
