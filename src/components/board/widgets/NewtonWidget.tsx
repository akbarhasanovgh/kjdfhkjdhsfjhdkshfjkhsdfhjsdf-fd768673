import { useState } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { Calculator, ArrowRight, Loader2, RotateCcw } from 'lucide-react';

const OPERATIONS = [
  { id: 'simplify', label: 'Soddalashtirish', desc: 'Ifodani soddalashtiradi', example: '2^2+2(2)' },
  { id: 'factor', label: 'Faktorizatsiya', desc: "Ko'paytuvchilarga ajratadi", example: 'x^2+2x' },
  { id: 'derive', label: 'Hosila', desc: 'Hosilani topadi', example: 'x^2+2x' },
  { id: 'integrate', label: 'Integral', desc: 'Integralni hisoblaydi', example: 'x^2+2x' },
  { id: 'zeroes', label: 'Ildizlar', desc: "Nolga teng bo'lgan nuqtalar", example: 'x^2+2x' },
  { id: 'tangent', label: 'Urinma', desc: 'Urinma chiziq tenglamasi', example: '2|x^3' },
  { id: 'area', label: 'Yuza', desc: "Egri chiziq ostidagi yuza", example: '2:4|x^3' },
  { id: 'cos', label: 'Kosinus', desc: 'cos(x) hisoblaydi', example: 'pi' },
  { id: 'sin', label: 'Sinus', desc: 'sin(x) hisoblaydi', example: '0' },
  { id: 'tan', label: 'Tangens', desc: 'tan(x) hisoblaydi', example: '0' },
  { id: 'arccos', label: 'Arkkosinus', desc: 'arccos(x) hisoblaydi', example: '1' },
  { id: 'arcsin', label: 'Arksinus', desc: 'arcsin(x) hisoblaydi', example: '0' },
  { id: 'arctan', label: 'Arktangens', desc: 'arctan(x) hisoblaydi', example: '0' },
  { id: 'abs', label: 'Modul', desc: '|x| hisoblaydi', example: '-1' },
  { id: 'log', label: 'Logarifm', desc: 'ln(x) hisoblaydi', example: '2' },
];

interface HistoryItem {
  op: string;
  expr: string;
  result: string;
}

export function NewtonWidget({ widgetId }: { widgetId: string }) {
  const widget = useBoardStore(s => s.widgets.find(w => w.id === widgetId));
  const updateWidget = useBoardStore(s => s.updateWidget);
  const [expression, setExpression] = useState('');
  const [selectedOp, setSelectedOp] = useState('simplify');
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const history: HistoryItem[] = widget?.config?.history || [];

  const calculate = async () => {
    if (!expression.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      // Newton API uses | instead of / in expressions
      const encoded = encodeURIComponent(expression.trim());
      const res = await fetch(`https://newton.now.sh/api/v2/${selectedOp}/${encoded}`);
      
      if (!res.ok) throw new Error('API xatosi');
      
      const data = await res.json();
      
      if (data.error) {
        setError(data.error);
      } else {
        const resultStr = String(data.result);
        setResult(resultStr);
        
        const newHistory: HistoryItem[] = [
          { op: selectedOp, expr: expression, result: resultStr },
          ...history.slice(0, 19),
        ];
        updateWidget(widgetId, { config: { ...widget?.config, history: newHistory } });
      }
    } catch {
      setError("Xatolik yuz berdi. Ifodani tekshiring.");
    } finally {
      setLoading(false);
    }
  };

  const opInfo = OPERATIONS.find(o => o.id === selectedOp);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-border shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <Calculator className="h-4 w-4 text-primary" />
          <span className="text-sm font-black">Newton Kalkulyator</span>
        </div>

        {/* Operation selector */}
        <div className="flex flex-wrap gap-1 mb-3">
          {OPERATIONS.map(op => (
            <button
              key={op.id}
              onClick={() => setSelectedOp(op.id)}
              className={`px-1.5 py-0.5 text-[9px] font-bold border transition-colors ${
                selectedOp === op.id
                  ? 'bg-foreground text-background border-foreground'
                  : 'bg-transparent text-foreground border-foreground/20 hover:border-foreground'
              }`}
            >
              {op.label}
            </button>
          ))}
        </div>

        {/* Description */}
        {opInfo && (
          <p className="text-[10px] text-muted-foreground mb-2">
            {opInfo.desc} · <span className="opacity-60">Masalan: <code className="bg-muted px-1">{opInfo.example}</code></span>
          </p>
        )}

        {/* Input */}
        <div className="flex gap-1.5">
          <input
            value={expression}
            onChange={e => setExpression(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && calculate()}
            placeholder={opInfo?.example || "Ifodani kiriting..."}
            className="flex-1 h-8 px-2.5 text-xs border-2 border-foreground/20 bg-background text-foreground focus:outline-none focus:border-foreground placeholder:text-muted-foreground font-mono"
          />
          <button
            onClick={calculate}
            disabled={loading || !expression.trim()}
            className="h-8 px-3 bg-foreground text-background hover:bg-foreground/80 disabled:opacity-40 transition-colors flex items-center gap-1"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Result */}
      {(result || error) && (
        <div className={`px-3 py-2.5 border-b border-border shrink-0 ${error ? 'bg-destructive/10' : 'bg-primary/5'}`}>
          {error ? (
            <p className="text-xs text-destructive">{error}</p>
          ) : (
            <div>
              <p className="text-[10px] text-muted-foreground mb-1">Natija:</p>
              <p className="text-lg font-black font-mono break-all">{result}</p>
            </div>
          )}
        </div>
      )}

      {/* History */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {history.length > 0 && (
          <div className="p-2">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Tarix</span>
              <button
                onClick={() => updateWidget(widgetId, { config: { ...widget?.config, history: [] } })}
                className="p-0.5 hover:bg-secondary rounded"
              >
                <RotateCcw className="h-3 w-3 text-muted-foreground" />
              </button>
            </div>
            <div className="space-y-1">
              {history.map((item, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setSelectedOp(item.op);
                    setExpression(item.expr);
                    setResult(item.result);
                  }}
                  className="w-full flex items-center gap-2 p-1.5 text-left border border-foreground/5 hover:border-foreground/20 transition-colors"
                >
                  <span className="text-[9px] font-bold bg-muted px-1 py-0.5 shrink-0">
                    {OPERATIONS.find(o => o.id === item.op)?.label || item.op}
                  </span>
                  <span className="text-[11px] font-mono truncate text-muted-foreground">{item.expr}</span>
                  <span className="text-[11px] font-mono font-bold ml-auto shrink-0">= {item.result}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {history.length === 0 && !result && !error && (
          <div className="flex flex-col items-center justify-center h-full text-center p-4">
            <Calculator className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">Ifodani kiriting va hisoblang</p>
            <p className="text-[10px] text-muted-foreground/60 mt-1">Hosila, integral, ildizlar va boshqalar</p>
          </div>
        )}
      </div>
    </div>
  );
}
