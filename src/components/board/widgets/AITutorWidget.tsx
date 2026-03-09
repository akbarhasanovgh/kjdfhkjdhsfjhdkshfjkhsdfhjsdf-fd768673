import { useState, useRef, useEffect, useCallback } from 'react';
import { streamFromEdgeFunction } from '@/lib/streamChat';
import { Send, Loader2, Sparkles, GraduationCap, User, Image as ImageIcon, Play, CheckCircle2, XCircle, ArrowRight, HelpCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { MathRenderer } from '@/components/learning/MathRenderer';

type Message = { role: 'user' | 'assistant'; content: string };

type WikiImage = {
  term: string;
  url: string;
  title: string;
  description?: string;
};

type QuizData = {
  question: string;
  options: { letter: string; text: string }[];
  answer: string;
  explanation: string;
};

const STARTERS = [
  "What is gravity?",
  "How do fractions work?",
  "Explain mitosis step by step",
  "What is photosynthesis?",
];

const wikiImageCache = new Map<string, WikiImage | null>();

async function fetchWikiImage(searchTerm: string): Promise<WikiImage | null> {
  const key = searchTerm.toLowerCase().trim();
  if (wikiImageCache.has(key)) return wikiImageCache.get(key) || null;
  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(searchTerm)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) { wikiImageCache.set(key, null); return null; }
    const data = await res.json();
    const imgUrl = data.thumbnail?.source || data.originalimage?.source;
    if (!imgUrl) { wikiImageCache.set(key, null); return null; }
    const highRes = imgUrl.replace(/\/\d+px-/, '/500px-');
    const result: WikiImage = {
      term: searchTerm,
      url: highRes || imgUrl,
      title: data.title || searchTerm,
      description: data.description || data.extract?.slice(0, 120),
    };
    wikiImageCache.set(key, result);
    return result;
  } catch {
    wikiImageCache.set(key, null);
    return null;
  }
}

