import { useState, useEffect, useRef, useCallback } from 'react';

import { cn } from '@/lib/utils';
import { ArrowCounterClockwise, Brain, Coffee, Pause, Play } from "@phosphor-icons/react";

type PomodoroPhase = 'study' | 'short-break' | 'long-break';

const PHASE_DURATIONS: Record<PomodoroPhase, number> = { 'study': 25 * 60, 'short-break': 5 * 60, 'long-break': 15 * 60 };
const PHASE_LABELS: Record<PomodoroPhase, string> = { 'study': 'Fokus', 'short-break': 'Qisqa tanaffus', 'long-break': 'Uzun tanaffus' };

export function PomodoroWidget({ widgetId }: { widgetId: string }) {
  const [phase, setPhase] = useState<PomodoroPhase>('study');
  const [timeLeft, setTimeLeft] = useState(PHASE_DURATIONS['study']);
  const [running, setRunning] = useState(false);
  const [completedPomodoros, setCompletedPomodoros] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 280, h: 400 });
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => { const e = entries[0]; if (e) setSize({ w: e.contentRect.width, h: e.contentRect.height }); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isCompact = size.h < 320 || size.w < 220;
  const isTiny = size.h < 220 || size.w < 180;
  const ringSize = isTiny ? 80 : isCompact ? 100 : Math.min(160, Math.min(size.w - 40, size.h - 180));
  const ringRadius = ringSize * 0.42;
  const ringStroke = isTiny ? 4 : isCompact ? 5 : 6;

  useEffect(() => {
    if (!running) { if (intervalRef.current) clearInterval(intervalRef.current); return; }
    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          setRunning(false);
          if (phase === 'study') {
            const next = completedPomodoros + 1;
            setCompletedPomodoros(next);
            const nextPhase: PomodoroPhase = next % 4 === 0 ? 'long-break' : 'short-break';
            setPhase(nextPhase);
            return PHASE_DURATIONS[nextPhase];
          } else { setPhase('study'); return PHASE_DURATIONS['study']; }
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, phase, completedPomodoros]);

  const switchPhase = (p: PomodoroPhase) => { setRunning(false); setPhase(p); setTimeLeft(PHASE_DURATIONS[p]); };
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progress = 1 - timeLeft / PHASE_DURATIONS[phase];
  const circumference = 2 * Math.PI * ringRadius;
  const center = ringSize / 2;

  return (
    <div ref={containerRef} className="flex flex-col h-full w-full items-center justify-between select-none overflow-hidden p-1">
      <div className={cn('flex w-full shrink-0', 'gap-0.5')}>
        {(['study', 'short-break', 'long-break'] as PomodoroPhase[]).map(p => (
          <button key={p} onClick={() => switchPhase(p)} className={cn('flex-1 font-bold rounded-sm transition-all', isTiny ? 'text-[8px] py-1' : isCompact ? 'text-[9px] py-1' : 'text-[11px] py-1.5', phase === p ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground hover:bg-secondary/80')}>
            {isTiny ? (p === 'study' ? '🧠' : p === 'short-break' ? '☕' : '🌙') : PHASE_LABELS[p]}
          </button>
        ))}
      </div>
      <div className="flex-1 flex items-center justify-center min-h-0">
        <div className="relative flex items-center justify-center">
          <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`}>
            <circle cx={center} cy={center} r={ringRadius} fill="none" className="stroke-muted/30" strokeWidth={ringStroke} />
            <circle cx={center} cy={center} r={ringRadius} fill="none" className={phase === 'study' ? 'stroke-foreground' : 'stroke-accent'} strokeWidth={ringStroke} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress)} transform={`rotate(-90 ${center} ${center})`} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={cn('font-mono font-black text-foreground tracking-tight', isTiny ? 'text-lg' : isCompact ? 'text-2xl' : 'text-4xl')}>
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </span>
            {!isTiny && (
              <span className={cn('text-muted-foreground mt-0.5 flex items-center gap-1', isCompact ? 'text-[9px]' : 'text-[11px]')}>
                {phase === 'study' ? <Brain className="h-3 w-3" /> : <Coffee className="h-3 w-3" />}
                {PHASE_LABELS[phase]}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className={cn('flex items-center shrink-0', isTiny ? 'gap-1.5' : 'gap-2.5')}>
        <button onClick={() => { setRunning(false); setTimeLeft(PHASE_DURATIONS[phase]); }} className={cn('flex items-center justify-center bg-secondary text-muted-foreground hover:bg-secondary/80 transition-colors', isTiny ? 'h-6 w-6' : isCompact ? 'h-7 w-7' : 'h-8 w-8')}>
          <ArrowCounterClockwise className={isTiny ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
        </button>
        <button onClick={() => setRunning(r => !r)} className={cn('flex items-center justify-center transition-all bg-foreground text-background hover:bg-foreground/80 shadow-sm', isTiny ? 'h-8 w-8' : isCompact ? 'h-9 w-9' : 'h-11 w-11')}>
          {running ? <Pause className={isTiny ? 'h-3 w-3' : 'h-4 w-4'} /> : <Play className={cn(isTiny ? 'h-3 w-3' : 'h-4 w-4', 'ml-0.5')} />}
        </button>
        <span className={cn('font-bold text-muted-foreground', isTiny ? 'text-[9px]' : 'text-xs')}>🍅 {completedPomodoros}</span>
      </div>
    </div>
  );
}
