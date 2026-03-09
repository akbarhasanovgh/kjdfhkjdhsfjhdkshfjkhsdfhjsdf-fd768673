import { useState, useEffect, useMemo } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { supabase } from '@/integrations/supabase/client';
import { BookA, RotateCcw, ChevronLeft, ChevronRight, Shuffle, Star, Volume2, Calendar, Layers, Upload, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface VocabWord {
  id: string;
  word_number: number;
  word: string;
  definition: string;
  part_of_speech: string;
}

type Mode = 'menu' | 'daily' | 'flashcard';

export function VocabularyWidget({ widgetId }: { widgetId: string }) {
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const updateWidget = useBoardStore(s => s.updateWidget);

  const [words, setWords] = useState<VocabWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>(widget?.config?.mode || 'menu');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownWords, setKnownWords] = useState<Set<string>>(
    new Set(widget?.config?.knownWords || [])
  );
  const [importing, setImporting] = useState(false);
  // Fetch words
  useEffect(() => {
    const fetchWords = async () => {
      const { data, error } = await supabase
        .from('sat_vocabulary')
        .select('*')
        .order('word_number', { ascending: true })
        .limit(6000);

      if (!error && data) {
        setWords(data as VocabWord[]);
      }
      setLoading(false);
    };
    fetchWords();
  }, []);

  // Save state
  useEffect(() => {
    const t = setTimeout(() => {
      updateWidget(widgetId, {
        config: { ...widget?.config, mode, knownWords: Array.from(knownWords) },
      });
    }, 500);
    return () => clearTimeout(t);
  }, [mode, knownWords]);

  // Daily words: deterministic based on today's date
  const dailyWords = useMemo(() => {
    if (words.length === 0) return [];
    const today = new Date();
    const dayOfYear = Math.floor(
      (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000
    );
    const batchSize = 15;
    const startIndex = (dayOfYear * batchSize) % words.length;
    const result: VocabWord[] = [];
    for (let i = 0; i < batchSize; i++) {
      result.push(words[(startIndex + i) % words.length]);
    }
    return result;
  }, [words]);

  // Flashcard pool: exclude known words
  const flashcardPool = useMemo(() => {
    return words.filter(w => !knownWords.has(w.id));
  }, [words, knownWords]);

  const toggleKnown = (id: string) => {
    setKnownWords(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const shuffleCards = () => {
    setCurrentIndex(Math.floor(Math.random() * flashcardPool.length));
    setFlipped(false);
  };

  const handleImportCSV = async () => {
    setImporting(true);
    try {
      const resp = await fetch('/vocabs.csv');
      const csvText = await resp.text();
      
      const { data: { session } } = await supabase.auth.getSession();
      const importResp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/import-vocabulary`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
          },
          body: JSON.stringify({ csvText }),
        }
      );
      
      const result = await importResp.json();
      if (result.success) {
        toast.success(`${result.inserted} ta so'z yuklandi!`);
        // Refresh words
        const { data } = await supabase
          .from('sat_vocabulary')
          .select('*')
          .order('word_number', { ascending: true })
          .limit(6000);
        if (data) setWords(data as VocabWord[]);
      } else {
        toast.error(result.error || 'Import xatosi');
      }
    } catch (e) {
      console.error(e);
      toast.error('Import qilishda xatolik');
    } finally {
      setImporting(false);
    }
  };


  const navigate = (dir: 1 | -1) => {
    const pool = mode === 'daily' ? dailyWords : flashcardPool;
    setCurrentIndex(prev => (prev + dir + pool.length) % pool.length);
    setFlipped(false);
  };

  const speak = (text: string) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.85;
    speechSynthesis.speak(u);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-6 w-6 border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  // Menu / landing screen
  if (mode === 'menu') {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 p-4">
        <div className="flex items-center gap-2 mb-2">
          <BookA className="h-6 w-6 text-primary" />
          <span className="text-lg font-black text-foreground">SAT Vocabulary</span>
        </div>
        <p className="text-xs text-muted-foreground text-center max-w-[220px]">
          {words.length} ta so'z — flashcard va kunlik rejimda o'rganing
        </p>
        <div className="text-[10px] text-muted-foreground">
          ✅ {knownWords.size} ta so'z o'rganildi
        </div>

        <div className="grid grid-cols-1 gap-2 w-full max-w-[240px] mt-2">
          <button
            onClick={() => { setMode('daily'); setCurrentIndex(0); setFlipped(false); }}
            className="flex items-center gap-3 p-3 border-2 border-primary/30 rounded-lg hover:border-primary hover:bg-primary/5 transition-all text-left"
          >
            <Calendar className="h-5 w-5 text-primary shrink-0" />
            <div>
              <div className="text-sm font-bold text-foreground">Kunlik so'zlar</div>
              <div className="text-[10px] text-muted-foreground">Har kuni 15 ta yangi so'z</div>
            </div>
          </button>
          <button
            onClick={() => { setMode('flashcard'); setCurrentIndex(0); setFlipped(false); }}
            className="flex items-center gap-3 p-3 border-2 border-primary/30 rounded-lg hover:border-primary hover:bg-primary/5 transition-all text-left"
          >
            <Layers className="h-5 w-5 text-primary shrink-0" />
            <div>
              <div className="text-sm font-bold text-foreground">Flashcard</div>
              <div className="text-[10px] text-muted-foreground">
                {flashcardPool.length} ta so'z qoldi
              </div>
            </div>
          </button>
        </div>

        {words.length < 100 && (
          <button
            onClick={handleImportCSV}
            disabled={importing}
            className="flex items-center gap-2 px-3 py-2 mt-2 text-[11px] text-primary border border-primary/30 rounded-lg hover:bg-primary/5 transition-all disabled:opacity-50"
          >
            {importing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
            {importing ? 'Yuklanmoqda...' : '6000 ta so\'zni yuklash'}
          </button>
        )}
      </div>
    );
  }

  // Active card pool
  const pool = mode === 'daily' ? dailyWords : flashcardPool;
  const currentWord = pool[currentIndex];

  if (!currentWord || pool.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 p-4">
        <Star className="h-8 w-8 text-yellow-500" />
        <p className="text-sm font-bold text-foreground text-center">
          {mode === 'flashcard' ? "Barcha so'zlarni o'rgandingiz! 🎉" : "Bugungi so'zlar yo'q"}
        </p>
        <button
          onClick={() => setMode('menu')}
          className="text-xs text-primary hover:underline"
        >
          ← Orqaga
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Top bar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border shrink-0 bg-secondary/30">
        <button
          onClick={() => setMode('menu')}
          className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-1"
        >
          <ChevronLeft className="h-3 w-3" />
          {mode === 'daily' ? 'Kunlik' : 'Flashcard'}
        </button>
        <span className="text-[10px] text-muted-foreground">
          {currentIndex + 1} / {pool.length}
        </span>
        {mode === 'flashcard' && (
          <button onClick={shuffleCards} className="p-1 hover:bg-secondary rounded" title="Aralashtirish">
            <Shuffle className="h-3 w-3 text-muted-foreground" />
          </button>
        )}
      </div>

      {/* Flashcard area */}
      <div className="flex-1 flex items-center justify-center p-4">
        <button
          onClick={() => setFlipped(!flipped)}
          className="w-full max-w-[280px] aspect-[3/2] rounded-xl border-2 border-border hover:border-primary/50 transition-all cursor-pointer relative overflow-hidden"
          style={{
            perspective: '600px',
          }}
        >
          <div
            className="absolute inset-0 flex flex-col items-center justify-center p-4 transition-all duration-500"
            style={{
              backfaceVisibility: 'hidden',
              transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            }}
          >
            {/* Front: Word */}
            <span className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">
              {currentWord.part_of_speech}
            </span>
            <span className="text-2xl font-black text-foreground">{currentWord.word}</span>
            <span className="text-[10px] text-muted-foreground mt-3">Flip qilish uchun bosing</span>
          </div>
          <div
            className="absolute inset-0 flex flex-col items-center justify-center p-4 transition-all duration-500"
            style={{
              backfaceVisibility: 'hidden',
              transform: flipped ? 'rotateY(0deg)' : 'rotateY(-180deg)',
            }}
          >
            {/* Back: Definition */}
            <span className="text-xs text-primary mb-2 font-bold">{currentWord.word}</span>
            <span className="text-sm text-foreground text-center leading-relaxed font-medium">
              {currentWord.definition}
            </span>
            <span className="text-[10px] text-muted-foreground/60 mt-2 italic">
              {currentWord.part_of_speech}
            </span>
          </div>
        </button>
      </div>

      {/* Bottom controls */}
      <div className="flex items-center justify-between px-3 py-2 border-t border-border shrink-0">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-secondary transition-colors"
        >
          <ChevronLeft className="h-4 w-4 text-foreground" />
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={() => speak(currentWord.word)}
            className="p-2 rounded-lg hover:bg-secondary transition-colors"
            title="Talaffuz"
          >
            <Volume2 className="h-4 w-4 text-muted-foreground" />
          </button>
          <button
            onClick={() => toggleKnown(currentWord.id)}
            className={`p-2 rounded-lg transition-colors ${
              knownWords.has(currentWord.id)
                ? 'bg-primary/10 text-primary'
                : 'hover:bg-secondary text-muted-foreground'
            }`}
            title={knownWords.has(currentWord.id) ? "O'rganilmagan deb belgilash" : "O'rganildi deb belgilash"}
          >
            <Star className="h-4 w-4" />
          </button>
          <button
            onClick={() => { setFlipped(false); setCurrentIndex(0); }}
            className="p-2 rounded-lg hover:bg-secondary transition-colors"
            title="Qayta boshlash"
          >
            <RotateCcw className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        <button
          onClick={() => navigate(1)}
          className="p-2 rounded-lg hover:bg-secondary transition-colors"
        >
          <ChevronRight className="h-4 w-4 text-foreground" />
        </button>
      </div>
    </div>
  );
}
