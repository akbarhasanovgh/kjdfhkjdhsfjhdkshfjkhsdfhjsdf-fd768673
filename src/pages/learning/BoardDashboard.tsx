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

  const templates: Array<{
    key: TemplateKey;
    icon: typeof LayoutIcon;
    title: string;
    subtitle: string;
    palette: {
      surface: string;
      chip: string;
      chipIcon: string;
      btn: string;
    };
    isPrimary?: boolean;
  }> = [
    {
      key: 'blank',
      icon: LayoutIcon,
      title: 'Bo\'sh doska',
      subtitle: 'Toza kanvasdan boshlang — chizing, yozing, qo\'shing',
      isPrimary: true,
      palette: {
        surface: 'bg-sky-50 border-sky-100 dark:bg-sky-950/40 dark:border-sky-900/60',
        chip: 'bg-sky-100 dark:bg-sky-900/60',
        chipIcon: 'text-sky-600 dark:text-sky-300',
        btn: 'bg-sky-500 hover:bg-sky-600 text-white shadow-[0_8px_20px_-8px_rgba(14,165,233,0.55)]',
      },
    },
    {
      key: 'sticky',
      icon: StickyNote,
      title: 'Stiker tahta',
      subtitle: 'Brainstorm va eslatmalar uchun',
      palette: {
        surface: 'bg-amber-50 border-amber-100 dark:bg-amber-950/40 dark:border-amber-900/60',
        chip: 'bg-amber-100 dark:bg-amber-900/60',
        chipIcon: 'text-amber-600 dark:text-amber-300',
        btn: 'bg-amber-500 hover:bg-amber-600 text-white shadow-[0_8px_20px_-8px_rgba(245,158,11,0.55)]',
      },
    },
    {
      key: 'kanban',
      icon: ListChecks,
      title: 'Kanban',
      subtitle: 'Vazifalarni ustunlarda boshqaring',
      palette: {
        surface: 'bg-emerald-50 border-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-900/60',
        chip: 'bg-emerald-100 dark:bg-emerald-900/60',
        chipIcon: 'text-emerald-600 dark:text-emerald-300',
        btn: 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-[0_8px_20px_-8px_rgba(16,185,129,0.55)]',
      },
    },
    {
      key: 'mindmap',
      icon: Lightbulb,
      title: 'Aql xaritasi',
      subtitle: 'G\'oyalarni bog\'lab tahlil qiling',
      palette: {
        surface: 'bg-violet-50 border-violet-100 dark:bg-violet-950/40 dark:border-violet-900/60',
        chip: 'bg-violet-100 dark:bg-violet-900/60',
        chipIcon: 'text-violet-600 dark:text-violet-300',
        btn: 'bg-violet-500 hover:bg-violet-600 text-white shadow-[0_8px_20px_-8px_rgba(139,92,246,0.55)]',
      },
    },
  ];

  return (
    <SidebarLayout>
      <div className="relative min-h-[calc(100vh-4rem)]">
        <div className="container-app max-w-6xl pt-[clamp(2rem,4vw,3rem)] pb-[clamp(2rem,4vw,3rem)]">
          {/* Templates grid — Miro-style picker */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {templates.map((t, idx) => {
              const Icon = t.icon;
              return (
                <motion.button
                  key={t.key}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + idx * 0.05, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -4 }}
                  onClick={() => handleCreate(t.key)}
                  disabled={!canCreate || checkLimit.isPending || incrementUsage.isPending}
                  className={cn(
                    "group relative overflow-hidden rounded-3xl border p-6 text-left transition-shadow duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_18px_44px_-22px_rgba(15,23,42,0.25)] disabled:opacity-60 disabled:cursor-not-allowed flex flex-col min-h-[260px]",
                    t.palette.surface,
                  )}
                >
                  <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center mb-5", t.palette.chip)}>
                    <Icon className={cn("h-6 w-6", t.palette.chipIcon)} strokeWidth={2.2} />
                  </div>

                  <h3 className="text-[20px] font-semibold tracking-[-0.03em] leading-[1.15] text-foreground">
                    {t.title}
                  </h3>
                  <p className="text-[13px] text-muted-foreground mt-2">{t.subtitle}</p>

                  <div className="mt-auto pt-6">
                    <span className={cn(
                      "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-2xl text-[13px] font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                      t.palette.btn,
                    )}>
                      {!canCreate ? <Lock className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      {!canCreate ? 'Limit' : 'Boshlash'}
                    </span>
                  </div>

                  {/* Mini canvas hint pattern */}
                  <div aria-hidden className="pointer-events-none absolute -bottom-6 -right-6 opacity-[0.06] dark:opacity-[0.12]">
                    <Icon className="h-32 w-32 text-foreground" strokeWidth={1} />
                  </div>
                </motion.button>
              );
            })}
          </div>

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
