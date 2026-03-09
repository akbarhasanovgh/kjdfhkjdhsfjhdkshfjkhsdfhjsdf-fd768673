import { useState, useRef } from 'react';
import { Calculator, Send, Loader2, RotateCcw, Copy, Check } from 'lucide-react';

interface QA {
  q: string;
  a: string;
  source: 'newton' | 'ai';
}

const NEWTON_OPS: Record<string, string> = {
  'simplify': 'Soddalashtirish',
  'factor': 'Faktorlash',
  'derive': 'Hosilasi',
  'integrate': 'Integrali',
  'zeroes': 'Ildizlari',
  'cos': 'cos',
  'sin': 'sin',
  'tan': 'tan',
  'log': 'log',
  'abs': 'abs',
};

async function tryNewton(expr: string): Promise<string | null> {
  // Detect operation keywords
  const lower = expr.toLowerCase().trim();
  let op = '';
  let expression = expr;

  for (const [key] of Object.entries(NEWTON_OPS)) {
    if (lower.startsWith(key + ' ') || lower.startsWith(key + '(')) {
      op = key;
      expression = expr.slice(key.length).trim().replace(/^\(/, '').replace(/\)$/, '');
      break;
    }
  }

  // Auto-detect common patterns
  if (!op) {
    if (/^[\d\s+\-*/^().]+$/.test(lower)) op = 'simplify';
    else if (lower.includes('derive') || lower.includes('derivative')) { op = 'derive'; expression = lower.replace(/derivative\s*(of)?|derive/i, '').trim(); }
    else if (lower.includes('integrate') || lower.includes('integral')) { op = 'integrate'; expression = lower.replace(/integral\s*(of)?|integrate/i, '').trim(); }
    else if (lower.includes('factor')) { op = 'factor'; expression = lower.replace(/factor/i, '').trim(); }
    else if (lower.includes('simplify')) { op = 'simplify'; expression = lower.replace(/simplify/i, '').trim(); }
  }

  if (!op || !expression) return null;

  try {
    const encoded = encodeURIComponent(expression);
    const res = await fetch(`https://newton.now.sh/api/v2/${op}/${encoded}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.result && data.result !== 'undefined') {
      return `${data.operation}: ${data.expression} = ${data.result}`;
    }
    return null;
  } catch {
    return null;
  }
}

async function askAI(question: string): Promise<string> {
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-tutor`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({
      messages: [
        { role: 'system', content: 'You are a concise math calculator. Give ONLY the direct answer in plain text. No markdown, no asterisks, no hashtags. For calculations give the numeric result. For concepts give a 1-2 sentence explanation. Always be brief.' },
        { role: 'user', content: question },
      ],
    }),
  });

  if (!res.ok) throw new Error('AI xatolik');

  const reader = res.body?.getReader();
  if (!reader) throw new Error('Stream yo\'q');

  let result = '';
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    for (const line of chunk.split('\n')) {
      if (!line.startsWith('data: ') || line === 'data: [DONE]') continue;
      try {
        const json = JSON.parse(line.slice(6));
        const delta = json.choices?.[0]?.delta?.content;
        if (delta) result += delta;
      } catch {}
    }
  }

  return result.trim() || 'Javob topilmadi';
}

export function WolframWidget({ widgetId }: { widgetId: string }) {
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<QA[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const solve = async () => {
    const q = query.trim();
    if (!q || loading) return;
    setLoading(true);
    try {
      // Try Newton API first (instant, free)
      const newtonResult = await tryNewton(q);
      if (newtonResult) {
        setHistory(prev => [{ q, a: newtonResult, source: 'newton' }, ...prev]);
      } else {
        // Fallback to AI
        const aiResult = await askAI(q);
        setHistory(prev => [{ q, a: aiResult, source: 'ai' }, ...prev]);
      }
      setQuery('');
    } catch (e: any) {
      setHistory(prev => [{ q, a: `Xatolik: ${e.message}`, source: 'ai' }, ...prev]);
    } finally {
      setLoading(false);
    }
  };

  const copyAnswer = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopied(idx);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div className="flex flex-col h-full bg-background text-foreground text-xs overflow-hidden">
      {/* Input */}
      <div className="p-2 border-b border-border">
        <div className="flex gap-1.5">
          <div className="relative flex-1">
            <Calculator className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && solve()}
              placeholder="2+2, derive x^2, integrate sin(x)..."
              className="w-full pl-7 pr-2 py-1.5 bg-secondary/50 border border-border rounded text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              disabled={loading}
            />
          </div>
          <button onClick={solve} disabled={loading}
            className="px-2.5 py-1.5 bg-primary text-primary-foreground rounded text-xs font-bold hover:opacity-90 disabled:opacity-50">
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          </button>
        </div>
        <div className="flex flex-wrap gap-1 mt-1.5">
          {['2^10', 'derive x^3', 'integrate x^2', 'factor x^2-1', 'sin(pi/4)'].map(ex => (
            <button key={ex} onClick={() => { setQuery(ex); }}
              className="px-1.5 py-0.5 bg-secondary/60 border border-border rounded text-[10px] text-muted-foreground hover:text-foreground hover:bg-secondary">
              {ex}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-2 space-y-2">
        {history.length === 0 && !loading && (
          <div className="text-center py-6 text-muted-foreground">
            <Calculator className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="font-bold text-sm">Matematik javoblar</p>
            <p className="text-[10px] mt-1">Matematik savol yozing — tezkor javob oling</p>
            <p className="text-[10px] mt-0.5">Newton API + AI qo'llab-quvvatlaydi</p>
          </div>
        )}

        {history.map((item, i) => (
          <div key={i} className="border border-border rounded overflow-hidden">
            <div className="px-2 py-1.5 bg-secondary/30 text-muted-foreground flex items-center gap-1">
              <Calculator className="h-3 w-3 shrink-0" />
              <span className="truncate">{item.q}</span>
            </div>
            <div className="px-2 py-2 flex items-start justify-between gap-2">
              <p className="text-sm font-mono leading-relaxed whitespace-pre-wrap flex-1">{item.a}</p>
              <button onClick={() => copyAnswer(item.a, i)}
                className="shrink-0 p-1 rounded hover:bg-secondary/50 text-muted-foreground hover:text-foreground">
                {copied === i ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
            <div className="px-2 pb-1">
              <span className="text-[9px] text-muted-foreground/60">
                {item.source === 'newton' ? '⚡ Newton API' : '🤖 AI'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
