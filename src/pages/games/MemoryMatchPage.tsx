import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  RotateCcw,
  Trophy,
  Sparkles,
  Timer,
  Flame,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { useSEO } from "@/hooks/useSEO";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { fetchAllPages } from "@/lib/supabaseQuery";
import {
  playMatchChime,
  playWrongTap,
  playRoundUp,
  startAmbient,
  stopAmbient,
} from "@/lib/asmrSounds";

/**
 * So'z Juftliklari — flip-card memory match.
 * Modes:
 *   • Oson         — curated EN↔UZ word bank (kept original).
 *   • SAT          — admin SAT vocab (word ↔ definition).
 *   • IELTS        — admin IELTS vocab (word ↔ definition).
 *   • Mening so'zlarim — user_vocab_words (only those with a definition).
 * Plays infinitely: when all pairs are matched the deck reshuffles with NEW
 * words while preserving streak / score / round counters. Optional ambient
 * ASMR pad + soft chimes via Web Audio (no asset deps).
 */

type Mode = "easy" | "sat" | "ielts" | "mine";

type WordPair = {
  key: string; // unique within the source pool — used to dedupe across rounds
  term: string; // English headword (front of "term" card)
  match: string; // matching text (translation OR definition)
};

type Difficulty = {
  key: "easy" | "medium" | "hard";
  label: string;
  pairs: number;
  cols: string;
};

const DIFFICULTIES: Difficulty[] = [
  { key: "easy", label: "Oson", pairs: 6, cols: "grid-cols-3 sm:grid-cols-4" },
  { key: "medium", label: "O'rta", pairs: 8, cols: "grid-cols-4" },
  { key: "hard", label: "Qiyin", pairs: 12, cols: "grid-cols-4 sm:grid-cols-6" },
];

const MODES: { key: Mode; label: string; matchLabel: string }[] = [
  { key: "easy", label: "Oson", matchLabel: "UZ" },
  { key: "sat", label: "SAT", matchLabel: "DEF" },
  { key: "ielts", label: "IELTS", matchLabel: "DEF" },
  { key: "mine", label: "Mening so'zlarim", matchLabel: "DEF" },
];

/* ───────────── Easy bank (curated EN↔UZ) ───────────── */

const EASY_BANK: WordPair[] = [
  ["achieve", "erishmoq"],
  ["brave", "jasur"],
  ["create", "yaratmoq"],
  ["discover", "kashf etmoq"],
  ["explore", "o'rganmoq"],
  ["future", "kelajak"],
  ["growth", "o'sish"],
  ["honest", "halol"],
  ["improve", "yaxshilamoq"],
  ["journey", "sayohat"],
  ["knowledge", "bilim"],
  ["learn", "o'rganmoq"],
  ["memory", "xotira"],
  ["nature", "tabiat"],
  ["opportunity", "imkoniyat"],
  ["patience", "sabr"],
  ["question", "savol"],
  ["respect", "hurmat"],
  ["success", "muvaffaqiyat"],
  ["talent", "iste'dod"],
  ["unique", "noyob"],
  ["victory", "g'alaba"],
  ["wisdom", "donolik"],
  ["youth", "yoshlik"],
  ["friend", "do'st"],
  ["dream", "orzu"],
  ["courage", "jasorat"],
  ["kindness", "mehribonlik"],
].map(([term, match], i) => ({ key: `easy-${i}-${term}`, term, match }));

/* ───────────── Pool fetchers ───────────── */

function truncate(s: string, n = 90) {
  const t = s.trim().replace(/\s+/g, " ");
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
}

async function fetchExamPool(examType: "SAT" | "IELTS"): Promise<WordPair[]> {
  // Get all set ids for this exam (active or not — admins curate via is_active on sets)
  const { data: sets, error: setsErr } = await supabase
    .from("vocab_sets")
    .select("id")
    .ilike("exam_type", examType);
  if (setsErr) throw setsErr;
  if (!sets || sets.length === 0) return [];
  const setIds = sets.map((s) => s.id);

  const rows = await fetchAllPages<{
    id: string;
    word: string;
    definition: string | null;
  }>((from, to) =>
    supabase
      .from("vocab_words")
      .select("id, word, definition")
      .in("set_id", setIds)
      .range(from, to)
  );

  return rows
    .filter((r) => r.word && r.definition && r.definition.trim().length > 0)
    .map((r) => ({
      key: r.id,
      term: r.word,
      match: truncate(r.definition!),
    }));
}

