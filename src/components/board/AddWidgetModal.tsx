import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useBoardStore } from '@/stores/boardStore';
import { Youtube, FileText, CheckSquare, Timer, StickyNote, Type, GraduationCap, FileType, BookOpen, Globe2, Atom, FlaskConical, BookA, Layers, Ruler, LineChart, PenLine, Calculator, Orbit, Hexagon, Play, Search, Sparkles } from 'lucide-react';
import { WidgetType } from '@/types/board';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { useMemo, useState } from 'react';

type Tone = {
  bg: string;
  ring: string;
  icon: string;
};

const TONES: Record<string, Tone> = {
  violet: { bg: 'bg-violet-500/10', ring: 'ring-violet-500/20', icon: 'text-violet-500' },
  sky: { bg: 'bg-sky-500/10', ring: 'ring-sky-500/20', icon: 'text-sky-500' },
  emerald: { bg: 'bg-emerald-500/10', ring: 'ring-emerald-500/20', icon: 'text-emerald-500' },
  amber: { bg: 'bg-amber-500/10', ring: 'ring-amber-500/20', icon: 'text-amber-500' },
  rose: { bg: 'bg-rose-500/10', ring: 'ring-rose-500/20', icon: 'text-rose-500' },
  indigo: { bg: 'bg-indigo-500/10', ring: 'ring-indigo-500/20', icon: 'text-indigo-500' },
  teal: { bg: 'bg-teal-500/10', ring: 'ring-teal-500/20', icon: 'text-teal-500' },
  pink: { bg: 'bg-pink-500/10', ring: 'ring-pink-500/20', icon: 'text-pink-500' },
};

type WidgetEntry = { type: WidgetType; icon: typeof Youtube; title: string; desc: string; tone: keyof typeof TONES; group: string };

const WIDGETS: WidgetEntry[] = [
  // Productivity
  { type: 'notes', icon: FileText, title: 'Eslatma', desc: 'Yozib boring', tone: 'sky', group: 'Asosiy' },
  { type: 'tasks', icon: CheckSquare, title: 'Vazifalar', desc: 'To-do ro\'yxat', tone: 'emerald', group: 'Asosiy' },
  { type: 'pomodoro', icon: Timer, title: 'Pomodoro', desc: 'Fokus taymer', tone: 'rose', group: 'Asosiy' },
  { type: 'sticky-note', icon: StickyNote, title: 'Stiker', desc: 'Rangli yozuvlar', tone: 'amber', group: 'Asosiy' },
  { type: 'text', icon: Type, title: 'Matn', desc: 'Matn yorlig\'i', tone: 'indigo', group: 'Asosiy' },

  // Media
  { type: 'youtube', icon: Youtube, title: 'YouTube', desc: 'Videolarni tomosha qiling', tone: 'rose', group: 'Media' },
  { type: 'wikipedia', icon: Globe2, title: 'Wikipedia', desc: 'Maqolalar va faktlar', tone: 'sky', group: 'Media' },
  { type: 'web-embed', icon: Globe2, title: 'Web Embed', desc: 'Istalgan saytni embed qiling', tone: 'teal', group: 'Media' },
  { type: 'course', icon: Play, title: 'Kurslar', desc: 'Video kurslarni o\'rganing', tone: 'pink', group: 'Media' },

  // Learning
  { type: 'sat-test', icon: GraduationCap, title: 'SAT Test', desc: 'College Board savollari', tone: 'sky', group: 'O\'rganish' },
  { type: 'dictionary', icon: BookA, title: 'Lug\'at', desc: 'Tarjima va talaffuz', tone: 'emerald', group: 'O\'rganish' },
  { type: 'flashcards', icon: Layers, title: 'Flashcards', desc: 'Kartochkalar', tone: 'violet', group: 'O\'rganish' },
  { type: 'essay', icon: PenLine, title: 'Insho Tahlili', desc: 'Yozing va AI tahlil qiling', tone: 'amber', group: 'O\'rganish' },

  // Science & Math
  { type: 'phet', icon: Atom, title: 'PhET', desc: 'Fan simulyatsiyalari', tone: 'indigo', group: 'Fan & Matematika' },
  { type: 'periodic-table', icon: FlaskConical, title: 'Davriy jadval', desc: '118 element', tone: 'rose', group: 'Fan & Matematika' },
  { type: 'geogebra', icon: Ruler, title: 'GeoGebra', desc: 'Grafik & geometriya', tone: 'teal', group: 'Fan & Matematika' },
  { type: 'desmos', icon: LineChart, title: 'Desmos', desc: 'Grafik kalkulyator', tone: 'sky', group: 'Fan & Matematika' },
  { type: 'symbolab', icon: Calculator, title: 'Symbolab', desc: 'Qadam-baqadam yechim', tone: 'violet', group: 'Fan & Matematika' },
  { type: 'ophysics', icon: Orbit, title: 'oPhysics', desc: 'Fizika simulyatsiyalari', tone: 'pink', group: 'Fan & Matematika' },
  { type: 'molviewer', icon: Hexagon, title: '3D Molekula', desc: 'Molekulyar vizualizatsiya', tone: 'emerald', group: 'Fan & Matematika' },
  { type: 'molview', icon: FlaskConical, title: 'MolView', desc: 'Molekula qurish', tone: 'amber', group: 'Fan & Matematika' },
];

