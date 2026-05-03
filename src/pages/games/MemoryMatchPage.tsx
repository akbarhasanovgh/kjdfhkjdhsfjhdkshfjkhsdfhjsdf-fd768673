import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, RotateCcw, Trophy, Sparkles, Timer } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { useSEO } from "@/hooks/useSEO";
import { cn } from "@/lib/utils";

/**
 * So'z Juftliklari — Flip-card memory matching game.
 * Players flip two tiles per turn and try to match an English word with
 * its Uzbek translation. Inspired by classic memory/concentration games.
 */

type WordPair = { en: string; uz: string };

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

// Curated, age-appropriate vocabulary (B1–B2). Easy and useful for SAT/IELTS prep.
const WORD_BANK: WordPair[] = [
  { en: "achieve", uz: "erishmoq" },
  { en: "brave", uz: "jasur" },
  { en: "create", uz: "yaratmoq" },
  { en: "discover", uz: "kashf etmoq" },
  { en: "explore", uz: "o'rganmoq" },
  { en: "future", uz: "kelajak" },
  { en: "growth", uz: "o'sish" },
  { en: "honest", uz: "halol" },
  { en: "improve", uz: "yaxshilamoq" },
  { en: "journey", uz: "sayohat" },
  { en: "knowledge", uz: "bilim" },
  { en: "learn", uz: "o'rganmoq" },
  { en: "memory", uz: "xotira" },
  { en: "nature", uz: "tabiat" },
  { en: "opportunity", uz: "imkoniyat" },
  { en: "patience", uz: "sabr" },
  { en: "question", uz: "savol" },
  { en: "respect", uz: "hurmat" },
  { en: "success", uz: "muvaffaqiyat" },
  { en: "talent", uz: "iste'dod" },
  { en: "unique", uz: "noyob" },
  { en: "victory", uz: "g'alaba" },
  { en: "wisdom", uz: "donolik" },
  { en: "youth", uz: "yoshlik" },
  { en: "friend", uz: "do'st" },
  { en: "dream", uz: "orzu" },
  { en: "courage", uz: "jasorat" },
  { en: "kindness", uz: "mehribonlik" },
];

