import { useBoardStore } from '@/stores/boardStore';
import { Youtube, FileText, Compass, StickyNote, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

const BLUE_TONE  = { bg: 'bg-primary/10',     ring: 'ring-primary/20',     icon: 'text-primary' };
const AMBER_TONE = { bg: 'bg-amber-500/10',   ring: 'ring-amber-500/20',   icon: 'text-amber-600 dark:text-amber-400' };
const QUICK_ADD = [
  { type: 'youtube' as const, icon: Youtube, label: 'YouTube', tone: BLUE_TONE },
  { type: 'notes' as const, icon: FileText, label: 'Eslatma', tone: AMBER_TONE },
  { type: 'sticky-note' as const, icon: StickyNote, label: 'Stiker', tone: BLUE_TONE },
];

export function EmptyBoard() {
  const addWidget = useBoardStore(s => s.addWidget);

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 px-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center max-w-md pointer-events-auto"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 ring-1 ring-inset ring-primary/20 mb-5">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <span className="text-[11px] font-semibold text-primary uppercase tracking-wider">Bo'sh kanvas</span>
        </div>
        <div className="h-16 w-16 rounded-2xl bg-primary/10 ring-1 ring-inset ring-primary/20 flex items-center justify-center mx-auto mb-5">
          <Compass className="h-7 w-7 text-primary" strokeWidth={2} />
        </div>
        <h2 className="text-lg font-bold text-foreground mb-1.5">O'rganishni boshlang</h2>
        <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
          Video, eslatma yoki stiker qo'shing. Yuqoridagi <span className="font-semibold text-foreground">Widget</span> tugmasi orqali barcha vositalarni ko'ring.
        </p>
        <div className="flex flex-wrap gap-2 justify-center">
          {QUICK_ADD.map(item => (
            <button
              key={item.type}
              onClick={() => addWidget(item.type)}
              className="group flex items-center gap-2 px-3.5 h-10 rounded-xl bg-card/60 backdrop-blur-xl border border-border/60 hover:border-border hover:bg-accent/30 transition-all text-sm font-medium text-foreground"
            >
              <span className={`h-6 w-6 rounded-lg ${item.tone.bg} ring-1 ring-inset ${item.tone.ring} flex items-center justify-center`}>
                <item.icon className={`h-3.5 w-3.5 ${item.tone.icon}`} strokeWidth={2.2} />
              </span>
              {item.label}
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
