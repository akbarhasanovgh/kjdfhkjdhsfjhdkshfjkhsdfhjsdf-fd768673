import { useRef, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useBoardStore } from '@/stores/boardStore';
import {
  Plus, Trash2, Layout as LayoutIcon, Lock, Clock, ArrowRight,
} from 'lucide-react';
import { SidebarLayout } from '@/components/SidebarLayout';
import { useSEO } from '@/hooks/useSEO';
import { useSubscription, useIncrementUsage, useCheckUsageLimit } from '@/hooks/useSubscription';
import { useAuth } from '@/lib/auth';
import { toast } from 'sonner';
import { useBoardSync } from '@/hooks/useBoardSync';
import { useBoardTransition } from '@/lib/boardTransition';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

type TemplateKey = 'blank' | 'sticky' | 'kanban' | 'mindmap';

function BoardDashboardInner() {
  const boards = useBoardStore(s => s.boards);
  const createBoard = useBoardStore(s => s.createBoard);
  const deleteBoard = useBoardStore(s => s.deleteBoard);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { getLimits, tier } = useSubscription();
  const incrementUsage = useIncrementUsage();
  const checkLimit = useCheckUsageLimit();
  useBoardSync();
  useSEO({
    title: "Doska — O'quv doskasi",
    description: "Interaktiv o'quv doskasi: eslatmalar, videolar, vazifalar va boshqalar bilan o'rganishni samarali qiling.",
    keywords: "doska, whiteboard, o'quv doskasi, ta'lim, edupath",
  });

  const limits = getLimits();
  const boardsUsed = limits.boards_created.used;
  const boardsMax = limits.boards_created.max;
  const canCreate = boardsUsed < boardsMax;

  const handleCreate = useCallback(async (template: TemplateKey, presetTitle?: string) => {
    if (!user) {
      toast.error("Doska yaratish uchun tizimga kiring");
      navigate('/auth');
      return;
    }
    if (!canCreate) {
      toast.error(`Oylik limit tugadi (${boardsUsed}/${boardsMax}). Obunangizni yangilang.`);
      return;
    }
    try {
      const allowed = await checkLimit.mutateAsync('boards_created');
      if (!allowed) {
        toast.error(`Oylik limit tugadi. Obunangizni yangilang.`);
        return;
      }
      const defaults: Record<TemplateKey, string> = {
        blank: `Doska ${boards.length + 1}`,
        sticky: 'Stiker tahta',
        kanban: 'Kanban',
        mindmap: 'Aql xaritasi',
      };
      const name = (presetTitle || defaults[template]).trim();
      const id = createBoard(name);
      // Only count toward the monthly limit on successful creation.
      incrementUsage.mutate('boards_created');
      navigate(`/learning/board/${id}?template=${template}`);
    } catch (err: any) {
      console.error('[BoardDashboard] handleCreate error', err);
      toast.error(err?.message || "Doska yaratishda xatolik yuz berdi");
    }
  }, [user, canCreate, boardsUsed, boardsMax, checkLimit, boards.length, createBoard, navigate]);

  // Handoff from AI Advisor: ?topic=... pre-creates a blank board with that title.
  const topicHandoffApplied = useRef(false);
  useEffect(() => {
    if (topicHandoffApplied.current) return;
    const topic = searchParams.get('topic');
    if (!topic) return;
    topicHandoffApplied.current = true;
    const next = new URLSearchParams(searchParams);
    next.delete('topic');
    setSearchParams(next, { replace: true });
    handleCreate('blank', topic.charAt(0).toUpperCase() + topic.slice(1));
  }, [searchParams, setSearchParams, handleCreate]);

  return (
    <SidebarLayout>
      <div className="relative min-h-[calc(100vh-4rem)]">
        <div className="container-app max-w-5xl pt-[clamp(2rem,4vw,3rem)] pb-[clamp(2rem,4vw,3rem)]">
          {/* Single hero card — Bo'sh doska */}
          <motion.button
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -3 }}
            onClick={() => handleCreate('blank')}
            disabled={!canCreate || checkLimit.isPending || incrementUsage.isPending}
            className="group relative w-full overflow-hidden rounded-3xl border border-sky-100 dark:border-sky-900/60 bg-sky-50 dark:bg-sky-950/40 p-6 sm:p-10 md:p-14 text-left transition-shadow duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_24px_56px_-22px_rgba(15,23,42,0.28)] disabled:opacity-60 disabled:cursor-not-allowed flex flex-col md:flex-row md:items-center md:justify-between gap-6 md:gap-10 min-h-[200px] md:min-h-[240px]"
          >
            <div className="flex items-center gap-5 md:gap-7 min-w-0">
              <div className="h-14 w-14 md:h-20 md:w-20 rounded-2xl bg-sky-100 dark:bg-sky-900/60 flex items-center justify-center shrink-0">
                <LayoutIcon className="h-7 w-7 md:h-10 md:w-10 text-sky-600 dark:text-sky-300" strokeWidth={2} />
              </div>
              <h2 className="text-[26px] sm:text-[34px] md:text-[44px] font-semibold tracking-[-0.04em] leading-[1.05] text-foreground">
                Bo'sh doska
              </h2>
            </div>

            <span className={cn(
              "inline-flex items-center justify-center gap-2 h-14 md:h-16 px-7 md:px-9 rounded-2xl text-[15px] md:text-[17px] font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0",
              "bg-sky-500 hover:bg-sky-600 text-white shadow-[0_10px_24px_-10px_rgba(14,165,233,0.6)]",
            )}>
              {!canCreate ? <Lock className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
              {!canCreate ? 'Limit' : 'Doska yaratish'}
            </span>

            {/* Ambient hint */}
            <div aria-hidden className="pointer-events-none absolute -bottom-10 -right-10 opacity-[0.06] dark:opacity-[0.12]">
              <LayoutIcon className="h-48 w-48 text-foreground" strokeWidth={1} />
            </div>
          </motion.button>


          {/* Usage line */}
          <div className="mt-5 flex items-center justify-between gap-3 px-1 text-[12px] text-muted-foreground">
            <span>Doskalar (oylik): <span className="font-semibold text-foreground tabular-nums">{boardsUsed}/{boardsMax}</span></span>
            {!canCreate && (
              <span className="text-rose-500 font-semibold">
                {tier === 'free' ? "Scholar rejasi — 30 ta/oy" :
                 tier === 'premium' ? "Ivy rejasi — 70 ta/oy" :
                 "Keyingi oy yangilanadi"}
              </span>
            )}
          </div>

          {/* Existing boards */}
          {boards.length > 0 && (
            <div className="mt-12">
              <div className="flex items-baseline justify-between mb-4 px-1">
                <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-foreground">
                  Mening doskalarim
                </h2>
                <span className="text-[12px] text-muted-foreground tabular-nums">{boards.length}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {boards.map((board, i) => (
                  <BoardCard key={board.id} board={board} index={i} onDelete={deleteBoard} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}

function BoardCard({ board, index, onDelete }: { board: { id: string; title: string; updatedAt: string }; index: number; onDelete: (id: string) => void }) {
  const navigate = useNavigate();
  const cardRef = useRef<HTMLButtonElement>(null);
  const { setSourceRect, setTransitioning } = useBoardTransition();

  const handleClick = useCallback(() => {
    if (cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      setSourceRect(board.id, { top: rect.top, left: rect.left, width: rect.width, height: rect.height });
      setTransitioning(true);
      requestAnimationFrame(() => navigate(`/learning/board/${board.id}`));
    } else {
      navigate(`/learning/board/${board.id}`);
    }
  }, [board.id, navigate, setSourceRect, setTransitioning]);

  const updated = new Date(board.updatedAt);
  const dateStr = updated.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
    >
      <button
        ref={cardRef}
        onClick={handleClick}
        className="group relative w-full text-left rounded-2xl border border-border bg-card hover:border-primary hover:-translate-y-1 transition-all duration-300 p-5 overflow-hidden"
      >
        {/* Faux mini-canvas preview */}
        <div className="aspect-[16/9] rounded-xl bg-gradient-to-br from-muted/60 via-muted/30 to-transparent mb-4 relative overflow-hidden">
          <div className="absolute inset-0 opacity-50" style={{
            backgroundImage: 'radial-gradient(circle, hsl(var(--foreground) / 0.08) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }} />
          <div className="absolute top-3 left-3 h-6 w-12 rounded-md bg-amber-300/60 dark:bg-amber-400/40" />
          <div className="absolute top-4 left-20 h-3 w-16 rounded bg-sky-400/50 dark:bg-sky-400/40" />
          <div className="absolute bottom-3 right-3 h-8 w-8 rounded-full bg-emerald-400/50 dark:bg-emerald-400/40" />
        </div>

        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
              {board.title}
            </h3>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>{dateStr}</span>
            </div>
          </div>
          <div
            role="button"
            tabIndex={0}
            onClick={e => { e.stopPropagation(); onDelete(board.id); }}
            onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); onDelete(board.id); } }}
            className="h-7 w-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-all shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-primary transition-all mt-0.5" />
        </div>
      </button>
    </motion.div>
  );
}

// Subscription gate: free users get the locked preview view (with demo video).
// Scholar/Ivy (premium/elite) and admins go straight in.
import { BoardLockedView } from "@/components/BoardLockedView";
import { SidebarLayout as _BoardSidebarLayout } from "@/components/SidebarLayout";

export default function BoardDashboard() {
  const { isPremium, isLoading, isAdmin } = useSubscription();
  if (isLoading) {
    return <_BoardSidebarLayout><div className="min-h-[60vh]" /></_BoardSidebarLayout>;
  }
  if (!isPremium && !isAdmin) return <BoardLockedView />;
  return <BoardDashboardInner />;
}