type Card = {
  id: string;
  pairId: number;
  text: string;
  lang: "en" | "uz";
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck(pairs: number): Card[] {
  const chosen = shuffle(WORD_BANK).slice(0, pairs);
  const cards: Card[] = [];
  chosen.forEach((p, i) => {
    cards.push({ id: `${i}-en`, pairId: i, text: p.en, lang: "en" });
    cards.push({ id: `${i}-uz`, pairId: i, text: p.uz, lang: "uz" });
  });
  return shuffle(cards);
}

export default function MemoryMatchPage() {
  useSEO({
    title: "So'z Juftliklari — O'yinlar — EduPath",
    description: "Inglizcha va o'zbekcha so'zlarni juftlab toping. Xotira o'yini.",
  });

  const [difficulty, setDifficulty] = useState<Difficulty>(DIFFICULTIES[0]);
  const [deck, setDeck] = useState<Card[]>(() => buildDeck(DIFFICULTIES[0].pairs));
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [wrongFlash, setWrongFlash] = useState<string[]>([]);

  const totalPairs = difficulty.pairs;
  const isComplete = matched.size === totalPairs && totalPairs > 0;

  // Timer
  useEffect(() => {
    if (!running || isComplete) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running, isComplete]);

  const reset = useCallback(
    (d: Difficulty = difficulty) => {
      setDifficulty(d);
      setDeck(buildDeck(d.pairs));
      setFlipped([]);
      setMatched(new Set());
      setMoves(0);
      setSeconds(0);
      setRunning(false);
      setWrongFlash([]);
    },
    [difficulty]
  );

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
      if (a.pairId === b.pairId && a.lang !== b.lang) {
        // Match
        window.setTimeout(() => {
          setMatched((prev) => new Set(prev).add(a.pairId));
          setFlipped([]);
        }, 380);
      } else {
        setWrongFlash(next);
        window.setTimeout(() => {
          setFlipped([]);
          setWrongFlash([]);
        }, 850);
      }
    }
  };

  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const timeLabel = `${minutes}:${secs.toString().padStart(2, "0")}`;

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
          <Button
            variant="outline"
            size="sm"
            onClick={() => reset()}
            className="rounded-full gap-2"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Qaytadan
          </Button>
        </div>

        {/* Title */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.04em]">
            So'z{" "}
            <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
              Juftliklari
            </span>
          </h1>
          <p className="mt-2 text-[14px] text-muted-foreground">
            Kartochkalarni aylantiring va inglizcha so'zni o'zbekcha tarjimasi bilan moslang.
          </p>
        </div>

        {/* HUD */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card/60 backdrop-blur-xl border border-border/60">
            <Timer className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-[12.5px] font-semibold tabular-nums">{timeLabel}</span>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-[12.5px]">
            <span className="text-muted-foreground">Yurishlar:</span>{" "}
            <span className="font-semibold tabular-nums">{moves}</span>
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
                onClick={() => reset(d)}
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

        {/* Board */}
        <div className={cn("grid gap-2.5 sm:gap-3", difficulty.cols)}>
          {deck.map((card) => {
            const isFlipped = flipped.includes(card.id) || matched.has(card.pairId);
            const isMatched = matched.has(card.pairId);
            const isWrong = wrongFlash.includes(card.id);

            return (
              <FlipTile
                key={card.id}
                card={card}
                flipped={isFlipped}
                matched={isMatched}
                wrong={isWrong}
                onClick={() => onFlip(card)}
              />
            );
          })}
        </div>

        {/* Win modal */}
        <AnimatePresence>
          {isComplete && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4"
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                className="relative w-full max-w-sm rounded-3xl bg-card/90 backdrop-blur-xl border border-border p-7 text-center shadow-2xl"
              >
                <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-violet-500/20 flex items-center justify-center mb-4">
                  <Trophy className="h-8 w-8 text-primary" />
                </div>
                <h2 className="text-2xl font-semibold tracking-[-0.03em] mb-1">
                  Ajoyib!
                </h2>
                <p className="text-[14px] text-muted-foreground mb-5">
                  Barcha juftliklarni topdingiz.
                </p>
                <div className="grid grid-cols-2 gap-3 mb-5">
                  <div className="rounded-2xl bg-muted/40 p-3">
                    <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                      Vaqt
                    </div>
                    <div className="text-lg font-semibold tabular-nums">{timeLabel}</div>
                  </div>
                  <div className="rounded-2xl bg-muted/40 p-3">
                    <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                      Yurishlar
                    </div>
                    <div className="text-lg font-semibold tabular-nums">{moves}</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => reset()}
                    className="flex-1 rounded-full gap-2"
                  >
                    <Sparkles className="h-4 w-4" />
                    Yana o'ynash
                  </Button>
                  <Link to="/games" className="flex-1">
                    <Button variant="outline" className="w-full rounded-full">
                      Chiqish
                    </Button>
                  </Link>
                </div>
              </motion.div>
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
  flipped,
  matched,
  wrong,
  onClick,
}: {
  card: Card;
  flipped: boolean;
  matched: boolean;
  wrong: boolean;
  onClick: () => void;
}) {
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
            "border transition-colors",
            matched
              ? "bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border-emerald-500/40"
              : wrong
              ? "bg-gradient-to-br from-rose-500/20 to-pink-500/10 border-rose-500/40"
              : card.lang === "en"
              ? "bg-gradient-to-br from-violet-500/15 to-fuchsia-500/10 border-violet-500/30"
              : "bg-gradient-to-br from-amber-500/15 to-orange-500/10 border-amber-500/30"
          )}
        >
          <div className="text-center">
            <div className="text-[9.5px] font-bold tracking-[0.12em] uppercase text-muted-foreground mb-1">
              {card.lang === "en" ? "EN" : "UZ"}
            </div>
            <div className="text-[13px] sm:text-[15px] font-semibold tracking-tight text-foreground leading-tight break-words">
              {card.text}
            </div>
          </div>
        </div>
      </motion.div>
    </button>
  );
}