// Fetch multiple wiki images for a term (main + related from page images)
async function fetchWikiImages(searchTerm: string): Promise<WikiImage[]> {
  const images: WikiImage[] = [];
  const main = await fetchWikiImage(searchTerm);
  if (main) images.push(main);

  // Try to get additional images from Wikipedia page images API
  try {
    const res = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(searchTerm)}&prop=images&imlimit=5&format=json&origin=*`
    );
    if (res.ok) {
      const data = await res.json();
      const pages = data.query?.pages;
      if (pages) {
        const page = Object.values(pages)[0] as any;
        const imgNames = (page?.images || [])
          .map((img: any) => img.title)
          .filter((t: string) => /\.(jpg|jpeg|png|svg)$/i.test(t) && !t.includes('Icon') && !t.includes('Logo') && !t.includes('Flag'))
          .slice(0, 2);

        for (const imgName of imgNames) {
          try {
            const imgRes = await fetch(
              `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(imgName)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=500&format=json&origin=*`
            );
            if (imgRes.ok) {
              const imgData = await imgRes.json();
              const imgPages = imgData.query?.pages;
              if (imgPages) {
                const imgPage = Object.values(imgPages)[0] as any;
                const info = imgPage?.imageinfo?.[0];
                if (info?.thumburl || info?.url) {
                  const desc = info.extmetadata?.ImageDescription?.value?.replace(/<[^>]*>/g, '')?.slice(0, 100);
                  images.push({
                    term: searchTerm,
                    url: info.thumburl || info.url,
                    title: imgName.replace('File:', '').replace(/\.[^.]+$/, '').replace(/_/g, ' '),
                    description: desc,
                  });
                }
              }
            }
          } catch { /* skip individual image errors */ }
        }
      }
    }
  } catch { /* skip additional images on error */ }

  return images;
}

function fixLatexDelimiters(text: string): string {
  let fixed = text.replace(
    /(?<!\\)\[\s*((?:[^\[\]]*(?:\\[a-zA-Z]+|[_^{}]|\\frac|\\text|\\rightarrow|\\cdot|\\left|\\right))[^\[\]]*)\s*\]/g,
    (match, math) => {
      if (match.includes('VISUAL:') || match.includes('YOUTUBE:') || match.includes('FOLLOWUP:') || match.includes('QUIZ') || match.includes('ANSWER:') || match.includes('EXPLAIN:')) return match;
      return `\\[${math.trim()}\\]`;
    }
  );
  fixed = fixed.replace(
    /(?<![\\])\(\s*((?:[^()]*(?:\\[a-zA-Z]+|[_^{}]))[^()]*)\s*\)(?![:])/g,
    (match, math) => {
      if (/^[^\\]*$/.test(math) && !/[_^{}]/.test(math)) return match;
      return `\\(${math.trim()}\\)`;
    }
  );
  return fixed;
}

function extractVisualMarkers(text: string): string[] {
  const regex = /\[VISUAL:([^\]]+)\]/g;
  const terms: string[] = [];
  let match;
  while ((match = regex.exec(text)) !== null) terms.push(match[1].trim());
  return terms;
}

function extractYouTubeMarkers(text: string): string[] {
  const regex = /\[YOUTUBE:([^\]]+)\]/g;
  const terms: string[] = [];
  let match;
  while ((match = regex.exec(text)) !== null) terms.push(match[1].trim());
  return terms;
}

function extractFollowUps(text: string): string[] {
  const regex = /\[FOLLOWUP:([^\]]+)\]/g;
  const items: string[] = [];
  let match;
  while ((match = regex.exec(text)) !== null) items.push(match[1].trim());
  return items;
}

function extractQuiz(text: string): QuizData | null {
  const quizMatch = text.match(/\[QUIZ\]([\s\S]*?)\[\/QUIZ\]/);
  if (!quizMatch) return null;
  const block = quizMatch[1];
  const lines = block.split('\n').map(l => l.trim()).filter(Boolean);

  const question = lines.find(l => l.endsWith('?') || (!l.startsWith('[') && lines.indexOf(l) === 0)) || lines[0] || '';
  const options: { letter: string; text: string }[] = [];
  const optRegex = /\[([A-D])\]\s*(.+)/;
  for (const line of lines) {
    const m = line.match(optRegex);
    if (m) options.push({ letter: m[1], text: m[2] });
  }
  const answerMatch = block.match(/\[ANSWER:([A-D])\]/);
  const explainMatch = block.match(/\[EXPLAIN:([^\]]+)\]/);

  if (!question || options.length < 2) return null;
  return {
    question,
    options,
    answer: answerMatch?.[1] || 'A',
    explanation: explainMatch?.[1] || '',
  };
}

function cleanContent(text: string): string {
  return text
    .replace(/\[VISUAL:[^\]]+\]\n?/g, '')
    .replace(/\[YOUTUBE:[^\]]+\]\n?/g, '')
    .replace(/\[FOLLOWUP:[^\]]+\]\n?/g, '')
    .replace(/\[QUIZ\][\s\S]*?\[\/QUIZ\]\n?/g, '');
}

/** Enhanced Wikipedia visual with multiple images */
function WikiVisualGallery({ term }: { term: string }) {
  const [images, setImages] = useState<WikiImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchWikiImages(term).then(imgs => {
      if (!cancelled) { setImages(imgs); setLoading(false); }
    });
    return () => { cancelled = true; };
  }, [term]);

  if (loading) {
    return (
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground py-1">
        <Loader2 className="h-3 w-3 animate-spin" />
        <span>Loading visuals...</span>
      </div>
    );
  }
  if (images.length === 0) return null;

  return (
    <div className="my-2 space-y-1.5">
      {images.length === 1 ? (
        <button onClick={() => setExpanded(expanded === 0 ? null : 0)} className="group relative rounded-lg overflow-hidden border border-border/50 hover:border-primary/30 transition-all w-full">
          <img src={images[0].url} alt={images[0].title} className={`w-full object-cover transition-all ${expanded === 0 ? 'max-h-[400px]' : 'max-h-[160px]'}`} loading="lazy" />
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-2 py-1.5">
            <div className="flex items-center gap-1">
              <ImageIcon className="h-2.5 w-2.5 text-white/80" />
              <span className="text-[9px] text-white/90 font-medium truncate">{images[0].title}</span>
            </div>
            {images[0].description && <span className="text-[8px] text-white/60 line-clamp-1">{images[0].description}</span>}
          </div>
        </button>
      ) : (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button key={i} onClick={() => setExpanded(expanded === i ? null : i)} className="relative rounded-lg overflow-hidden border border-border/50 hover:border-primary/30 transition-all shrink-0" style={{ width: expanded === i ? '100%' : '120px' }}>
              <img src={img.url} alt={img.title} className={`w-full object-cover transition-all ${expanded === i ? 'max-h-[300px]' : 'h-[80px]'}`} loading="lazy" />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-1.5 py-1">
                <span className="text-[8px] text-white/90 font-medium truncate block">{img.title}</span>
              </div>
            </button>
          ))}
        </div>
      )}
      <div className="text-[8px] text-muted-foreground/60 flex items-center gap-1">
        <ImageIcon className="h-2 w-2" /> Wikipedia · {images.length} image{images.length > 1 ? 's' : ''}
      </div>
    </div>
  );
}

/** YouTube video embed component */
function YouTubeEmbed({ searchQuery }: { searchQuery: string }) {
  const [videoId, setVideoId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showVideo, setShowVideo] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Use YouTube oEmbed-style search via noembed or direct search
    const searchYouTube = async () => {
      try {
        // Use YouTube search via a simple fetch to get the first result
        const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery + ' educational')}`;
        // Since we can't scrape YouTube, we'll use an alternative: invidious API
        const res = await fetch(`https://vid.puffyan.us/api/v1/search?q=${encodeURIComponent(searchQuery + ' educational')}&type=video&sort=relevance`);
        if (res.ok) {
          const data = await res.json();
          if (data?.[0]?.videoId && !cancelled) {
            setVideoId(data[0].videoId);
          }
        }
      } catch {
        // Fallback: construct a search-based embed
        // Can't get specific video without API, so we'll show a search link
      }
      if (!cancelled) setLoading(false);
    };
    searchYouTube();
    return () => { cancelled = true; };
  }, [searchQuery]);

  if (loading) {
    return (
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground py-1">
        <Play className="h-3 w-3" />
        <span>Finding video...</span>
      </div>
    );
  }

  if (!videoId) {
    // Fallback: show YouTube search link
    return (
      <a
        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="my-2 flex items-center gap-2 px-3 py-2 rounded-lg border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 transition-colors text-xs"
      >
        <Play className="h-4 w-4 text-red-500 shrink-0" />
        <div className="min-w-0">
          <span className="font-medium text-foreground block truncate">🎬 Watch: {searchQuery}</span>
          <span className="text-[10px] text-muted-foreground">Open on YouTube</span>
        </div>
      </a>
    );
  }

  return (
    <div className="my-2">
      {!showVideo ? (
        <button
          onClick={() => setShowVideo(true)}
          className="w-full relative rounded-lg overflow-hidden border border-red-500/20 hover:border-red-500/40 transition-all group"
        >
          <img
            src={`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`}
            alt={searchQuery}
            className="w-full h-[120px] object-cover"
          />
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/20 transition-colors">
            <div className="h-10 w-10 rounded-full bg-red-600 flex items-center justify-center shadow-lg">
              <Play className="h-5 w-5 text-white ml-0.5" />
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-2 py-1.5">
            <span className="text-[9px] text-white/90 font-medium truncate block">{searchQuery}</span>
            <span className="text-[8px] text-white/60">YouTube · tap to play</span>
          </div>
        </button>
      ) : (
        <div className="rounded-lg overflow-hidden border border-border">
          <iframe
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
            className="w-full aspect-video"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}
    </div>
  );
}