async function fetchMinePool(userId: string): Promise<WordPair[]> {
  const rows = await fetchAllPages<{
    id: string;
    word: string;
    definition: string | null;
    uzbek_translation: string | null;
  }>((from, to) =>
    supabase
      .from("user_vocab_words")
      .select("id, word, definition, uzbek_translation")
      .eq("user_id", userId)
      .range(from, to)
  );

  return rows
    .filter((r) => {
      const hasDef = !!(r.definition && r.definition.trim().length > 0);
      const hasUz = !!(r.uzbek_translation && r.uzbek_translation.trim().length > 0);
      return r.word && (hasDef || hasUz);
    })
    .map((r) => ({
      key: r.id,
      term: r.word,
      match: truncate(
        r.uzbek_translation && r.uzbek_translation.trim().length > 0
          ? r.uzbek_translation
          : r.definition!
      ),
    }));
}

function usePool(mode: Mode) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["memory-pool", mode, user?.id],
    queryFn: async (): Promise<WordPair[]> => {
      if (mode === "easy") return EASY_BANK;
      if (mode === "sat") return fetchExamPool("SAT");
      if (mode === "ielts") return fetchExamPool("IELTS");
      if (mode === "mine") {
        if (!user) return [];
        return fetchMinePool(user.id);
      }
      return [];
    },
    staleTime: 10 * 60 * 1000,
    enabled: mode !== "mine" || !!user,
  });
}

/* ───────────── Card model ───────────── */

type Card = {
  id: string;
  pairId: number;
  text: string;
  side: "term" | "match";
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck(pool: WordPair[], pairs: number, used: Set<string>): {
  deck: Card[];
  chosen: WordPair[];
} {
  // Prefer items not yet used; if exhausted, recycle.
  let candidates = pool.filter((p) => !used.has(p.key));
  if (candidates.length < pairs) candidates = pool;
  const chosen = shuffle(candidates).slice(0, pairs);
  const deck: Card[] = [];
  chosen.forEach((p, i) => {
    deck.push({ id: `${i}-t-${p.key}`, pairId: i, text: p.term, side: "term" });
    deck.push({ id: `${i}-m-${p.key}`, pairId: i, text: p.match, side: "match" });
  });
  return { deck: shuffle(deck), chosen };
}

/* ───────────── Self-contained per-second timer ─────────────
 * Owns its own state so the parent (and entire game grid) does NOT re-render
 * every second. `resetKey` forces a reset on new rounds.
 */
function MatchTimer({ running, resetKey }: { running: boolean; resetKey: number }) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    setSecs(0);
  }, [resetKey]);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return <>{m}:{s.toString().padStart(2, "0")}</>;
}

/* ───────────── Component ───────────── */

