import { useState, useRef, useEffect, useCallback } from 'react';
import { streamFromEdgeFunction } from '@/lib/streamChat';
import { Send, Loader2, Sparkles, GraduationCap, User, Image as ImageIcon, X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { MathRenderer } from '@/components/learning/MathRenderer';

type Message = { role: 'user' | 'assistant'; content: string };

type WikiImage = {
  term: string;
  url: string;
  title: string;
  description?: string;
};

const STARTERS = [
  "What is gravity?",
  "How do fractions work?",
  "Explain mitosis step by step",
  "What is photosynthesis?",
];

// Cache to avoid refetching the same Wikipedia images
const wikiImageCache = new Map<string, WikiImage | null>();

async function fetchWikiImage(searchTerm: string): Promise<WikiImage | null> {
  const key = searchTerm.toLowerCase().trim();
  if (wikiImageCache.has(key)) return wikiImageCache.get(key) || null;

  try {
    // Use Wikipedia API to get page summary with thumbnail
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(searchTerm)}`,
      { headers: { 'Accept': 'application/json' } }
    );
    if (!res.ok) {
      wikiImageCache.set(key, null);
      return null;
    }
    const data = await res.json();
    const imgUrl = data.thumbnail?.source || data.originalimage?.source;
    if (!imgUrl) {
      wikiImageCache.set(key, null);
      return null;
    }
    // Get higher res version by modifying thumbnail URL
    const highRes = imgUrl.replace(/\/\d+px-/, '/400px-');
    const result: WikiImage = {
      term: searchTerm,
      url: highRes || imgUrl,
      title: data.title || searchTerm,
      description: data.description || data.extract_html?.slice(0, 100),
    };
    wikiImageCache.set(key, result);
    return result;
  } catch {
    wikiImageCache.set(key, null);
    return null;
  }
}

/** Preprocess AI output to fix common LaTeX delimiter issues */
function fixLatexDelimiters(text: string): string {
  // Fix bare [ math ] blocks anywhere (not just on own line) - skip [VISUAL:...]
  // Match [...] containing LaTeX commands like \frac, \text, ^, _, etc.
  let fixed = text.replace(
    /(?<!\\)\[\s*((?:[^\[\]]*(?:\\[a-zA-Z]+|[_^{}]|\\frac|\\text|\\rightarrow|\\cdot|\\left|\\right))[^\[\]]*)\s*\]/g,
    (match, math) => {
      if (match.includes('VISUAL:')) return match;
      return `\\[${math.trim()}\\]`;
    }
  );
  // Also fix inline ( math ) that should be \( math \) - containing LaTeX commands
  fixed = fixed.replace(
    /(?<![\\])\(\s*((?:[^()]*(?:\\[a-zA-Z]+|[_^{}]))[^()]*)\s*\)(?![:])/g,
    (match, math) => {
      if (/^[^\\]*$/.test(math) && !/[_^{}]/.test(math)) return match;
      return `\\(${math.trim()}\\)`;
    }
  );
  return fixed;
}

/** Extract [VISUAL:term] markers from text */
function extractVisualMarkers(text: string): string[] {
  const regex = /\[VISUAL:([^\]]+)\]/g;
  const terms: string[] = [];
  let match;
  while ((match = regex.exec(text)) !== null) {
    terms.push(match[1].trim());
  }
  return terms;
}

/** Remove [VISUAL:term] markers from text for clean display */
function removeVisualMarkers(text: string): string {
  return text.replace(/\[VISUAL:[^\]]+\]\n?/g, '');
}

/** Inline image component for Wikipedia visuals */
function WikiVisual({ term }: { term: string }) {
  const [image, setImage] = useState<WikiImage | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchWikiImage(term).then(img => {
      if (!cancelled) {
        setImage(img);
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [term]);

  if (loading) {
    return (
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground py-1">
        <Loader2 className="h-3 w-3 animate-spin" />
        <span>Loading visual...</span>
      </div>
    );
  }

  if (!image) return null;

  return (
    <div className="my-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className="group relative rounded-lg overflow-hidden border border-border/50 hover:border-primary/30 transition-all w-full"
      >
        <img
          src={image.url}
          alt={image.title}
          className={`w-full object-cover transition-all ${expanded ? 'max-h-[400px]' : 'max-h-[140px]'}`}
          loading="lazy"
        />
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-2 py-1.5">
          <div className="flex items-center gap-1">
            <ImageIcon className="h-2.5 w-2.5 text-white/80" />
            <span className="text-[9px] text-white/90 font-medium truncate">{image.title}</span>
          </div>
          <span className="text-[8px] text-white/60">Wikipedia · tap to {expanded ? 'collapse' : 'expand'}</span>
        </div>
      </button>
    </div>
  );
}

/** Renders markdown with KaTeX math support and visual markers */
function MathAwareMarkdown({ content }: { content: string }) {
  // Fix LaTeX delimiters before processing
  const fixedContent = fixLatexDelimiters(content);

  // Split content by visual marker positions to interleave images
  const parts = fixedContent.split(/\[VISUAL:[^\]]+\]\n?/);
  const markers = extractVisualMarkers(fixedContent);

  return (
    <>
      {parts.map((part, i) => (
        <div key={i}>
          {part.trim() && (
            <ReactMarkdown
              components={{
                p: ({ children }) => <p>{renderChildrenWithMath(children)}</p>,
                li: ({ children }) => <li>{renderChildrenWithMath(children)}</li>,
                strong: ({ children }) => <strong>{renderChildrenWithMath(children)}</strong>,
                em: ({ children }) => <em>{renderChildrenWithMath(children)}</em>,
                td: ({ children }) => <td>{renderChildrenWithMath(children)}</td>,
                th: ({ children }) => <th>{renderChildrenWithMath(children)}</th>,
              }}
            >
              {part.trim()}
            </ReactMarkdown>
          )}
          {markers[i] && <WikiVisual term={markers[i]} />}
        </div>
      ))}
    </>
  );
}

function hasMathContent(text: string): boolean {
  // Check for standard delimiters: \( \) \[ \] $ $$
  if (/\\[(\[]|\\[)\]]|\$/.test(text)) return true;
  // Check for bare [math] blocks containing LaTeX commands
  if (/\[[^\[\]]*\\[a-zA-Z]+[^\[\]]*\]/.test(text)) return true;
  // Check for bare LaTeX commands with ^ or _ (like x^2, a_n)
  if (/\\[a-zA-Z]+/.test(text)) return true;
  return false;
}

function renderChildrenWithMath(children: React.ReactNode): React.ReactNode {
  if (!children) return children;
  if (typeof children === 'string') {
    if (hasMathContent(children)) {
      return <MathRenderer text={children} />;
    }
    return children;
  }
  if (Array.isArray(children)) {
    return children.map((child, i) => {
      if (typeof child === 'string') {
        if (hasMathContent(child)) {
          return <MathRenderer key={i} text={child} />;
        }
        return child;
      }
      return child;
    });
  }
  return children;
}

export function AITutorWidget({ widgetId }: { widgetId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const handleSend = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return;
    setInput('');
    const userMsg: Message = { role: 'user', content: text };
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

    try {
      await streamFromEdgeFunction({
        functionName: 'ai-tutor',
        body: {
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
        },
        onDelta: upsert,
        onDone: () => setIsLoading(false),
        onError: (err) => {
          upsert(`\n\n⚠️ ${err}`);
          setIsLoading(false);
        },
      });
    } catch {
      upsert('\n\n⚠️ Connection failed.');
      setIsLoading(false);
    }
  }, [messages, isLoading]);

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-auto space-y-3 min-h-0 mb-2">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-4 py-6">
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <GraduationCap className="h-6 w-6 text-primary" />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-foreground mb-1">AI Tutor</p>
              <p className="text-xs text-muted-foreground max-w-[220px]">
                Ask me anything! I'll explain with step-by-step visuals 🎓📸
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 justify-center max-w-[300px]">
              {STARTERS.map(s => (
                <button
                  key={s}
                  onClick={() => handleSend(s)}
                  className="px-2.5 py-1.5 text-[10px] rounded-full border border-border hover:border-primary/30 hover:bg-primary/5 text-muted-foreground hover:text-foreground transition-all"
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
              <div className="flex items-start gap-2 justify-end">
                <div className="bg-primary/10 rounded-xl rounded-tr-sm px-3 py-2 max-w-[85%]">
                  <span className="text-foreground">{msg.content}</span>
                </div>
                <div className="h-5 w-5 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                  <User className="h-3 w-3 text-muted-foreground" />
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="h-3 w-3 text-primary" />
                </div>
                <div className="bg-muted/30 rounded-xl rounded-tl-sm px-3 py-2 max-w-[85%]">
                  <div className="prose prose-sm max-w-none dark:prose-invert prose-headings:text-sm prose-headings:font-bold prose-p:text-xs prose-li:text-xs prose-p:text-muted-foreground prose-li:text-muted-foreground prose-img:rounded-lg">
                    <MathAwareMarkdown content={msg.content} />
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}

        {isLoading && messages[messages.length - 1]?.role === 'user' && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin text-primary" />
            <span>Thinking...</span>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="flex gap-2 pt-2 border-t border-border shrink-0">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend(input)}
          placeholder="Ask your tutor anything..."
          className="flex-1 h-8 px-3 text-xs bg-muted/30 border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-primary/30 placeholder:text-muted-foreground/50"
        />
        <button
          onClick={() => handleSend(input)}
          disabled={isLoading}
          className="h-8 w-8 flex items-center justify-center rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shrink-0 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
