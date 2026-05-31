import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useBoardStore } from '@/stores/boardStore';
import { Plus, Trash2, Layout as LayoutIcon, Lock, Search, Sparkles, Clock, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SidebarLayout } from '@/components/SidebarLayout';
import { useSEO } from '@/hooks/useSEO';
import { useSubscription, useIncrementUsage, useCheckUsageLimit } from '@/hooks/useSubscription';
import { useAuth } from '@/lib/auth';
import { toast } from 'sonner';
import { useBoardSync } from '@/hooks/useBoardSync';
import { useBoardTransition } from '@/lib/boardTransition';
import { motion } from 'framer-motion';

function BoardDashboardInner() {
  const boards = useBoardStore(s => s.boards);
  const createBoard = useBoardStore(s => s.createBoard);
  const deleteBoard = useBoardStore(s => s.deleteBoard);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [title, setTitle] = useState('');
  const [search, setSearch] = useState('');
  const { user } = useAuth();
  const { getLimits, tier } = useSubscription();
  const incrementUsage = useIncrementUsage();
  const checkLimit = useCheckUsageLimit();
  useBoardSync();
  useSEO({
    title: "Doska - O'quv doskasi",
    description: "Interaktiv o'quv doskasi: eslatmalar, videolar, vazifalar va boshqalar bilan o'rganishni samarali qiling.",
    keywords: "doska, whiteboard, o'quv doskasi, ta'lim, edupath",
  });

  const limits = getLimits();
  const boardsUsed = limits.boards_created.used;
  const boardsMax = limits.boards_created.max;
  const canCreate = boardsUsed < boardsMax;
  const usagePercent = Math.min(100, (boardsUsed / boardsMax) * 100);

  const handleCreate = async () => {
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
      const name = title.trim() || `Doska ${boards.length + 1}`;
      const id = createBoard(name);
      setTitle('');
      try {
        await incrementUsage.mutateAsync('boards_created');
      } catch (incErr) {
        // Non-fatal — the cloud-sync trigger will increment on first upsert.
        console.warn('[BoardDashboard] increment_usage failed (will be re-tried by sync trigger)', incErr);
      }
      navigate(`/learning/board/${id}`);
    } catch (err: any) {
      console.error('[BoardDashboard] handleCreate error', err);
      toast.error(err?.message || "Doska yaratishda xatolik yuz berdi");
    }
  };

  // Handoff from AI Advisor: ?topic=... pre-fills the board title once.
  // We don't auto-create (that would burn a usage slot silently);
  // we just seed the title so the user taps "Yarat" intentionally.
  const topicHandoffApplied = useRef(false);
  useEffect(() => {
    if (topicHandoffApplied.current) return;
    const topic = searchParams.get('topic');
    if (!topic) return;
    topicHandoffApplied.current = true;
    setTitle(topic.charAt(0).toUpperCase() + topic.slice(1));
    const next = new URLSearchParams(searchParams);
    next.delete('topic');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const filtered = boards.filter(b =>
    b.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SidebarLayout>
      <div className="relative min-h-screen overflow-hidden">
        {/* Ambient background glow */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-40 left-1/4 h-[460px] w-[460px] rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute -top-20 right-1/4 h-[400px] w-[400px] rounded-full bg-sky-500/10 blur-3xl" />
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          {/* Hero */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mb-8"
          >
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground mb-2">
              Doska
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-xl">
              Cheksiz kanvasda eslatma, video, vazifa va AI vositalarini birlashtiring.
            </p>
          </motion.div>

          {/* Create + usage card */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="relative rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 shadow-lg p-5 sm:p-6 mb-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-center gap-4">
              <div className="flex items-center gap-3 shrink-0">
                <div className="h-11 w-11 rounded-2xl bg-primary/10 ring-1 ring-inset ring-primary/20 flex items-center justify-center">
                  <LayoutIcon className="h-5 w-5 text-primary" strokeWidth={2.2} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Yangi doska</p>
                  <p className="text-xs text-muted-foreground">Bo'sh kanvasdan boshlang</p>
                </div>
              </div>

              <div className="flex-1 flex gap-2">
                <Input
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleCreate()}
                  placeholder="Doska nomi..."
                  className="h-11 rounded-xl border-border/70 bg-background/60 focus-visible:ring-primary/30"
                />
                <Button
                  onClick={handleCreate}
                  disabled={!canCreate || checkLimit.isPending || incrementUsage.isPending}
                  className="h-11 px-5 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold shrink-0 disabled:opacity-50"
                >
                  {!canCreate ? <Lock className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                  {!canCreate ? 'Limit' : 'Yaratish'}
                </Button>
              </div>

              {/* Usage chip */}
              <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-background/60 border border-border/60 shrink-0">
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Oylik</p>
                  <p className="text-sm font-bold text-foreground tabular-nums">{boardsUsed}/{boardsMax}</p>
                </div>
                <div className="relative h-9 w-9">
                  <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
                    <circle
                      cx="18" cy="18" r="15" fill="none"
                      stroke="hsl(var(--primary))"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={`${(usagePercent / 100) * 94.25} 94.25`}
                    />
                  </svg>
                </div>
              </div>
            </div>

            {!canCreate && (
              <div className="mt-4 px-4 py-3 rounded-xl bg-destructive/5 border border-destructive/20 text-sm text-destructive">
                <span className="font-semibold">Oylik limit tugadi.</span>{' '}
                {tier === 'free' ? 'Scholar rejasiga o\'ting (10 ta doska/oy).' :
                 tier === 'premium' ? 'Ivy rejasiga o\'ting (30 ta doska/oy).' :
                 'Keyingi oy yangilanadi.'}
              </div>
            )}
          </motion.div>

          {/* Search */}
          {boards.length > 0 && (
            <div className="relative mb-5">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Doskalar orasidan qidirish..."
                className="h-11 pl-11 rounded-2xl bg-card/60 backdrop-blur-xl border-border/60 focus-visible:ring-primary/30"
              />
            </div>
          )}

          {/* Board grid */}
          {boards.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="rounded-3xl bg-card/40 backdrop-blur-xl border border-dashed border-border/70 px-6 py-20 text-center"
            >
              <div className="h-16 w-16 mx-auto mb-5 rounded-2xl bg-primary/10 ring-1 ring-inset ring-primary/20 flex items-center justify-center">
                <LayoutIcon className="h-7 w-7 text-primary" strokeWidth={2} />
              </div>
              <h2 className="text-lg font-bold text-foreground mb-1.5">Hali doskalar yo'q</h2>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                Yuqoridagi forma orqali birinchi doskangizni yarating va o'rganishni boshlang.
              </p>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {filtered.map((board, i) => (
                <BoardCard
                  key={board.id}
                  board={board}
                  index={i}
                  onDelete={deleteBoard}
                />
              ))}
              {filtered.length === 0 && (
                <div className="col-span-full text-center py-12 text-sm text-muted-foreground">
                  Hech narsa topilmadi
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}

const TILES = [
  { bg: 'bg-primary/10', ring: 'ring-primary/20', icon: 'text-primary' },
];

function BoardCard({ board, index, onDelete }: { board: { id: string; title: string; updatedAt: string }; index: number; onDelete: (id: string) => void }) {
  const navigate = useNavigate();
  const cardRef = useRef<HTMLButtonElement>(null);
  const { setSourceRect, setTransitioning } = useBoardTransition();
  const tile = TILES[index % TILES.length];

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
        className="group relative w-full text-left rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 hover:border-border hover:shadow-lg transition-all p-5 overflow-hidden"
      >
        {/* Hover glow */}
        <div className={`absolute -top-12 -right-12 h-32 w-32 rounded-full ${tile.bg} blur-2xl opacity-0 group-hover:opacity-100 transition-opacity`} />

        <div className="relative flex items-start gap-3 mb-4">
          <div className={`h-11 w-11 shrink-0 rounded-xl ${tile.bg} ring-1 ring-inset ${tile.ring} flex items-center justify-center`}>
            <FileText className={`h-5 w-5 ${tile.icon}`} strokeWidth={2.2} />
          </div>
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
        </div>

        {/* Mini preview footer */}
        <div className="relative pt-3 border-t border-border/40 flex items-center justify-between">
          <span className="text-[11px] text-muted-foreground">Doskaga o'tish</span>
          <span className={`text-[11px] font-semibold ${tile.icon} opacity-0 group-hover:opacity-100 transition-opacity`}>
            Ochish →
          </span>
        </div>
      </button>
    </motion.div>
  );
}

// Subscription gate: free users get the locked preview view (with demo video).
// Scholar/Ivy (premium/elite) and admins go straight in.
// useSubscription already imported at top of file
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
