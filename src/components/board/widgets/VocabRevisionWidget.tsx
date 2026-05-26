import { useMemo, useState } from 'react';
import { Loader2, Volume2, ChevronLeft, ChevronRight, RefreshCw, Check, X } from 'lucide-react';
import { useUserVocabWords, useToggleLearnedWord } from '@/hooks/useVocabulary';

export function VocabRevisionWidget({ widgetId: _widgetId }: { widgetId: string }) {
  const { data: words, isLoading } = useUserVocabWords();
  const toggleLearned = useToggleLearnedWord();
  const [idx, setIdx] = useState(0);
  const [showDef, setShowDef] = useState(false);

  const unlearned = useMemo(() => (words ?? []).filter(w => !w.is_learned), [words]);
  const deck = unlearned.length > 0 ? unlearned : (words ?? []);
  const total = deck.length;
  const word = deck[idx];

  const playAudio = (w: string) => {
    try {
      const u = new SpeechSynthesisUtterance(w);
      u.lang = 'en-US';
      window.speechSynthesis.speak(u);
    } catch {}
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  if (!words || words.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4 text-center">
        <RefreshCw className="h-8 w-8 text-muted-foreground mb-2" />
        <p className="text-xs font-semibold text-foreground mb-1">Saqlangan so'zlar yo'q</p>
        <p className="text-[11px] text-muted-foreground">Lug'at sahifasidan so'z saqlang</p>
      </div>
    );
  }

  if (!word) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4 text-center">
        <Check className="h-8 w-8 text-emerald-500 mb-2" />
        <p className="text-xs font-semibold">Hammasi o'rganildi!</p>
      </div>
    );
  }

  const onPrev = () => { setShowDef(false); setIdx(i => (i > 0 ? i - 1 : total - 1)); };
  const onNext = () => { setShowDef(false); setIdx(i => (i + 1) % total); };
  const markLearned = async () => {
    await toggleLearned.mutateAsync({ wordId: word.id, isLearned: true });
    setShowDef(false);
    setIdx(i => (total > 1 ? i % (total - 1) : 0));
  };

  return (
    <div className="flex flex-col h-full bg-background text-foreground overflow-hidden rounded-xl">
      <div className="p-2.5 border-b border-border/60 flex items-center gap-2 shrink-0">
        <RefreshCw className="h-4 w-4 text-primary" />
        <p className="text-xs font-semibold flex-1">Mening so'zlarim</p>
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
              {word.definition && <p className="text-xs text-foreground leading-relaxed">{word.definition}</p>}
              {word.uzbek_translation && <p className="text-xs text-primary font-medium">{word.uzbek_translation}</p>}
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

        <div className="flex items-center gap-2 mt-3">
          <button onClick={onPrev} className="h-9 w-9 rounded-full border border-border/60 bg-card hover:bg-secondary flex items-center justify-center">
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={markLearned}
            disabled={toggleLearned.isPending}
            className="flex-1 h-9 rounded-full bg-emerald-500 hover:bg-emerald-500/90 text-white text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" /> O'rgandim
          </button>
          <button onClick={onNext} className="h-9 w-9 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center">
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
