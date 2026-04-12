import { useState, useRef } from 'react';
import { ArrowCounterClockwise, ArrowRight, BookOpen, MagnifyingGlass, SpeakerHigh, SpinnerGap } from "@phosphor-icons/react";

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

export function DictionaryWidget({ widgetId }: { widgetId: string }) {
  const [query, setQuery] = useState('');
  const [entries, setEntries] = useState<DictEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const lookup = async (word: string) => {
    const w = word.trim().toLowerCase();
    if (!w) return;
    setLoading(true);
    setError('');
    setEntries([]);
    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`);
      if (!res.ok) throw new Error(res.status === 404 ? `"${w}" topilmadi` : 'Xatolik yuz berdi');
      const data: DictEntry[] = await res.json();
      setEntries(data);
      setHistory(prev => [w, ...prev.filter(h => h !== w)].slice(0, 20));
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
    <div className="flex flex-col h-full bg-background text-foreground text-xs overflow-hidden">
      {/* MagnifyingGlass */}
      <div className="p-2 border-b border-border flex gap-1.5">
        <div className="relative flex-1">
          <MagnifyingGlass className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && lookup(query)}
            placeholder="So'z kiriting... (inglizcha)"
            className="w-full pl-7 pr-2 py-1.5 bg-secondary/50 border border-border rounded text-xs focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <button onClick={() => lookup(query)} className="px-2.5 py-1.5 bg-primary text-primary-foreground rounded text-xs font-bold hover:opacity-90">
          Qidirish
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        {loading && (
          <div className="flex items-center justify-center py-8">
            <SpinnerGap className="h-5 w-5 animate-spin text-primary" />
          </div>
        )}

        {error && (
          <div className="text-center py-6 text-muted-foreground">
            <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && entries.length === 0 && (
          <div className="space-y-3">
            <div className="text-center py-4 text-muted-foreground">
              <BookOpen className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="font-bold text-sm">Lug'at</p>
              <p className="text-[10px] mt-1">Inglizcha so'z yozing va Enter bosing</p>
            </div>
            {history.length > 0 && (
              <div>
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-1">
                  <ArrowCounterClockwise className="h-3 w-3" /> Oxirgi qidiruvlar
                </div>
                <div className="flex flex-wrap gap-1">
                  {history.map(w => (
                    <button key={w} onClick={() => { setQuery(w); lookup(w); }}
                      className="px-2 py-0.5 bg-secondary/60 border border-border rounded text-[10px] hover:bg-secondary">
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {entries.length > 0 && (
          <div className="space-y-3">
            {/* Word header */}
            <div className="flex items-center gap-2">
              <span className="text-lg font-black">{entries[0].word}</span>
              {phoneticText && <span className="text-muted-foreground text-sm">{phoneticText}</span>}
              {audioUrl && (
                <button onClick={() => playAudio(audioUrl)}
                  className="p-1 rounded-full bg-primary/10 hover:bg-primary/20 text-primary">
                  <SpeakerHigh className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Meanings */}
            {entries.flatMap((e, ei) => e.meanings.map((m, mi) => (
              <div key={`${ei}-${mi}`} className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase text-primary tracking-wider">{m.partOfSpeech}</div>

                {/* Top-level synonyms/antonyms */}
                {m.synonyms && m.synonyms.length > 0 && (
                  <div className="flex flex-wrap gap-1 items-center">
                    <span className="text-[10px] text-muted-foreground">Sinonimlar:</span>
                    {m.synonyms.slice(0, 8).map(s => (
                      <button key={s} onClick={() => { setQuery(s); lookup(s); }}
                        className="text-[10px] text-primary underline hover:opacity-70">{s}</button>
                    ))}
                  </div>
                )}
                {m.antonyms && m.antonyms.length > 0 && (
                  <div className="flex flex-wrap gap-1 items-center">
                    <span className="text-[10px] text-muted-foreground">Antonimlar:</span>
                    {m.antonyms.slice(0, 8).map(a => (
                      <button key={a} onClick={() => { setQuery(a); lookup(a); }}
                        className="text-[10px] text-destructive underline hover:opacity-70">{a}</button>
                    ))}
                  </div>
                )}

                {m.definitions.map((d, di) => (
                  <div key={di} className="pl-2 border-l-2 border-primary/30 space-y-0.5">
                    <p className="leading-snug">
                      <span className="text-muted-foreground mr-1">{di + 1}.</span>
                      {d.definition}
                    </p>
                    {d.example && (
                      <p className="text-muted-foreground italic pl-3 flex items-start gap-1">
                        <ArrowRight className="h-3 w-3 mt-0.5 shrink-0" />
                        "{d.example}"
                      </p>
                    )}
                    {d.synonyms && d.synonyms.length > 0 && (
                      <div className="flex flex-wrap gap-1 pl-3">
                        {d.synonyms.slice(0, 5).map(s => (
                          <button key={s} onClick={() => { setQuery(s); lookup(s); }}
                            className="text-[10px] px-1.5 py-0.5 bg-primary/10 rounded hover:bg-primary/20">{s}</button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )))}

            {/* Source */}
            {entries[0].sourceUrls && entries[0].sourceUrls.length > 0 && (
              <div className="pt-1 border-t border-border">
                <a href={entries[0].sourceUrls[0]} target="_blank" rel="noopener noreferrer"
                  className="text-[10px] text-muted-foreground hover:text-primary underline">
                  Manba: {entries[0].sourceUrls[0]}
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
