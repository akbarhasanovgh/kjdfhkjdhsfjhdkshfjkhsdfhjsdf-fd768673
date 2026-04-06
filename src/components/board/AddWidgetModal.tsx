import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useBoardStore } from '@/stores/boardStore';
import { Youtube, FileText, CheckSquare, Timer, StickyNote, Type, GraduationCap, FileType, Search, BookOpen, Globe2, Atom, FlaskConical, BookA, Layers, Ruler, LineChart, School, PenLine } from 'lucide-react';
import { WidgetType } from '@/types/board';
import { ScrollArea } from '@/components/ui/scroll-area';

const WIDGETS: { type: WidgetType; icon: typeof Youtube; title: string; desc: string }[] = [
  { type: 'youtube', icon: Youtube, title: 'YouTube', desc: 'Videolarni tomosha qiling' },
  { type: 'notes', icon: FileText, title: 'Eslatma', desc: 'Yozib boring' },
  { type: 'tasks', icon: CheckSquare, title: 'Vazifalar', desc: 'To-do ro\'yxat' },
  { type: 'pomodoro', icon: Timer, title: 'Pomodoro', desc: 'Fokus taymer' },
  { type: 'sticky-note', icon: StickyNote, title: 'Stiker', desc: 'Rangli yozuvlar' },
  { type: 'text', icon: Type, title: 'Matn', desc: 'Matn yorlig\'i' },
  // { type: 'pdf', icon: FileType, title: 'Hujjatlar', desc: 'PDF, PowerPoint, Word' }, // Temporarily disabled
  { type: 'ai-search', icon: Search, title: 'AI Qidiruv', desc: 'AI bilan tadqiqot' },
  { type: 'ai-tutor', icon: BookOpen, title: 'AI Tutor', desc: 'Shaxsiy o\'qituvchi' },
  { type: 'wikipedia', icon: Globe2, title: 'Wikipedia', desc: 'Maqolalar, rasmlar va faktlar' },
  { type: 'sat-test', icon: GraduationCap, title: 'SAT Test', desc: 'College Board savollarini yeching' },
  { type: 'phet', icon: Atom, title: 'PhET', desc: 'Interaktiv fan simulyatsiyalari' },
  { type: 'periodic-table', icon: FlaskConical, title: 'Davriy jadval', desc: 'Barcha 118 element' },
  { type: 'dictionary', icon: BookA, title: 'Lug\'at', desc: 'So\'z tarjimasi, talaffuz, sinonimlar' },
  { type: 'flashcards', icon: Layers, title: 'Flashcards', desc: 'Kartochkalar bilan o\'rganing' },
  { type: 'geogebra', icon: Ruler, title: 'GeoGebra', desc: 'Grafik, geometriya, 3D kalkulyator' },
  { type: 'desmos', icon: LineChart, title: 'Desmos', desc: 'Grafik kalkulyator' },
  { type: 'khan-academy', icon: School, title: 'Khan Academy', desc: 'Bepul darslar va mashqlar' },
  { type: 'essay', icon: PenLine, title: 'Insho Tahlili', desc: 'Insho yozing va AI tahlil qiling' },
  { type: 'web-embed', icon: Globe2, title: 'Web Embed', desc: 'Istalgan saytni embed qiling' },
];

interface AddWidgetModalProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function AddWidgetModal({ open, onOpenChange }: AddWidgetModalProps) {
  const addWidget = useBoardStore(s => s.addWidget);

  const handleAdd = (type: WidgetType) => {
    addWidget(type);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[85vh] flex flex-col p-0">
        <DialogHeader className="px-4 pt-4 pb-2 shrink-0">
          <DialogTitle className="text-base font-black uppercase">Widget qo'shish</DialogTitle>
        </DialogHeader>
        <ScrollArea className="flex-1 min-h-0 px-4 pb-4">
          <div className="grid grid-cols-2 gap-2">
            {WIDGETS.map(w => (
              <button
                key={w.type}
                onClick={() => handleAdd(w.type)}
                className="flex items-start gap-3 p-3 border-2 border-foreground/20 hover:border-foreground hover:bg-secondary/50 transition-all text-left active:scale-95"
              >
                <w.icon className="h-5 w-5 text-foreground mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-foreground truncate">{w.title}</div>
                  <div className="text-[11px] text-muted-foreground leading-snug line-clamp-2">{w.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
