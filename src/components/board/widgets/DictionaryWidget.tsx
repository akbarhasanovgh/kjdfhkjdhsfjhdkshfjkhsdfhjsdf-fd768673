import { useState, useRef } from 'react';
import { Search, Volume2, BookOpen, ArrowRight, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { toast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

interface Phonetic {
  text?: string;
  audio?: string;
}

interface Definition {
  definition: string;
  example?: string;
  synonyms?: string[];
  antonyms?: string[];
}

interface Meaning {
  partOfSpeech: string;
  definitions: Definition[];
  synonyms?: string[];
  antonyms?: string[];
}

interface DictEntry {
  word: string;
  phonetics: Phonetic[];
  meanings: Meaning[];
  sourceUrls?: string[];
}

export function DictionaryWidget({ widgetId: _widgetId }: { widgetId: string }) {
  const [query, setQuery] = useState('');
  const [entries, setEntries] = useState<DictEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const { user } = useAuth();
  const queryClient = useQueryClient();

  const lookup = async (word: string) => {
    const w = word.trim().toLowerCase();
    if (!w) return;
    if (!user) {
      toast({ title: 'Avval tizimga kiring', variant: 'destructive' });
      return;
    }
    setLoading(true);
    setError('');
    setEntries([]);
    try {
      const { data: canTranslate, error: chErr } = await supabase.rpc('check_usage_limit', {
        target_user_id: user.id,
        limit_type: 'translation',
      });
      if (chErr) throw chErr;
      if (!canTranslate) {
        setError('Tarjima limiti tugadi. Obunangizni yangilang.');
        return;
      }
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`);
      if (!res.ok) throw new Error(res.status === 404 ? `"${w}" topilmadi` : 'Xatolik yuz berdi');
      const data: DictEntry[] = await res.json();
      setEntries(data);
      setHistory(prev => [w, ...prev.filter(h => h !== w)].slice(0, 12));
      void supabase.rpc('increment_usage', {
        target_user_id: user.id,
        limit_type: 'translation',
      }).then(() => queryClient.invalidateQueries({ queryKey: ['usage', user.id] }));
    } catch (e: any) {
      setError(e.message || 'Xatolik');
    } finally {
      setLoading(false);
    }
  };

  const playAudio = (url: string) => {
    if (audioRef.current) audioRef.current.pause();
    const a = new Audio(url);
    audioRef.current = a;
    a.play().catch(() => {});
  };

  const allPhonetics = entries.flatMap(e => e.phonetics).filter(p => p.text || p.audio);
  const audioUrl = allPhonetics.find(p => p.audio)?.audio;
  const phoneticText = allPhonetics.find(p => p.text)?.text;

  return (
    <div className="flex flex-col h-full bg-background text-foreground overflow-hidden rounded-xl">
      {/* Search bar */}
      <div className="p-2.5 border-b border-border/60 flex gap-1.5 shrink-0">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && lookup(query)}
            placeholder="So'z kiriting..."
            className="w-full pl-8 pr-2 h-8 bg-card/60 border border-border/60 rounded-lg text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500/40 transition-all"
          />
        </div>
        <button
          onClick={() => lookup(query)}
          disabled={!query.trim() || loading}
          className="px-3 h-8 bg-emerald-500 text-white rounded-lg text-xs font-semibold hover:bg-emerald-500/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Qidir'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-500" />
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="text-center py-10 px-4">
            <div className="h-12 w-12 mx-auto mb-3 rounded-2xl bg-rose-500/10 ring-1 ring-inset ring-rose-500/20 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-rose-500" />
            </div>
            <p className="text-xs text-muted-foreground">{error}</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && entries.length === 0 && (
          <div className="p-3 space-y-3">
            <div className="text-center py-6 px-3 rounded-2xl bg-card/40 border border-dashed border-border/60">
              <div className="h-12 w-12 mx-auto mb-3 rounded-2xl bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/20 flex items-center justify-center">
                <BookOpen className="h-5 w-5 text-emerald-500" strokeWidth={2.2} />
              </div>
              <p className="text-xs font-semibold text-foreground mb-0.5">Lug'at</p>
              <p className="text-[10px] text-muted-foreground">Inglizcha so'z yozing va Enter</p>
            </div>

            {history.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1">
                  <RotateCcw className="h-3 w-3" /> Oxirgi qidiruvlar
                </div>
                <div className="flex flex-wrap gap-1">
                  {history.map(w => (
                    <button
                      key={w}
                      onClick={() => { setQuery(w); lookup(w); }}
                      className="px-2 h-6 rounded-lg bg-card/60 border border-border/60 text-[10px] font-medium text-foreground hover:border-emerald-500/40 hover:bg-emerald-500/5 hover:text-emerald-500 transition-all"
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Results */}
        {entries.length > 0 && (
          <div className="p-3 space-y-3">
            {/* Word header card */}
            <div className="rounded-2xl bg-card/60 border border-border/60 p-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-lg font-bold text-foreground">{entries[0].word}</span>
                {phoneticText && (
                  <span className="text-xs text-muted-foreground">{phoneticText}</span>
                )}
                {audioUrl && (
                  <button
                    onClick={() => playAudio(audioUrl)}
                    className="h-7 w-7 rounded-lg bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/20 flex items-center justify-center text-emerald-500 hover:bg-emerald-500/20 transition-colors"
                    title="Talaffuz"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Meanings */}
            {entries.flatMap((e, ei) =>
              e.meanings.map((m, mi) => (
                <div key={`${ei}-${mi}`} className="rounded-2xl bg-card/40 border border-border/60 p-3 space-y-2">
                  <div className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/20">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-500">
                      {m.partOfSpeech}
                    </span>
                  </div>

                  {/* Top-level synonyms / antonyms */}
                  {m.synonyms && m.synonyms.length > 0 && (
                    <div className="flex flex-wrap gap-1 items-center">
                      <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold mr-0.5">Sinonim</span>
                      {m.synonyms.slice(0, 8).map(s => (
                        <button
                          key={s}
                          onClick={() => { setQuery(s); lookup(s); }}
                          className="px-1.5 h-5 rounded-md bg-emerald-500/10 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                  {m.antonyms && m.antonyms.length > 0 && (
                    <div className="flex flex-wrap gap-1 items-center">
                      <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold mr-0.5">Antonim</span>
                      {m.antonyms.slice(0, 8).map(a => (
                        <button
                          key={a}
                          onClick={() => { setQuery(a); lookup(a); }}
                          className="px-1.5 h-5 rounded-md bg-rose-500/10 text-[10px] font-medium text-rose-500 hover:bg-rose-500/20 transition-colors"
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2">
                    {m.definitions.map((d, di) => (
                      <div key={di} className="space-y-1">
                        <div className="flex gap-2">
                          <span className="shrink-0 h-4 min-w-4 px-1 rounded-md bg-muted text-[9px] font-bold text-muted-foreground flex items-center justify-center tabular-nums mt-0.5">
                            {di + 1}
                          </span>
                          <p className="text-xs text-foreground leading-relaxed">{d.definition}</p>
                        </div>
                        {d.example && (
                          <div className="flex items-start gap-1.5 pl-6">
                            <ArrowRight className="h-2.5 w-2.5 mt-1 shrink-0 text-emerald-500" />
                            <p className="text-[11px] italic text-muted-foreground leading-snug">
                              "{d.example}"
                            </p>
                          </div>
                        )}
                        {d.synonyms && d.synonyms.length > 0 && (
                          <div className="flex flex-wrap gap-1 pl-6 pt-0.5">
                            {d.synonyms.slice(0, 5).map(s => (
                              <button
                                key={s}
                                onClick={() => { setQuery(s); lookup(s); }}
                                className="px-1.5 h-4 rounded bg-muted text-[9px] font-medium text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-500 transition-colors"
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}

            {/* Source */}
            {entries[0].sourceUrls && entries[0].sourceUrls.length > 0 && (
              <a
                href={entries[0].sourceUrls[0]}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 px-2 text-[10px] text-muted-foreground hover:text-emerald-500 transition-colors"
              >
                <Sparkles className="h-2.5 w-2.5" />
                <span className="truncate">Manba: {entries[0].sourceUrls[0]}</span>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