/** Quiz component */
function QuizBlock({ quiz, onAnswer }: { quiz: QuizData; onAnswer?: (correct: boolean) => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const isAnswered = selected !== null;
  const isCorrect = selected === quiz.answer;

  return (
    <div className="my-3 p-3 rounded-xl border-2 border-primary/20 bg-primary/5">
      <div className="flex items-center gap-1.5 mb-2">
        <HelpCircle className="h-3.5 w-3.5 text-primary" />
        <span className="text-[11px] font-bold text-primary">Quick Quiz!</span>
      </div>
      <p className="text-xs font-medium text-foreground mb-2">{quiz.question}</p>
      <div className="space-y-1.5">
        {quiz.options.map(opt => {
          const isThis = selected === opt.letter;
          const isRight = opt.letter === quiz.answer;
          let optClass = 'border-border/50 hover:border-primary/30 hover:bg-primary/5';
          if (isAnswered) {
            if (isRight) optClass = 'border-green-500/50 bg-green-500/10';
            else if (isThis && !isCorrect) optClass = 'border-red-500/50 bg-red-500/10';
            else optClass = 'border-border/30 opacity-60';
          }
          return (
            <button
              key={opt.letter}
              onClick={() => {
                if (!isAnswered) {
                  setSelected(opt.letter);
                  onAnswer?.(opt.letter === quiz.answer);
                }
              }}
              disabled={isAnswered}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-all ${optClass}`}
            >
              <span className={`text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${isAnswered && isRight ? 'bg-green-500 text-white' : isThis && !isCorrect ? 'bg-red-500 text-white' : 'bg-muted text-muted-foreground'}`}>
                {isAnswered && isRight ? '✓' : isThis && !isCorrect ? '✗' : opt.letter}
              </span>
              <span className="text-[11px] text-foreground">{opt.text}</span>
            </button>
          );
        })}
      </div>
      {isAnswered && (
        <div className={`mt-2 flex items-start gap-1.5 px-2 py-1.5 rounded-lg text-[10px] ${isCorrect ? 'bg-green-500/10 text-green-700 dark:text-green-400' : 'bg-red-500/10 text-red-700 dark:text-red-400'}`}>
          {isCorrect ? <CheckCircle2 className="h-3 w-3 shrink-0 mt-0.5" /> : <XCircle className="h-3 w-3 shrink-0 mt-0.5" />}
          <span>{isCorrect ? 'Correct! ' : 'Not quite. '}{quiz.explanation}</span>
        </div>
      )}
    </div>
  );
}

function hasMathContent(text: string): boolean {
  if (/\\[(\[]|\\[)\]]|\$/.test(text)) return true;
  if (/\[[^\[\]]*\\[a-zA-Z]+[^\[\]]*\]/.test(text)) return true;
  if (/\\[a-zA-Z]+/.test(text)) return true;
  return false;
}

function renderChildrenWithMath(children: React.ReactNode): React.ReactNode {
  if (!children) return children;
  if (typeof children === 'string') {
    if (hasMathContent(children)) return <MathRenderer text={children} />;
    return children;
  }
  if (Array.isArray(children)) {
    return children.map((child, i) => {
      if (typeof child === 'string') {
        if (hasMathContent(child)) return <MathRenderer key={i} text={child} />;
        return child;
      }
      return child;
    });
  }
  return children;
}

/** Renders markdown with KaTeX, visuals, YouTube, quiz, and follow-ups */
function EnhancedMessageContent({ content, onFollowUp }: { content: string; onFollowUp: (text: string) => void }) {
  const fixedContent = fixLatexDelimiters(content);
  const visualMarkers = extractVisualMarkers(fixedContent);
  const youtubeMarkers = extractYouTubeMarkers(fixedContent);
  const followUps = extractFollowUps(fixedContent);
  const quiz = extractQuiz(fixedContent);
  const cleanText = cleanContent(fixedContent);

  // Split by visual markers to interleave images
  const textParts = fixedContent.split(/\[VISUAL:[^\]]+\]\n?/);
  // We need to also handle YouTube markers within each text part
  // For simplicity, render clean text with inline visuals and YouTube

  // Build ordered content blocks
  type Block = { type: 'text'; value: string } | { type: 'visual'; term: string } | { type: 'youtube'; query: string };
  const blocks: Block[] = [];
  let remaining = fixedContent;

  // Remove quiz and followups from the main text
  remaining = remaining.replace(/\[QUIZ\][\s\S]*?\[\/QUIZ\]\n?/g, '');
  remaining = remaining.replace(/\[FOLLOWUP:[^\]]+\]\n?/g, '');

  const markerRegex = /\[(VISUAL|YOUTUBE):([^\]]+)\]\n?/g;
  let lastIndex = 0;
  let m;
  while ((m = markerRegex.exec(remaining)) !== null) {
    if (m.index > lastIndex) {
      blocks.push({ type: 'text', value: remaining.slice(lastIndex, m.index) });
    }
    if (m[1] === 'VISUAL') blocks.push({ type: 'visual', term: m[2].trim() });
    else blocks.push({ type: 'youtube', query: m[2].trim() });
    lastIndex = m.index + m[0].length;
  }
  if (lastIndex < remaining.length) {
    blocks.push({ type: 'text', value: remaining.slice(lastIndex) });
  }

  return (
    <>
      {blocks.map((block, i) => {
        if (block.type === 'visual') return <WikiVisualGallery key={`v-${i}`} term={block.term} />;
        if (block.type === 'youtube') return <YouTubeEmbed key={`yt-${i}`} searchQuery={block.query} />;
        if (!block.value.trim()) return null;
        return (
          <ReactMarkdown
            key={`t-${i}`}
            components={{
              p: ({ children }) => <p>{renderChildrenWithMath(children)}</p>,
              li: ({ children }) => <li>{renderChildrenWithMath(children)}</li>,
              strong: ({ children }) => <strong>{renderChildrenWithMath(children)}</strong>,
              em: ({ children }) => <em>{renderChildrenWithMath(children)}</em>,
              td: ({ children }) => <td>{renderChildrenWithMath(children)}</td>,
              th: ({ children }) => <th>{renderChildrenWithMath(children)}</th>,
            }}
          >
            {block.value.trim()}
          </ReactMarkdown>
        );
      })}

      {quiz && <QuizBlock quiz={quiz} />}

      {followUps.length > 0 && (
        <div className="mt-3 pt-2 border-t border-border/30">
          <span className="text-[9px] text-muted-foreground/70 font-medium uppercase tracking-wider mb-1.5 block">Learn more</span>
          <div className="flex flex-wrap gap-1.5">
            {followUps.map((fu, i) => (
              <button
                key={i}
                onClick={() => onFollowUp(fu)}
                className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] rounded-full border border-primary/20 bg-primary/5 hover:bg-primary/10 hover:border-primary/40 text-foreground transition-all"
              >
                <ArrowRight className="h-2.5 w-2.5 text-primary" />
                {fu}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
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
        body: { messages: newMessages.map(m => ({ role: m.role, content: m.content })) },
        onDelta: upsert,
        onDone: () => setIsLoading(false),
        onError: (err) => { upsert(`\n\n⚠️ ${err}`); setIsLoading(false); },
      });
    } catch {
      upsert('\n\n⚠️ Connection failed.');
      setIsLoading(false);
    }
  }, [messages, isLoading]);

  return (
    <div className="flex flex-col h-full">
      <div ref={scrollRef} className="flex-1 overflow-auto space-y-3 min-h-0 mb-2">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-4 py-6">
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <GraduationCap className="h-6 w-6 text-primary" />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-foreground mb-1">AI Tutor</p>
              <p className="text-xs text-muted-foreground max-w-[220px]">
                Ask me anything! I'll explain with steps, visuals, videos & quizzes 🎓📸🎬
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 justify-center max-w-[300px]">
              {STARTERS.map(s => (
                <button key={s} onClick={() => handleSend(s)} className="px-2.5 py-1.5 text-[10px] rounded-full border border-border hover:border-primary/30 hover:bg-primary/5 text-muted-foreground hover:text-foreground transition-all">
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
                    <EnhancedMessageContent content={msg.content} onFollowUp={handleSend} />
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
