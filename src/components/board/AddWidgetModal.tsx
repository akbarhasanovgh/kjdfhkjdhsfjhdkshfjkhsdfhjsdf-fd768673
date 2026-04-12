import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useBoardStore } from '@/stores/boardStore';
import { YoutubeLogo, FileText, CheckSquare, Timer, Note, TextT, GraduationCap, MagnifyingGlass, BookOpen, Globe, Atom, Flask, BookBookmark, Stack, Ruler, ChartLine, Student, PenNib, Calculator, Planet, Hexagon, PlayCircle } from '@phosphor-icons/react';
import { WidgetType } from '@/types/board';
import { ScrollArea } from '@/components/ui/scroll-area';

const WIDGETS: { type: WidgetType; icon: React.ElementType; title: string; desc: string }[] = [
  { type: 'youtube', icon: YoutubeLogo, title: 'YouTube', desc: 'Videolarni tomosha qiling' },
  { type: 'notes', icon: FileText, title: 'Eslatma', desc: 'Yozib boring' },
  { type: 'tasks', icon: CheckSquare, title: 'Vazifalar', desc: 'To-do ro\'yxat' },
  { type: 'pomodoro', icon: Timer, title: 'Pomodoro', desc: 'Fokus taymer' },
  { type: 'sticky-note', icon: Note, title: 'Stiker', desc: 'Rangli yozuvlar' },
  { type: 'text', icon: TextT, title: 'Matn', desc: 'Matn yorlig\'i' },
  { type: 'ai-search', icon: MagnifyingGlass, title: 'Perplexity AI', desc: 'AI' },
  { type: 'wikipedia', icon: Globe, title: 'Wikipedia', desc: 'Maqolalar, rasmlar va faktlar' },
  { type: 'sat-test', icon: GraduationCap, title: 'SAT Test', desc: 'College Board savollarini yeching' },
  { type: 'phet', icon: Atom, title: 'PhET', desc: 'Interaktiv fan simulyatsiyalari' },
  { type: 'periodic-table', icon: Flask, title: 'Davriy jadval', desc: 'Barcha 118 element' },
  { type: 'dictionary', icon: BookBookmark, title: 'Lug\'at', desc: 'So\'z tarjimasi, talaffuz, sinonimlar' },
  { type: 'flashcards', icon: Stack, title: 'Flashcards', desc: 'Kartochkalar bilan o\'rganing' },
  { type: 'geogebra', icon: Ruler, title: 'GeoGebra', desc: 'Grafik, geometriya, 3D kalkulyator' },
  { type: 'desmos', icon: ChartLine, title: 'Desmos', desc: 'Grafik kalkulyator' },
  { type: 'khan-academy', icon: Student, title: 'Khan Academy', desc: 'Bepul darslar va mashqlar' },
  { type: 'essay', icon: PenNib, title: 'Insho Tahlili', desc: 'Insho yozing va AI tahlil qiling' },
  { type: 'web-embed', icon: Globe, title: 'Web Embed', desc: 'Istalgan saytni embed qiling' },
  { type: 'symbolab', icon: Calculator, title: 'Symbolab', desc: 'Matematik masalalarni qadam-baqadam yeching' },
  { type: 'ophysics', icon: Planet, title: 'oPhysics', desc: 'Interaktiv fizika simulyatsiyalari' },
  { type: 'molviewer', icon: Hexagon, title: '3D Molekula', desc: '3D molekulyar vizualizatsiya' },
  { type: 'molview', icon: Flask, title: 'MolView', desc: 'Molekula qurish va 3D ko\'rish' },
  { type: 'course', icon: PlayCircle, title: 'Kurslar', desc: 'Video kurslarni o\'rganing' },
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
      <DialogContent className="w-[calc(100vw-2rem)] max-w-lg max-h-[80vh] flex flex-col p-0 rounded-xl">
        <DialogHeader className="px-4 pt-4 pb-2 shrink-0">
          <DialogTitle className="text-base font-black uppercase">Widget qo'shish</DialogTitle>
        </DialogHeader>
        <ScrollArea className="flex-1 min-h-0 overflow-y-auto">
          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-2 px-4 pb-4">
            {WIDGETS.map(w => (
              <button
                key={w.type}
                onClick={() => handleAdd(w.type)}
                className="flex items-center gap-3 p-3 border-2 border-foreground/10 rounded-lg hover:border-foreground/40 hover:bg-secondary/50 transition-all text-left active:scale-[0.97]"
              >
                <div className="h-9 w-9 rounded-lg bg-accent/60 flex items-center justify-center shrink-0">
                  <w.icon className="h-4.5 w-4.5 text-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-foreground truncate">{w.title}</div>
                  <div className="text-[11px] text-muted-foreground leading-snug line-clamp-1">{w.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
