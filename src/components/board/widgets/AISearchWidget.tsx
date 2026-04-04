import { useState, useRef, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { streamFromEdgeFunction } from '@/lib/streamChat';
import { Search, Globe, BookOpen, Zap, Send, Loader2, Sparkles, Lock } from 'lucide-react';
import { EnhancedMessageContent } from '@/components/board/widgets/shared/EnhancedContent';
import { useSubscription } from '@/hooks/useSubscription';
import { Link } from 'react-router-dom';

type SearchMode = 'search' | 'deep' | 'quick';
type Message = { role: 'user' | 'assistant'; content: string };

const MODES: { id: SearchMode; label: string; icon: typeof Search; desc: string }[] = [
  { id: 'quick', label: 'Quick', icon: Zap, desc: 'Short answer' },
  { id: 'search', label: 'Research', icon: Search, desc: 'Detailed with sources' },
  { id: 'deep', label: 'Deep', icon: BookOpen, desc: 'Academic level' },
];

const SUGGESTED = [
  "What is Pythagorean theorem?",
  "How does photosynthesis work?",
  "SAT test tips and strategies",
  "Basics of quantum mechanics",
];

export function AISearchWidget({ widgetId }: { widgetId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<SearchMode>('search');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { canPerformAction, getLimits } = useSubscription();

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const limits = getLimits();
  const hasQuota = canPerformAction('ai_requests');

  const handleSearch = useCallback(async (query: string) => {
    if (!query.trim() || isLoading) return;

    if (!hasQuota) {
      setMessages(prev => [...prev,
        { role: 'user', content: query },
        { role: 'assistant', content: `⚠️ AI so'rovlar limiti tugadi (${limits.ai_requests.used}/${limits.ai_requests.max}). Obunangizni yangilang: [/pricing](/pricing)` }
      ]);
      setInput('');
      return;
    }

    setInput('');
    const userMsg: Message = { role: 'user', content: query };
    setMessages(prev => [...prev, userMsg]);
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

    try {
      await streamFromEdgeFunction({
        functionName: 'ai-search',
        body: { query, mode },
        onDelta: upsert,
        onDone: () => {
          setIsLoading(false);
          queryClient.invalidateQueries({ queryKey: ['usage'] });
        },
        onError: (err) => {
          upsert(`\n\n⚠️ ${err}`);
        },
      });
    } catch {
      upsert('\n\n⚠️ Connection failed.');
      setIsLoading(false);
      queryClient.invalidateQueries({ queryKey: ['usage'] });
    }
  }, [mode, isLoading, hasQuota, limits, queryClient]);

  return (
    <div className="flex flex-col h-full">
      {/* Mode selector */}
      <div className="flex gap-1 p-1 rounded-lg bg-muted/40 mb-1 shrink-0">
        {MODES.map(m => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-[11px] font-medium transition-all ${
              mode === m.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
            }`}
          >
            <m.icon className="h-3 w-3" />
            {m.label}
          </button>
        ))}
      </div>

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

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-auto space-y-3 min-h-0 mb-2">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-4 py-6">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Globe className="h-5 w-5 text-primary" />
            </div>
            <p className="text-xs text-muted-foreground text-center max-w-[200px]">
              Research any topic with AI — includes visuals, videos & quizzes
            </p>
            <div className="flex flex-wrap gap-1.5 justify-center max-w-[280px]">
              {SUGGESTED.map(s => (
                <button
                  key={s}
                  onClick={() => handleSearch(s)}
                  disabled={!hasQuota}
                  className="px-2.5 py-1 text-[10px] rounded-full border border-border hover:border-primary/30 hover:bg-primary/5 text-muted-foreground hover:text-foreground transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className="text-xs leading-relaxed">
            {msg.role === 'user' ? (
              <div className="flex items-start gap-2">
                <div className="h-5 w-5 rounded-md bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Search className="h-3 w-3 text-primary" />
                </div>
                <span className="font-medium text-foreground">{msg.content}</span>
              </div>
            ) : (
              <div className="pl-0.5">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Sparkles className="h-3 w-3 text-primary" />
                  <span className="text-[10px] uppercase tracking-wider font-medium text-primary/70">
                    {MODES.find(m => m.id === mode)?.label || 'Research'}
                  </span>
                </div>
                <div className="prose prose-sm max-w-none dark:prose-invert prose-headings:text-sm prose-headings:font-bold prose-p:text-xs prose-li:text-xs prose-p:text-muted-foreground prose-li:text-muted-foreground">
                  <EnhancedMessageContent content={msg.content} onFollowUp={handleSearch} />
                </div>
              </div>
            )}
          </div>
        ))}

        {isLoading && messages[messages.length - 1]?.role === 'user' && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin text-primary" />
            <span>Researching...</span>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="flex gap-2 pt-2 border-t border-border shrink-0">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch(input)}
          placeholder={hasQuota ? "Search a topic..." : "Limit tugadi..."}
          disabled={!hasQuota}
          className="flex-1 h-8 px-3 text-xs bg-muted/30 border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30 placeholder:text-muted-foreground/50 disabled:opacity-50"
        />
        <button
          onClick={() => handleSearch(input)}
          disabled={isLoading || !hasQuota}
          className="h-8 w-8 flex items-center justify-center rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shrink-0 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
