import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useBoardStore } from '@/stores/boardStore';
import { Youtube, FileText, CheckSquare, Timer, StickyNote, Type, GraduationCap, Globe2, Atom, FlaskConical, BookA, Layers, Ruler, LineChart, PenLine, Calculator, Orbit, Hexagon, Play, Search, Sparkles, Plus, Check, Volume2, MoreHorizontal, Brain, BookOpen } from 'lucide-react';
import { WidgetType } from '@/types/board';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type Tone = {
  bg: string;
  ring: string;
  icon: string;
  solid: string;
  fill: string; // for preview accents (hex-style tailwind)
};

const TONES: Record<string, Tone> = {
  violet:  { bg: 'bg-violet-500/10',  ring: 'ring-violet-500/20',  icon: 'text-violet-500',  solid: 'bg-violet-500',  fill: 'fill-violet-500' },
  sky:     { bg: 'bg-sky-500/10',     ring: 'ring-sky-500/20',     icon: 'text-sky-500',     solid: 'bg-sky-500',     fill: 'fill-sky-500' },
  emerald: { bg: 'bg-emerald-500/10', ring: 'ring-emerald-500/20', icon: 'text-emerald-500', solid: 'bg-emerald-500', fill: 'fill-emerald-500' },
  amber:   { bg: 'bg-amber-500/10',   ring: 'ring-amber-500/20',   icon: 'text-amber-500',   solid: 'bg-amber-500',   fill: 'fill-amber-500' },
  rose:    { bg: 'bg-rose-500/10',    ring: 'ring-rose-500/20',    icon: 'text-rose-500',    solid: 'bg-rose-500',    fill: 'fill-rose-500' },
  indigo:  { bg: 'bg-indigo-500/10',  ring: 'ring-indigo-500/20',  icon: 'text-indigo-500',  solid: 'bg-indigo-500',  fill: 'fill-indigo-500' },
  teal:    { bg: 'bg-teal-500/10',    ring: 'ring-teal-500/20',    icon: 'text-teal-500',    solid: 'bg-teal-500',    fill: 'fill-teal-500' },
  pink:    { bg: 'bg-pink-500/10',    ring: 'ring-pink-500/20',    icon: 'text-pink-500',    solid: 'bg-pink-500',    fill: 'fill-pink-500' },
};

type WidgetEntry = { type: WidgetType; icon: typeof Youtube; title: string; desc: string; tone: keyof typeof TONES; group: string };