const GROUP_ORDER = ['Asosiy', 'Media', 'O\'rganish', 'Fan & Matematika'];

interface AddWidgetModalProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function AddWidgetModal({ open, onOpenChange }: AddWidgetModalProps) {
  const addWidget = useBoardStore(s => s.addWidget);
  const [query, setQuery] = useState('');

  const handleAdd = (type: WidgetType) => {
    addWidget(type);
    onOpenChange(false);
    setQuery('');
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WIDGETS;
    return WIDGETS.filter(w =>
      w.title.toLowerCase().includes(q) || w.desc.toLowerCase().includes(q)
    );
  }, [query]);

  const grouped = useMemo(() => {
    const map = new Map<string, WidgetEntry[]>();
    for (const g of GROUP_ORDER) map.set(g, []);
    for (const w of filtered) {
      const arr = map.get(w.group) ?? [];
      arr.push(w);
      map.set(w.group, arr);
    }
    return Array.from(map.entries()).filter(([, arr]) => arr.length > 0);
  }, [filtered]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl max-h-[85vh] flex flex-col p-0 rounded-3xl overflow-hidden border-border/60 bg-background/95 backdrop-blur-2xl">
        {/* Ambient glow */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-3xl">
          <div className="absolute -top-24 left-1/3 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />
          <div className="absolute -top-10 right-1/4 h-48 w-48 rounded-full bg-sky-500/10 blur-3xl" />
        </div>

        <DialogHeader className="px-6 pt-6 pb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-violet-500/10 ring-1 ring-inset ring-violet-500/20 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-violet-500" strokeWidth={2.2} />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold tracking-tight">Widget qo'shish</DialogTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">Doskaga vositalar qo'shing</p>
            </div>
          </div>
        </DialogHeader>

        <div className="px-6 pb-3 shrink-0">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              autoFocus
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Widget qidirish..."
              className="h-10 pl-10 rounded-xl bg-card/60 border-border/60 focus-visible:ring-violet-500/30"
            />
          </div>
        </div>

        <ScrollArea className="flex-1 min-h-0">
          <div className="px-6 pb-6 space-y-5">
            {grouped.length === 0 ? (
              <div className="text-center py-12 text-sm text-muted-foreground">
                Hech narsa topilmadi
              </div>
            ) : (
              grouped.map(([group, items]) => (
                <div key={group}>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2.5 px-1">
                    {group}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {items.map(w => {
                      const tone = TONES[w.tone];
                      return (
                        <button
                          key={w.type}
                          onClick={() => handleAdd(w.type)}
                          className="group relative flex items-center gap-3 p-3 rounded-2xl bg-card/60 border border-border/60 hover:border-border hover:bg-accent/30 hover:shadow-md transition-all text-left active:scale-[0.98]"
                        >
                          <div className={`relative h-10 w-10 shrink-0 rounded-xl ${tone.bg} ring-1 ring-inset ${tone.ring} flex items-center justify-center`}>
                            <w.icon className={`h-[18px] w-[18px] ${tone.icon}`} strokeWidth={2.2} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold text-foreground truncate group-hover:text-foreground">
                              {w.title}
                            </div>
                            <div className="text-[11px] text-muted-foreground leading-snug truncate">
                              {w.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
