import { useMemo, useState } from 'react';
import { Loader2, Volume2, ChevronLeft, ChevronRight, GraduationCap, Globe, ArrowLeft } from 'lucide-react';
import { useVocabSets, useVocabWords } from '@/hooks/useVocabulary';

function VocabSetWidget({ examType, label, IconComp }: { examType: 'SAT' | 'IELTS'; label: string; IconComp: typeof GraduationCap }) {
  const { data: sets, isLoading: loadingSets } = useVocabSets(examType);
  const [activeSetId, setActiveSetId] = useState<string | null>(null);
  const firstSetId = sets?.[0]?.id ?? null;
  const targetSetId = activeSetId ?? firstSetId;
  const { data: words, isLoading: loadingWords } = useVocabWords(targetSetId ?? undefined);
  const [idx, setIdx] = useState(0);
  const [showDef, setShowDef] = useState(false);

  const word = words?.[idx];
  const total = words?.length ?? 0;

  const onPrev = () => { setShowDef(false); setIdx(i => (i > 0 ? i - 1 : total - 1)); };
  const onNext = () => { setShowDef(false); setIdx(i => (i + 1) % Math.max(total, 1)); };

  const playAudio = (word: string) => {
    try {
      const u = new SpeechSynthesisUtterance(word);
      u.lang = 'en-US';
      window.speechSynthesis.speak(u);
    } catch {}
  };

  if (loadingSets || loadingWords) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  if (!sets || sets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4 text-center">
        <IconComp className="h-8 w-8 text-muted-foreground mb-2" />
        <p className="text-xs text-muted-foreground">{label} so'zlar to'plami topilmadi</p>
      </div>
    );
  }

  // List view when user has many sets
  if (sets.length > 1 && !activeSetId) {
    return (
      <div className="flex flex-col h-full bg-background text-foreground overflow-hidden rounded-xl">
        <div className="p-2.5 border-b border-border/60 shrink-0 flex items-center gap-2">
          <IconComp className="h-4 w-4 text-primary" />
          <p className="text-xs font-semibold">{label} Must Know</p>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {sets.map(s => (
            <button
              key={s.id}
              onClick={() => { setActiveSetId(s.id); setIdx(0); setShowDef(false); }}
              className="w-full text-left p-2.5 rounded-xl border border-border/60 bg-card/40 hover:border-border hover:bg-card transition-colors"
            >
              <p className="text-xs font-semibold text-foreground">{s.name}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{s.word_count} so'z</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (!word) {
    return (
      <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
        Bo'sh
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background text-foreground overflow-hidden rounded-xl">
      <div className="p-2.5 border-b border-border/60 flex items-center gap-2 shrink-0">
        {sets.length > 1 && (
          <button onClick={() => setActiveSetId(null)} className="h-7 w-7 rounded-lg hover:bg-secondary flex items-center justify-center">
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
        )}
        <IconComp className="h-4 w-4 text-primary" />
        <p className="text-xs font-semibold flex-1 truncate">{label} Must Know</p>
        <span className="text-[10px] text-muted-foreground tabular-nums">{idx + 1}/{total}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col">
        <div
          onClick={() => setShowDef(s => !s)}
          className="flex-1 rounded-2xl border border-border/60 bg-card/60 p-4 cursor-pointer flex flex-col items-center justify-center text-center min-h-[180px]"
        >
          <div className="flex items-center gap-2 mb-1">
            <p className="text-xl font-bold tracking-tight">{word.word}</p>
            <button
              onClick={e => { e.stopPropagation(); playAudio(word.word); }}
              className="h-7 w-7 rounded-lg bg-primary/10 ring-1 ring-inset ring-primary/20 flex items-center justify-center text-primary hover:bg-primary/20"
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
          </div>
          {word.pronunciation && <p className="text-[11px] text-muted-foreground italic mb-3">/{word.pronunciation}/</p>}

          {showDef ? (
            <div className="space-y-2 w-full">
              <p className="text-xs text-foreground leading-relaxed">{word.definition}</p>
              {word.uzbek_translation && (
                <p className="text-xs text-primary font-medium">{word.uzbek_translation}</p>
              )}
              {word.example_sentence && (
                <p className="text-[11px] italic text-muted-foreground border-l-2 border-border pl-2 text-left">
                  "{word.example_sentence}"
                </p>
              )}
            </div>
          ) : (
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground mt-2">Bosib ko'ring</p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 mt-3">
          <button onClick={onPrev} className="h-9 px-3 rounded-full border border-border/60 bg-card hover:bg-secondary text-xs font-medium flex items-center gap-1">
            <ChevronLeft className="h-3.5 w-3.5" /> Oldingi
          </button>
          <button onClick={onNext} className="h-9 px-3 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold flex items-center gap-1">
            Keyingi <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function VocabSATWidget({ widgetId: _widgetId }: { widgetId: string }) {
  return <VocabSetWidget examType="SAT" label="SAT" IconComp={GraduationCap} />;
}

export function VocabIELTSWidget({ widgetId: _widgetId }: { widgetId: string }) {
  return <VocabSetWidget examType="IELTS" label="IELTS" IconComp={Globe} />;
}