const WIDGETS: WidgetEntry[] = [
  { type: 'notes', icon: FileText, title: 'Eslatma', desc: 'Yozib boring', tone: 'sky', group: 'Asosiy' },
  { type: 'tasks', icon: CheckSquare, title: 'Vazifalar', desc: 'To-do ro\'yxat', tone: 'emerald', group: 'Asosiy' },
  { type: 'pomodoro', icon: Timer, title: 'Pomodoro', desc: 'Fokus taymer', tone: 'rose', group: 'Asosiy' },
  { type: 'focus', icon: Brain, title: 'Fokus rejimi', desc: 'Pomodoro + lofi musiqa', tone: 'violet', group: 'Asosiy' },
  { type: 'sticky-note', icon: StickyNote, title: 'Stiker', desc: 'Rangli yozuvlar', tone: 'amber', group: 'Asosiy' },
  { type: 'text', icon: Type, title: 'Matn', desc: 'Matn yorlig\'i', tone: 'indigo', group: 'Asosiy' },

  { type: 'youtube', icon: Youtube, title: 'YouTube', desc: 'Videolarni tomosha qiling', tone: 'rose', group: 'Media' },
  { type: 'wikipedia', icon: Globe2, title: 'Wikipedia', desc: 'Maqolalar va faktlar', tone: 'sky', group: 'Media' },
  { type: 'web-embed', icon: Globe2, title: 'Web Embed', desc: 'Istalgan saytni embed qiling', tone: 'teal', group: 'Media' },
  { type: 'course', icon: Play, title: 'Kurslar', desc: 'Video kurslarni o\'rganing', tone: 'pink', group: 'Media' },

  { type: 'sat-test', icon: GraduationCap, title: 'SAT Test', desc: 'College Board savollari', tone: 'sky', group: 'O\'rganish' },
  { type: 'dictionary', icon: BookA, title: 'Lug\'at', desc: 'Tarjima va talaffuz', tone: 'emerald', group: 'O\'rganish' },
  { type: 'flashcards', icon: Layers, title: 'Flashcards', desc: 'Kartochkalar', tone: 'violet', group: 'O\'rganish' },
  { type: 'essay', icon: PenLine, title: 'Insho Tahlili', desc: 'Yozing va AI tahlil qiling', tone: 'amber', group: 'O\'rganish' },
  { type: 'book', icon: BookOpen, title: 'Kitoblar', desc: 'Platforma kitoblarini o\'qing', tone: 'amber', group: 'O\'rganish' },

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
  const [hoveredType, setHoveredType] = useState<WidgetType | null>(null);

  // Reset hover when modal closes
  useEffect(() => {
    if (!open) {
      setHoveredType(null);
      setQuery('');
    }
  }, [open]);

  const handleAdd = (type: WidgetType) => {
    addWidget(type);
    onOpenChange(false);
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

  // Default preview = first widget in filtered list (or null)
  const previewType = hoveredType ?? filtered[0]?.type ?? null;
  const previewWidget = previewType ? WIDGETS.find(w => w.type === previewType) ?? null : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-4xl max-h-[85vh] flex flex-col p-0 rounded-3xl overflow-hidden border-border/60 bg-background/95 backdrop-blur-2xl">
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

        {/* Two-column layout: list + side preview (preview hidden < md) */}
        <div className="flex-1 min-h-0 flex">
          {/* Left: list */}
          <ScrollArea className="flex-1 min-h-0 md:border-r md:border-border/60">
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
                        const isPreviewing = hoveredType === w.type;
                        return (
                          <button
                            key={w.type}
                            onClick={() => handleAdd(w.type)}
                            onMouseEnter={() => setHoveredType(w.type)}
                            onFocus={() => setHoveredType(w.type)}
                            className={`group relative flex items-center gap-3 p-3 rounded-2xl border transition-all text-left active:scale-[0.98] ${
                              isPreviewing
                                ? 'bg-accent/40 border-border shadow-md'
                                : 'bg-card/60 border-border/60 hover:border-border hover:bg-accent/30 hover:shadow-md'
                            }`}
                          >
                            <div className={`relative h-10 w-10 shrink-0 rounded-xl ${tone.bg} ring-1 ring-inset ${tone.ring} flex items-center justify-center`}>
                              <w.icon className={`h-[18px] w-[18px] ${tone.icon}`} strokeWidth={2.2} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-foreground truncate">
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

          {/* Right: preview panel (md+) */}
          <div className="hidden md:flex w-[300px] shrink-0 flex-col p-5 bg-card/30">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-3 px-0.5">
              Ko'rinishi
            </p>
            <AnimatePresence mode="wait">
              {previewWidget ? (
                <motion.div
                  key={previewWidget.type}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="flex flex-col flex-1 min-h-0"
                >
                  {/* Mini preview canvas */}
                  <div className="relative rounded-2xl overflow-hidden bg-background/50 ring-1 ring-inset ring-border/60 aspect-[4/3] mb-3 flex items-center justify-center p-3">
                    <WidgetPreview type={previewWidget.type} tone={TONES[previewWidget.tone]} />
                  </div>

                  {/* Meta */}
                  <div className="flex items-start gap-2.5 mb-2">
                    <div className={`h-9 w-9 shrink-0 rounded-xl ${TONES[previewWidget.tone].bg} ring-1 ring-inset ${TONES[previewWidget.tone].ring} flex items-center justify-center`}>
                      <previewWidget.icon className={`h-4 w-4 ${TONES[previewWidget.tone].icon}`} strokeWidth={2.2} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{previewWidget.title}</p>
                      <p className="text-[11px] text-muted-foreground leading-snug">{previewWidget.desc}</p>
                    </div>
                  </div>

                  <div className="text-[11px] text-muted-foreground leading-relaxed mb-3 flex-1">
                    {LONG_DESC[previewWidget.type] ?? previewWidget.desc}
                  </div>

                  <button
                    onClick={() => handleAdd(previewWidget.type)}
                    className="w-full h-10 rounded-xl bg-violet-500 hover:bg-violet-500/90 text-white font-semibold text-sm flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    Doskaga qo'shish
                  </button>
                </motion.div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-muted-foreground">
                  Widget tanlang
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ----------------- Long descriptions ----------------- */
const LONG_DESC: Partial<Record<WidgetType, string>> = {
  notes: 'Boy matn muharriri bilan eslatma yarating. Sarlavha, ro\'yxat va matn formatlash mavjud.',
  tasks: 'Tezkor to-do ro\'yxati. Bajarilgan vazifalarni belgilang va kuzatib boring.',
  pomodoro: '25-daqiqali fokus taymer. Tanaffus va sessiya hisoblagichi.',
  focus: 'Fokus rejimi: Pomodoro taymer va lofi musiqa bir joyda. Hech narsa qayta o\'rnatilmaydi — yashirsangiz ham musiqa va vaqt davom etadi.',
  'sticky-note': 'Rangli yopishtir-stiker. Doskaga ranglar bilan tartiblang.',
  text: 'Erkin matn yorlig\'i. Sarlavha yoki izoh yozish uchun.',
  youtube: 'YouTube video yoki playlist embed. Ko\'rilgan vaqt avtomatik saqlanadi.',
  wikipedia: 'Wikipedia maqolalari, mundarija va rasm galereyasi bilan.',
  'web-embed': 'Istalgan veb-saytni iframe sifatida embed qiling.',
  course: 'Platforma kurslarini doskaga qo\'shing va o\'rganing.',
  'sat-test': 'College Board\'dan haqiqiy SAT savollari. AI ustoz qo\'llab-quvvatlaydi.',
  dictionary: 'So\'z tarjimasi, talaffuz, sinonim va misollar.',
  flashcards: 'Spaced repetition kartochkalar. O\'rganish samaradorligini oshiring.',
  essay: 'Insho yozing va AI orqali batafsil tahlil oling. Minimum 100 so\'z.',
  book: 'Platforma kitoblarini doskaga qo\'shing va o\'qing. Doskaning o\'zida yozib boring.',
  phet: 'PhET interaktiv fan simulyatsiyalari (fizika, kimyo, matematika).',
  'periodic-table': 'Barcha 118 element batafsil ma\'lumot bilan.',
  geogebra: 'GeoGebra: grafik, geometriya, 3D va kalkulyator vositalari.',
  desmos: 'Desmos grafik kalkulyator. Funksiyalarni vizualizatsiya qiling.',
  symbolab: 'Matematik masalalarni qadam-baqadam yechish.',
  ophysics: 'Fizika tushunchalarini interaktiv simulyatsiyalar bilan o\'rganing.',
  molviewer: '3D molekulyar vizualizatsiya va aylantirish.',
  molview: 'Molekulalar qurish va 3D ko\'rish vositasi.',
};

/* ----------------- Mini visual previews ----------------- */
function WidgetPreview({ type, tone }: { type: WidgetType; tone: Tone }) {
  switch (type) {
    case 'notes':
      return (
        <div className="w-full h-full rounded-lg bg-background border border-border/60 p-2.5 flex flex-col gap-1.5">
          <div className="h-1.5 w-2/3 rounded-full bg-foreground/70" />
          <div className="h-1 w-full rounded-full bg-foreground/20" />
          <div className="h-1 w-5/6 rounded-full bg-foreground/20" />
          <div className="h-1 w-4/6 rounded-full bg-foreground/20" />
          <div className="h-1 w-3/4 rounded-full bg-foreground/20" />
        </div>
      );
    case 'tasks':
      return (
        <div className="w-full h-full rounded-lg bg-background border border-border/60 p-2.5 flex flex-col gap-1.5">
          {[true, true, false, false].map((done, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <div className={`h-3 w-3 rounded-md flex items-center justify-center ${done ? tone.solid : 'border border-border bg-background'}`}>
                {done && <Check className="h-2 w-2 text-white" strokeWidth={3} />}
              </div>
              <div className={`h-1 rounded-full ${done ? 'w-1/2 bg-foreground/30' : 'w-2/3 bg-foreground/40'}`} />
            </div>
          ))}
        </div>
      );
    case 'pomodoro':
      return (
        <div className="relative w-full h-full flex items-center justify-center">
          <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90">
            <circle cx="50" cy="50" r="42" fill="none" stroke="hsl(var(--border))" strokeWidth="6" />
            <circle cx="50" cy="50" r="42" fill="none" className={tone.icon.replace('text-', 'stroke-')} strokeWidth="6" strokeLinecap="round" strokeDasharray="180 264" />
          </svg>
          <div className="absolute text-center">
            <div className="text-xl font-bold tabular-nums text-foreground">12:34</div>
            <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Fokus</div>
          </div>
        </div>
      );
    case 'focus':
      return (
        <div className="relative w-full h-full flex items-center justify-center">
          <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90">
            <circle cx="50" cy="50" r="42" fill="none" stroke="hsl(var(--border))" strokeWidth="6" />
            <circle cx="50" cy="50" r="42" fill="none" className={tone.icon.replace('text-', 'stroke-')} strokeWidth="6" strokeLinecap="round" strokeDasharray="220 264" />
          </svg>
          <div className="absolute text-center">
            <Brain className={`h-5 w-5 mx-auto ${tone.icon}`} />
            <div className="text-[9px] uppercase tracking-wider text-muted-foreground mt-0.5">Fokus + Lofi</div>
          </div>
        </div>
      );
    case 'sticky-note':
      return (
        <div className="w-full h-full flex items-center justify-center">
          <div className="rotate-[-3deg] w-32 h-28 rounded-md p-2.5 shadow-md flex flex-col gap-1" style={{ background: 'hsl(48, 96%, 80%)' }}>
            <div className="h-1.5 w-3/4 rounded-full bg-yellow-900/40" />
            <div className="h-1 w-full rounded-full bg-yellow-900/20" />
            <div className="h-1 w-5/6 rounded-full bg-yellow-900/20" />
            <div className="h-1 w-2/3 rounded-full bg-yellow-900/20" />
          </div>
        </div>
      );
    case 'text':
      return (
        <div className="w-full h-full flex items-center justify-center">
          <div className="text-2xl font-bold text-foreground tracking-tight">Aa</div>
        </div>
      );
    case 'youtube':
      return (
        <div className="w-full h-full rounded-lg bg-black flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-rose-500/30 to-rose-600/10" />
          <div className="relative h-12 w-12 rounded-full bg-rose-500 flex items-center justify-center shadow-lg">
            <Play className="h-5 w-5 text-white fill-white ml-0.5" />
          </div>
          <div className="absolute bottom-2 left-2 right-2 h-1 rounded-full bg-white/20 overflow-hidden">
            <div className="h-full w-1/3 bg-rose-500" />
          </div>
        </div>
      );
    case 'wikipedia':
      return (
        <div className="w-full h-full rounded-lg bg-background border border-border/60 p-2.5 flex flex-col gap-1.5">
          <div className="text-[10px] font-serif font-bold text-foreground">Wikipedia</div>
          <div className="h-1.5 w-2/3 rounded-full bg-foreground/60" />
          <div className="flex gap-1.5">
            <div className="h-10 w-10 rounded bg-sky-500/20 ring-1 ring-sky-500/30" />
            <div className="flex-1 flex flex-col gap-1 justify-center">
              <div className="h-1 w-full rounded-full bg-foreground/20" />
              <div className="h-1 w-5/6 rounded-full bg-foreground/20" />
              <div className="h-1 w-3/4 rounded-full bg-foreground/20" />
            </div>
          </div>
        </div>
      );
    case 'web-embed':
      return (
        <div className="w-full h-full rounded-lg bg-background border border-border/60 overflow-hidden flex flex-col">
          <div className="h-5 bg-card border-b border-border/60 flex items-center gap-1 px-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-rose-400" />
            <div className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <div className="ml-1 flex-1 h-2.5 rounded-sm bg-muted" />
          </div>
          <div className="flex-1 grid grid-cols-3 gap-1 p-1.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-sm bg-teal-500/10 ring-1 ring-inset ring-teal-500/20" />
            ))}
          </div>
        </div>
      );
    case 'course':
      return (
        <div className="w-full h-full rounded-lg bg-background border border-border/60 p-2.5 flex flex-col gap-2">
          <div className="aspect-video rounded bg-gradient-to-br from-pink-500/30 to-pink-600/10 flex items-center justify-center">
            <Play className="h-5 w-5 text-pink-500 fill-pink-500" />
          </div>
          <div className="h-1.5 w-3/4 rounded-full bg-foreground/40" />
          <div className="h-1 w-1/2 rounded-full bg-foreground/20" />
        </div>
      );
    case 'sat-test':
      return (
        <div className="w-full h-full rounded-lg bg-background border border-border/60 p-2.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <div className="text-[9px] font-bold text-sky-500">SAT • 1/27</div>
            <div className="text-[9px] tabular-nums text-muted-foreground">12:45</div>
          </div>
          <div className="h-1 w-1/4 rounded-full bg-sky-500" />
          <div className="h-1.5 w-full rounded-full bg-foreground/40 mt-1" />
          <div className="h-1 w-5/6 rounded-full bg-foreground/20" />
          <div className="grid grid-cols-1 gap-1 mt-1">
            {['A', 'B', 'C'].map(l => (
              <div key={l} className="flex items-center gap-1.5 px-1.5 h-4 rounded border border-border/60">
                <span className="text-[8px] font-bold text-muted-foreground">{l}</span>
                <div className="flex-1 h-0.5 rounded-full bg-foreground/10" />
              </div>
            ))}
          </div>
        </div>
      );
    case 'dictionary':
      return (
        <div className="w-full h-full rounded-lg bg-background border border-border/60 p-2.5 flex flex-col gap-1.5">
          <div className="text-sm font-bold text-foreground">o'rganish</div>
          <div className="text-[9px] italic text-muted-foreground">/ɔrgɑˈniʃ/ • fe'l</div>
          <div className="flex items-center gap-1">
            <Volume2 className="h-3 w-3 text-emerald-500" />
            <div className="h-0.5 flex-1 rounded-full bg-emerald-500/30" />
          </div>
          <div className="h-1 w-full rounded-full bg-foreground/20" />
          <div className="h-1 w-5/6 rounded-full bg-foreground/20" />
        </div>
      );
    case 'flashcards':
      return (
        <div className="w-full h-full flex items-center justify-center relative">
          <div className="absolute w-32 h-20 rounded-xl bg-violet-500/10 ring-1 ring-inset ring-violet-500/20 rotate-[-6deg] translate-x-2 translate-y-1" />
          <div className="absolute w-32 h-20 rounded-xl bg-violet-500/15 ring-1 ring-inset ring-violet-500/30 rotate-[3deg] -translate-x-1" />
          <div className="relative w-32 h-20 rounded-xl bg-card border border-border shadow-md flex items-center justify-center">
            <div className="text-base font-bold text-foreground">Word</div>
          </div>
        </div>
      );
    case 'essay':
      return (
        <div className="w-full h-full rounded-lg bg-background border border-border/60 p-2.5 flex flex-col gap-1">
          <div className="h-1.5 w-2/3 rounded-full bg-foreground/60" />
          <div className="h-1 w-full rounded-full bg-foreground/20" />
          <div className="h-1 w-5/6 rounded-full bg-foreground/20" />
          <div className="h-1 w-full rounded-full bg-foreground/20" />
          <div className="h-1 w-3/4 rounded-full bg-foreground/20" />
          <div className="mt-auto flex items-center gap-1.5 pt-1.5">
            <div className="px-1.5 h-3.5 rounded-full bg-amber-500/15 text-[8px] font-bold text-amber-600 dark:text-amber-400 flex items-center">142 so'z</div>
            <div className="ml-auto px-1.5 h-3.5 rounded-full bg-violet-500/15 text-[8px] font-bold text-violet-500 flex items-center gap-0.5">
              <Sparkles className="h-2 w-2" /> AI
            </div>
          </div>
        </div>
      );
    case 'phet':
      return (
        <div className="w-full h-full rounded-lg bg-gradient-to-br from-indigo-500/15 to-indigo-700/5 flex items-center justify-center relative">
          <Atom className="h-16 w-16 text-indigo-500/80" strokeWidth={1.5} />
          <div className="absolute bottom-2 right-2 h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
        </div>
      );
    case 'periodic-table':
      return (
        <div className="w-full h-full p-2 grid grid-cols-6 gap-0.5">
          {Array.from({ length: 24 }).map((_, i) => {
            const colors = ['bg-rose-500/20', 'bg-amber-500/20', 'bg-emerald-500/20', 'bg-sky-500/20', 'bg-violet-500/20', 'bg-pink-500/20'];
            return <div key={i} className={`rounded-sm ${colors[i % colors.length]}`} />;
          })}
        </div>
      );
    case 'geogebra':
    case 'desmos':
      return (
        <div className="w-full h-full rounded-lg bg-background border border-border/60 p-2 relative overflow-hidden">
          {/* Grid */}
          <svg viewBox="0 0 100 80" className="w-full h-full">
            {Array.from({ length: 11 }).map((_, i) => (
              <line key={`v${i}`} x1={i * 10} y1="0" x2={i * 10} y2="80" stroke="hsl(var(--border))" strokeWidth="0.3" />
            ))}
            {Array.from({ length: 9 }).map((_, i) => (
              <line key={`h${i}`} x1="0" y1={i * 10} x2="100" y2={i * 10} stroke="hsl(var(--border))" strokeWidth="0.3" />
            ))}
            <line x1="0" y1="40" x2="100" y2="40" stroke="hsl(var(--foreground))" strokeWidth="0.6" />
            <line x1="50" y1="0" x2="50" y2="80" stroke="hsl(var(--foreground))" strokeWidth="0.6" />
            {/* Sine wave */}
            <path d="M 0 40 Q 12 10, 25 40 T 50 40 T 75 40 T 100 40" fill="none" className={tone.icon.replace('text-', 'stroke-')} strokeWidth="1.5" />
          </svg>
        </div>
      );
    case 'symbolab':
    case 'ophysics':
      return (
        <div className="w-full h-full rounded-lg bg-background border border-border/60 p-3 flex items-center justify-center">
          <div className="text-center">
            <div className={`text-2xl font-serif italic ${tone.icon}`}>∫ x² dx</div>
            <div className="text-[10px] text-muted-foreground mt-1">= x³/3 + C</div>
          </div>
        </div>
      );
    case 'molviewer':
    case 'molview':
      return (
        <div className="w-full h-full rounded-lg bg-gradient-to-br from-emerald-500/10 to-amber-500/10 flex items-center justify-center relative">
          <svg viewBox="0 0 100 80" className="w-3/4 h-3/4">
            <line x1="20" y1="40" x2="50" y2="20" stroke="hsl(var(--foreground))" strokeWidth="1.5" />
            <line x1="50" y1="20" x2="80" y2="40" stroke="hsl(var(--foreground))" strokeWidth="1.5" />
            <line x1="50" y1="20" x2="50" y2="55" stroke="hsl(var(--foreground))" strokeWidth="1.5" />
            <circle cx="20" cy="40" r="7" className="fill-rose-500" />
            <circle cx="80" cy="40" r="7" className="fill-sky-500" />
            <circle cx="50" cy="20" r="8" className="fill-amber-500" />
            <circle cx="50" cy="55" r="6" className="fill-emerald-500" />
          </svg>
        </div>
      );
    default:
      return (
        <div className="w-full h-full rounded-lg bg-background border border-border/60 flex items-center justify-center">
          <MoreHorizontal className="h-6 w-6 text-muted-foreground" />
        </div>
      );
  }
}

// Suppress unused import warning for icons used only in JSX
