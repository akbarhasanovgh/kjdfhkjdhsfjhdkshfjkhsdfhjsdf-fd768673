import { useState, useRef, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createPortal } from 'react-dom';
import { streamFromEdgeFunction } from '@/lib/streamChat';

import { EnhancedMessageContent } from '@/components/board/widgets/shared/EnhancedContent';
import { useSubscription } from '@/hooks/useSubscription';
import { Link } from 'react-router-dom';
import { captureBoardAsImage, ScanRegion } from '@/lib/boardCapture';
import { ScanSelectionOverlay } from '@/components/board/ScanSelectionOverlay';
import { useBoardStore } from '@/stores/boardStore';
import { toast } from 'sonner';
import { ArrowsOut, CaretDown, GraduationCap, Lock, PaperPlaneRight, Sparkle, SpinnerGap, User } from "@phosphor-icons/react";

type Message = { role: 'user' | 'assistant'; content: string; image?: string };

const STARTERS = [
  "What is gravity?",
  "How do fractions work?",
  "Explain mitosis step by step",
  "What is photosynthesis?",
];

export function AITutorWidget({ widgetId }: { widgetId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [showScanMenu, setShowScanMenu] = useState(false);
  const [showRegionSelector, setShowRegionSelector] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const scanMenuRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { canPerformAction, getLimits, tier } = useSubscription();
  const activeBoardId = useBoardStore(s => s.activeBoardId);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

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

  const limits = getLimits();
  const hasQuota = canPerformAction('ai_requests');

  const handleSend = useCallback(async (text: string, imageData?: string) => {
    if ((!text.trim() && !imageData) || isLoading) return;

    if (!hasQuota) {
      setMessages(prev => [...prev, 
        { role: 'user', content: text || '📸 Board scan' },
        { role: 'assistant', content: `⚠️ AI so'rovlar limiti tugadi (${limits.ai_requests.used}/${limits.ai_requests.max}). Obunangizni yangilang: [/pricing](/pricing)` }
      ]);
      setInput('');
      return;
    }

    setInput('');
    const userMsg: Message = { role: 'user', content: text || '📸 Scan board: solve/explain what I wrote', image: imageData };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setIsLoading(true);

    let assistantContent = '';
    const upsert = (chunk: string) => {
      assistantContent += chunk;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === 'assistant') {
          return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantContent } : m);
        }
        return [...prev, { role: 'assistant', content: assistantContent }];
      });
    };

    const apiMessages = newMessages.map(m => {
      if (m.image) {
        return { role: m.role, content: m.content, image_data: m.image };
      }
      return { role: m.role, content: m.content };
    });

    try {
      await streamFromEdgeFunction({
        functionName: 'ai-tutor',
        body: { messages: apiMessages },
        onDelta: upsert,
        onDone: () => {
          setIsLoading(false);
          queryClient.invalidateQueries({ queryKey: ['usage'] });
        },
        onError: (err) => { upsert(`\n\n⚠️ ${err}`); },
      });
    } catch {
      upsert('\n\n⚠️ Connection failed.');
      setIsLoading(false);
      queryClient.invalidateQueries({ queryKey: ['usage'] });
    }
  }, [messages, isLoading, hasQuota, limits, queryClient]);

  const doScan = useCallback(async (region?: ScanRegion) => {
    if (!activeBoardId || isLoading) return;
    setIsScanning(true);
    setShowScanMenu(false);
    try {
      const imageData = await captureBoardAsImage(activeBoardId, region);
      if (!imageData) {
        toast.error(region ? 'No content in selected area!' : 'Board is empty — draw or write something first!');
        setIsScanning(false);
        return;
      }
      const prompt = input.trim()
        ? `Look at what I wrote/drew on the board and: ${input.trim()}`
        : 'Look at what I wrote/drew on the board. Identify ALL content — handwritten text, math equations, diagrams, symbols, numbers. For handwritten text: transcribe it accurately. For EVERY math problem: solve it completely using Photomath-style step-by-step format (Step 0: identify, Step 1, Step 2... Final Answer in boxed). Show all work with proper LaTeX formatting. Correct any mistakes you spot.';
      await handleSend(prompt, imageData);
    } catch (e) {
      toast.error('Failed to scan board');
      console.error('Board scan error:', e);
    } finally {
      setIsScanning(false);
    }
  }, [activeBoardId, isLoading, input, handleSend]);

  const handleScanAll = useCallback(() => {
    setShowScanMenu(false);
    doScan();
  }, [doScan]);

  const handleScanRegion = useCallback(() => {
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

  return (
    <>
      {/* Region selection overlay - portal to body */}
      {showRegionSelector && createPortal(
        <ScanSelectionOverlay
          onRegionSelected={handleRegionSelected}
          onCancel={handleRegionCancel}
        />,
        document.body
      )}

      <div className="flex flex-col h-full">
        {/* Usage indicator */}
        <div className="flex items-center justify-between px-1 pb-1.5 shrink-0">
          <span className="text-[10px] text-muted-foreground font-medium">
            {limits.ai_requests.used}/{limits.ai_requests.max} so'rovlar
          </span>
          {!hasQuota && (
            <Link to="/pricing" className="text-[10px] text-primary font-bold hover:underline flex items-center gap-0.5">
              <Lock className="h-2.5 w-2.5" /> Upgrade
            </Link>
          )}
        </div>

        <div ref={scrollRef} className="flex-1 overflow-auto space-y-3 min-h-0 mb-2">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-4 py-6">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <GraduationCap className="h-6 w-6 text-primary" />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-foreground mb-1">AI Tutor</p>
                <p className="text-xs text-muted-foreground max-w-[220px]">
                  Ask anything, or scan your board to solve math & recognize handwriting 🎓📸✍️
                </p>
              </div>
              {/* Scan options */}
              <div className="flex gap-2">
                <button
                  onClick={handleScanAll}
                  disabled={!hasQuota || isScanning}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary/10 border border-primary/20 hover:bg-primary/20 transition-all text-[11px] font-medium text-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ScanLine className="h-3.5 w-3.5" />
                  {isScanning ? 'Scanning...' : 'Scan All'}
                </button>
                <button
                  onClick={handleScanRegion}
                  disabled={!hasQuota || isScanning}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-accent/50 border border-border hover:bg-accent transition-all text-[11px] font-medium text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ArrowsOut className="h-3.5 w-3.5" />
                  Select Area
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 justify-center max-w-[300px]">
                {STARTERS.map(s => (
                  <button key={s} onClick={() => handleSend(s)} disabled={!hasQuota} className="px-2.5 py-1.5 text-[10px] rounded-full border border-border hover:border-primary/30 hover:bg-primary/5 text-muted-foreground hover:text-foreground transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className="text-xs leading-relaxed">
              {msg.role === 'user' ? (
                <div className="flex items-start gap-2 justify-end">
                  <div className="bg-primary/10 rounded-xl rounded-tr-sm px-3 py-2 max-w-[85%]">
                    {msg.image && (
                      <div className="mb-1.5 rounded-lg overflow-hidden border border-border">
                        <img src={msg.image} alt="Board scan" className="max-w-full max-h-32 object-contain" />
                      </div>
                    )}
                    <span className="text-foreground">{msg.content}</span>
                  </div>
                  <div className="h-5 w-5 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                    <User className="h-3 w-3 text-muted-foreground" />
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkle className="h-3 w-3 text-primary" />
                  </div>
                  <div className="bg-muted/30 rounded-xl rounded-tl-sm px-3 py-2 max-w-[85%]">
                    <div className="prose prose-sm max-w-none dark:prose-invert prose-headings:text-sm prose-headings:font-bold prose-p:text-xs prose-li:text-xs prose-p:text-muted-foreground prose-li:text-muted-foreground prose-img:rounded-lg">
                      <EnhancedMessageContent content={msg.content} onFollowUp={handleSend} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}

          {isLoading && messages[messages.length - 1]?.role === 'user' && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <SpinnerGap className="h-3 w-3 animate-spin text-primary" />
              <span>Analyzing...</span>
            </div>
          )}
        </div>

        <div className="flex gap-1.5 pt-2 border-t border-border shrink-0">
          {/* Scan button with dropdown */}
          <div className="relative" ref={scanMenuRef}>
            <div className="flex">
              <button
                onClick={handleScanAll}
                disabled={isLoading || !hasQuota || isScanning}
                title="Scan entire board"
                className="h-8 w-7 flex items-center justify-center rounded-l-lg border border-r-0 border-primary/30 bg-primary/5 text-primary hover:bg-primary/15 transition-colors shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isScanning ? <SpinnerGap className="h-3 w-3 animate-spin" /> : <ScanLine className="h-3 w-3" />}
              </button>
              <button
                onClick={() => setShowScanMenu(v => !v)}
                disabled={isLoading || !hasQuota || isScanning}
                className="h-8 w-5 flex items-center justify-center rounded-r-lg border border-primary/30 bg-primary/5 text-primary hover:bg-primary/15 transition-colors shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <CaretDown className="h-2.5 w-2.5" />
              </button>
            </div>

            {/* Dropdown menu */}
            {showScanMenu && (
              <div className="absolute bottom-full left-0 mb-1.5 w-44 bg-popover border border-border rounded-lg shadow-lg py-1 z-50">
                <button
                  onClick={handleScanAll}
                  className="w-full flex items-center gap-2 px-3 py-2 text-[11px] text-foreground hover:bg-accent transition-colors"
                >
                  <ScanLine className="h-3.5 w-3.5 text-primary" />
                  <div className="text-left">
                    <div className="font-medium">Scan Entire Board</div>
                    <div className="text-[9px] text-muted-foreground">Capture all content</div>
                  </div>
                </button>
                <button
                  onClick={handleScanRegion}
                  className="w-full flex items-center gap-2 px-3 py-2 text-[11px] text-foreground hover:bg-accent transition-colors"
                >
                  <ArrowsOut className="h-3.5 w-3.5 text-primary" />
                  <div className="text-left">
                    <div className="font-medium">Select Area</div>
                    <div className="text-[9px] text-muted-foreground">Drag to select region</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend(input)}
            placeholder={hasQuota ? "Ask or add context for scan..." : "Limit tugadi..."}
            disabled={!hasQuota}
            className="flex-1 h-8 px-3 text-xs bg-muted/30 border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30 placeholder:text-muted-foreground/50 disabled:opacity-50"
          />
          <button
            onClick={() => handleSend(input)}
            disabled={isLoading || !hasQuota}
            className="h-8 w-8 flex items-center justify-center rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shrink-0 disabled:opacity-50"
          >
            <PaperPlaneRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </>
  );
}
