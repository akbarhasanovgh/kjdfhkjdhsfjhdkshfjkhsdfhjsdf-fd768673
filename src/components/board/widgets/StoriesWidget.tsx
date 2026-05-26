import { useState, useMemo } from 'react';
import { Loader2, ArrowLeft, Clock, BookOpen, Sparkles } from 'lucide-react';
import { useAiStories } from '@/hooks/useAiStories';
import { stripMarkdown } from '@/lib/stripMarkdown';

export function StoriesWidget({ widgetId: _widgetId }: { widgetId: string }) {
  const { data: stories, isLoading } = useAiStories({ examType: 'all' });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'sat' | 'ielts'>('all');

  const filtered = useMemo(() => {
    if (!stories) return [];
    if (filter === 'all') return stories;
    return stories.filter(s => s.exam_type === filter);
  }, [stories, filter]);

  const active = stories?.find(s => s.id === activeId) ?? null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  if (active) {
    return (
      <div className="flex flex-col h-full bg-background text-foreground overflow-hidden rounded-xl">
        <div className="p-2.5 border-b border-border/60 flex items-center gap-2 shrink-0">
          <button onClick={() => setActiveId(null)} className="h-7 w-7 rounded-lg hover:bg-secondary flex items-center justify-center">
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold truncate">{active.title}</p>
            <p className="text-[10px] text-muted-foreground flex items-center gap-1">
              <Clock className="h-2.5 w-2.5" /> {Math.ceil(active.reading_time_seconds / 60)} daq · {active.word_count} so'z
            </p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 text-sm leading-relaxed whitespace-pre-wrap">
          {stripMarkdown(active.body)}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background text-foreground overflow-hidden rounded-xl">
      <div className="p-2.5 border-b border-border/60 shrink-0">
        <div className="flex items-center gap-1.5 mb-2">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <p className="text-xs font-semibold">Hikoyalar</p>
        </div>
        <div className="flex gap-1">
          {(['all', 'sat', 'ielts'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2 h-6 rounded-full text-[10px] font-semibold transition-colors ${
                filter === f ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
              }`}
            >
              {f === 'all' ? 'Barchasi' : f.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {filtered.length === 0 ? (
          <div className="text-center py-10 text-xs text-muted-foreground">
            <BookOpen className="h-6 w-6 mx-auto mb-2 opacity-40" />
            Hikoyalar topilmadi
          </div>
        ) : (
          filtered.map(s => (
            <button
              key={s.id}
              onClick={() => setActiveId(s.id)}
              className="w-full text-left p-2.5 rounded-xl border border-border/60 bg-card/40 hover:border-border hover:bg-card transition-colors"
            >
              <p className="text-xs font-semibold text-foreground line-clamp-1">{s.title}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-2">
                <span className="uppercase font-bold">{s.exam_type}</span>
                <span>·</span>
                <Clock className="h-2.5 w-2.5" />
                {Math.ceil(s.reading_time_seconds / 60)} daq
              </p>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