export default function MemoryMatchPage() {
  useSEO({
    title: "So'z Juftliklari — O'yinlar — EduPath",
    description: "So'zlarni juftlab toping. SAT, IELTS va o'z so'zlaringiz bilan o'ynang.",
  });

  const [mode, setMode] = useState<Mode>("easy");
  const [difficulty, setDifficulty] = useState<Difficulty>(DIFFICULTIES[0]);
  const { data: pool = [], isLoading: poolLoading } = usePool(mode);

  const usedKeysRef = useRef<Set<string>>(new Set());
  const [deck, setDeck] = useState<Card[]>([]);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  // `seconds` is intentionally not parent state — see <MatchTimer /> below.
  // We use roundKey to reset the timer when a new round starts.
  const [roundKey, setRoundKey] = useState(0);
  const [running, setRunning] = useState(false);
  const [wrongFlash, setWrongFlash] = useState<string[]>([]);

  // Persistent across rounds in the same session
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [totalMatched, setTotalMatched] = useState(0);

  const [soundOn, setSoundOn] = useState(false);

  const matchLabel = useMemo(
    () => MODES.find((m) => m.key === mode)?.matchLabel ?? "DEF",
    [mode]
  );

  const totalPairs = difficulty.pairs;
  const isComplete = matched.size === totalPairs && totalPairs > 0;
  const poolEmpty = !poolLoading && pool.length === 0;
  const poolTooSmall = !poolLoading && pool.length > 0 && pool.length < totalPairs;

  /* Build deck whenever pool / difficulty / mode changes meaningfully. */
  const dealNewRound = useCallback(
    (opts?: { resetUsed?: boolean }) => {
      if (pool.length === 0) {
        setDeck([]);
        return;
      }
      if (opts?.resetUsed) usedKeysRef.current = new Set();
      const { deck: nextDeck, chosen } = buildDeck(
        pool,
        Math.min(difficulty.pairs, pool.length),
        usedKeysRef.current
      );
      // If we recycled because pool < used, clear used after recycling.
      if (chosen.some((c) => usedKeysRef.current.has(c.key))) {
        usedKeysRef.current = new Set();
      }
      chosen.forEach((c) => usedKeysRef.current.add(c.key));
      setDeck(nextDeck);
      setFlipped([]);
      setMatched(new Set());
      setMoves(0);
      setRoundKey((k) => k + 1);
      setRunning(false);
      setWrongFlash([]);
    },
    [pool, difficulty.pairs]
  );

  // Reset everything when mode changes (new session per mode)
  useEffect(() => {
    usedKeysRef.current = new Set();
    setRound(1);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setTotalMatched(0);
  }, [mode]);

  // (Re)deal when pool / difficulty become ready
  useEffect(() => {
    dealNewRound({ resetUsed: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, difficulty.pairs]);

  // Timer is now isolated in <MatchTimer /> — see render below. No parent
  // re-renders per second.

  // Auto-advance to next round when complete (infinite play)
  useEffect(() => {
    if (!isComplete) return;
    if (soundOn) playRoundUp();
    const t = window.setTimeout(() => {
      setRound((r) => r + 1);
      dealNewRound({ resetUsed: false });
    }, 1600);
    return () => clearTimeout(t);
  }, [isComplete, dealNewRound, soundOn]);

  // Sound toggle wiring
  const toggleSound = useCallback(() => {
    setSoundOn((on) => {
      const next = !on;
      if (next) startAmbient();
      else stopAmbient();
      return next;
    });
  }, []);

  // Stop ambient on unmount
  useEffect(() => () => stopAmbient(), []);

  const onFlip = (card: Card) => {
    if (flipped.includes(card.id)) return;
    if (matched.has(card.pairId)) return;
    if (flipped.length >= 2) return;
    if (!running) setRunning(true);

    const next = [...flipped, card.id];
    setFlipped(next);

    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [aId, bId] = next;
      const a = deck.find((c) => c.id === aId)!;
      const b = deck.find((c) => c.id === bId)!;
      const isMatch = a.pairId === b.pairId && a.side !== b.side;

      if (isMatch) {
        if (soundOn) playMatchChime();
        window.setTimeout(() => {
          setMatched((prev) => new Set(prev).add(a.pairId));
          setFlipped([]);
          setStreak((s) => {
            const ns = s + 1;
            setBestStreak((b) => Math.max(b, ns));
            // Score: 10 base + streak bonus (capped a bit)
            setScore((sc) => sc + 10 + Math.min(ns, 10));
            return ns;
          });
          setTotalMatched((t) => t + 1);
        }, 380);
      } else {
        if (soundOn) playWrongTap();
        setWrongFlash(next);
        setStreak(0);
        window.setTimeout(() => {
          setFlipped([]);
          setWrongFlash([]);
        }, 850);
      }
    }
  };

  // Time label is rendered by <MatchTimer /> below; no parent re-render per second.

  return (
    <SidebarLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6">
          <Link to="/games">
            <Button variant="ghost" size="sm" className="rounded-full -ml-2 gap-2">
              <ArrowLeft className="h-4 w-4" />
              <span className="text-[13px] font-medium">O'yinlar</span>
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleSound}
              className="rounded-full gap-2"
              aria-label={soundOn ? "Ovozni o'chirish" : "Ovozni yoqish"}
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              {soundOn ? "Ovoz yoniq" : "Ovoz"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => dealNewRound({ resetUsed: true })}
              className="rounded-full gap-2"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Qaytadan
            </Button>
          </div>
        </div>

        {/* Title */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.04em]">
            So'z <span className="text-primary">Juftliklari</span>
          </h1>
          <p className="mt-2 text-[14px] text-muted-foreground">
            Kartochkalarni aylantiring. Barcha juftliklarni topsangiz, o'yin yangi so'zlar bilan davom etadi.
          </p>
        </div>

        {/* Mode picker */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 mb-3 w-fit">
          {MODES.map((m) => (
            <button
              key={m.key}
              onClick={() => setMode(m.key)}
              className={cn(
                "px-3 py-1.5 rounded-full text-[12.5px] font-medium transition-all whitespace-nowrap",
                mode === m.key
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* HUD */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card/60 backdrop-blur-xl border border-border/60">
            <Timer className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-[12.5px] font-semibold tabular-nums"><MatchTimer running={running && !isComplete} resetKey={roundKey} /></span>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-[12.5px]">
            <span className="text-muted-foreground">Raund:</span>{" "}
            <span className="font-semibold tabular-nums">{round}</span>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-[12.5px]">
            <span className="text-muted-foreground">Ball:</span>{" "}
            <span className="font-semibold tabular-nums">{score}</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-[12.5px]">
            <Flame
              className={cn(
                "h-3.5 w-3.5 transition-colors",
                streak > 0 ? "text-amber-500" : "text-muted-foreground"
              )}
            />
            <span className="text-muted-foreground">Ketma-ket:</span>{" "}
            <span className="font-semibold tabular-nums">{streak}</span>
            <span className="text-muted-foreground">/ rekord {bestStreak}</span>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-[12.5px]">
            <span className="text-muted-foreground">Topildi:</span>{" "}
            <span className="font-semibold tabular-nums">
              {matched.size}/{totalPairs}
            </span>
          </div>

          {/* Difficulty switcher */}
          <div className="ml-auto flex items-center gap-1 p-1 rounded-full bg-card/60 backdrop-blur-xl border border-border/60">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.key}
                onClick={() => setDifficulty(d)}
                className={cn(
                  "px-3 py-1 rounded-full text-[12px] font-medium transition-all",
                  difficulty.key === d.key
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Empty / loading states for dynamic pools */}
        {poolLoading && (
          <div className="rounded-2xl border border-border/60 bg-card/60 p-6 text-center text-[13px] text-muted-foreground">
            So'zlar yuklanmoqda…
          </div>
        )}

        {!poolLoading && poolEmpty && (
          <div className="rounded-2xl border border-border/60 bg-card/60 p-6 text-center">
            <p className="text-[14px] text-foreground font-medium mb-1">
              {mode === "mine"
                ? "Sizda ta'rifli (definitionli) so'zlar topilmadi."
                : "Bu rejim uchun so'zlar topilmadi."}
            </p>
            <p className="text-[12.5px] text-muted-foreground">
              {mode === "mine" ? (
                <>
                  Avval{" "}
                  <Link to="/learning/vocabulary" className="underline">
                    Lug'at
                  </Link>
                  ga so'z qo'shing.
                </>
              ) : (
                "Boshqa rejimni tanlang."
              )}
            </p>
          </div>
        )}

        {!poolLoading && !poolEmpty && poolTooSmall && (
          <div className="rounded-2xl border border-border/60 bg-card/60 p-3 mb-3 text-[12.5px] text-muted-foreground text-center">
            Faqat {pool.length} ta so'z mavjud — kichikroq qiyinlik avtomatik tanlandi.
          </div>
        )}

        {/* Board */}
        {!poolLoading && pool.length > 0 && (
          <div className={cn("grid gap-2.5 sm:gap-3", difficulty.cols)}>
            {deck.map((card) => {
              const isFlipped = flipped.includes(card.id) || matched.has(card.pairId);
              const isMatched = matched.has(card.pairId);
              const isWrong = wrongFlash.includes(card.id);

              return (
                <FlipTile
                  key={card.id}
                  card={card}
                  matchLabel={matchLabel}
                  flipped={isFlipped}
                  matched={isMatched}
                  wrong={isWrong}
                  onClick={() => onFlip(card)}
                />
              );
            })}
          </div>
        )}

        {/* Round-complete celebratory toast (modal-lite, non-blocking) */}
        <AnimatePresence>
          {isComplete && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3.5 rounded-2xl bg-card/95 backdrop-blur-xl border border-border shadow-2xl flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center">
                <Trophy className="h-5 w-5 text-primary" />
              </div>
              <div className="text-left">
                <div className="text-[13.5px] font-semibold tracking-tight">
                  Raund {round} tugadi!
                </div>
                <div className="text-[11.5px] text-muted-foreground">
                  Yangi so'zlar tarqatilmoqda…
                </div>
              </div>
              <Sparkles className="h-4 w-4 text-primary ml-1" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </SidebarLayout>
  );
}

/* ─── Flip tile ─────────────────────────────────────────────── */

function FlipTile({
  card,
  matchLabel,
  flipped,
  matched,
  wrong,
  onClick,
}: {
  card: Card;
  matchLabel: string;
  flipped: boolean;
  matched: boolean;
  wrong: boolean;
  onClick: () => void;
}) {
  const isLong = card.text.length > 28;
  return (
    <button
      onClick={onClick}
      disabled={matched}
      aria-label={flipped ? card.text : "Yopiq kartochka"}
      className={cn(
        "relative aspect-[3/4] w-full select-none",
        "[perspective:1000px] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-2xl"
      )}
    >
      <motion.div
        animate={{
          rotateY: flipped ? 180 : 0,
          scale: wrong ? 0.97 : 1,
        }}
        transition={{
          rotateY: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
          scale: { duration: 0.2 },
        }}
        className="relative w-full h-full [transform-style:preserve-3d]"
      >
        {/* Back (closed) */}
        <div
          className={cn(
            "absolute inset-0 rounded-2xl [backface-visibility:hidden]",
            "bg-gradient-to-br from-card to-muted/60",
            "border border-border/60",
            "shadow-[0_4px_14px_-6px_hsl(var(--foreground)/0.15)]",
            "flex items-center justify-center",
            "transition-colors hover:border-border"
          )}
        >
          <div className="w-2 h-2 rounded-full bg-foreground/20" />
        </div>

        {/* Front (open) */}
        <div
          className={cn(
            "absolute inset-0 rounded-2xl [backface-visibility:hidden] [transform:rotateY(180deg)]",
            "flex items-center justify-center p-2",
            "border transition-colors overflow-hidden",
            matched
              ? "bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border-emerald-500/40"
              : wrong
              ? "bg-gradient-to-br from-rose-500/20 to-pink-500/10 border-rose-500/40"
              : card.side === "term"
              ? "bg-primary/10 border-primary/30"
              : "bg-gradient-to-br from-amber-500/15 to-orange-500/10 border-amber-500/30"
          )}
        >
          <div className="text-center w-full">
            <div className="text-[9.5px] font-bold tracking-[0.12em] uppercase text-muted-foreground mb-1">
              {card.side === "term" ? "WORD" : matchLabel}
            </div>
            <div
              className={cn(
                "font-semibold tracking-tight text-foreground leading-tight break-words",
                isLong ? "text-[10.5px] sm:text-[11.5px]" : "text-[13px] sm:text-[15px]"
              )}
            >
              {card.text}
            </div>
          </div>
        </div>
      </motion.div>
    </button>
  );
}
