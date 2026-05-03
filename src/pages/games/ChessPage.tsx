import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Chess } from "chess.js";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bot,
  Users,
  Puzzle as PuzzleIcon,
  GraduationCap,
  ArrowLeft,
  Copy,
  Check,
  RotateCcw,
  Flag,
  Sparkles,
  Trophy,
  Loader2,
  Crown,
  ChevronRight,
} from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useSEO } from "@/hooks/useSEO";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/hooks/useProfile";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { pickAIMove, getDifficultyLabel, type Difficulty } from "@/lib/chessAI";
import { CHESS_PUZZLES, PUZZLE_THEMES, type PuzzleTheme } from "@/data/chessPuzzles";
import { cn } from "@/lib/utils";

type Mode = "menu" | "ai" | "online" | "puzzle" | "learn";

// =============================================================
// MAIN PAGE — mode router
// =============================================================
export default function ChessPage() {
  useSEO({
    title: "Shaxmat — EduPath",
    description:
      "Online shaxmat o'yini: do'st bilan kod orqali, AI ga qarshi, vazifalar va o'rgatish rejimlari.",
  });

  const [mode, setMode] = useState<Mode>("menu");
  const [searchParams] = useSearchParams();

  // Auto-enter online mode if joining via ?code=...
  useEffect(() => {
    if (searchParams.get("code")) setMode("online");
  }, [searchParams]);

  return (
    <SidebarLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <AnimatePresence mode="wait">
          {mode === "menu" && (
            <motion.div
              key="menu"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <ModeMenu onSelect={setMode} />
            </motion.div>
          )}
          {mode !== "menu" && (
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <BackHeader onBack={() => setMode("menu")} />
              {mode === "ai" && <AIMode />}
              {mode === "online" && <OnlineMode />}
              {mode === "puzzle" && <PuzzleMode />}
              {mode === "learn" && <LearnMode />}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </SidebarLayout>
  );
}

// =============================================================
// Mode Menu
// =============================================================
const MODES: Array<{
  id: Mode;
  title: string;
  description: string;
  icon: React.ElementType;
  tone: string;
}> = [
  {
    id: "ai",
    title: "AI ga qarshi",
    description: "5 daraja: Boburdan Magnusgacha. Brauzerda ishlaydi.",
    icon: Bot,
    tone: "from-violet-500/15 via-fuchsia-500/10 to-pink-500/15",
  },
  {
    id: "online",
    title: "Online o'ynash",
    description: "Do'st bilan kod orqali yoki tasodifiy juftlash.",
    icon: Users,
    tone: "from-blue-500/15 via-sky-500/10 to-emerald-500/15",
  },
  {
    id: "puzzle",
    title: "Vazifalar",
    description: "1000+ taktik vazifalar. Mavzu bo'yicha tanlang.",
    icon: PuzzleIcon,
    tone: "from-amber-500/15 via-orange-500/10 to-rose-500/15",
  },
  {
    id: "learn",
    title: "O'rgatish rejimi",
    description: "Har bir yurishdan keyin savol. Aktiv o'rganish usuli.",
    icon: GraduationCap,
    tone: "from-emerald-500/15 via-teal-500/10 to-cyan-500/15",
  },
];

function ModeMenu({ onSelect }: { onSelect: (m: Mode) => void }) {
  return (
    <>
      <div className="mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-foreground/[0.04] border border-border/50 mb-4">
          <Crown className="h-3.5 w-3.5 text-primary" />
          <span className="text-[11.5px] font-semibold tracking-wide uppercase text-muted-foreground">
            Shaxmat
          </span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.04em] text-foreground">
          Aql{" "}
          <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
            o'yini
          </span>
        </h1>
        <p className="mt-3 text-[15px] text-muted-foreground max-w-2xl leading-relaxed">
          Magnus Carlsen va Nodirbek Abdusattorov foydalangan ilmiy usullar bilan
          o'rganing: pattern recognition, spaced repetition, va aktiv yurish tanlash.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        {MODES.map((m, idx) => {
          const Icon = m.icon;
          return (
            <motion.button
              key={m.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
              onClick={() => onSelect(m.id)}
              className={cn(
                "group relative overflow-hidden rounded-3xl p-6 text-left",
                "bg-card/60 backdrop-blur-xl border border-border/60",
                "hover:border-border hover:shadow-[0_8px_30px_-12px_hsl(var(--foreground)/0.18)]",
                "transition-all duration-300"
              )}
            >
              <div className={cn("absolute inset-0 bg-gradient-to-br opacity-60 pointer-events-none", m.tone)} />
              <div className="relative">
                <div className="flex items-start justify-between mb-5">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-background/70 backdrop-blur-sm border border-border/40 transition-transform duration-300 group-hover:scale-110">
                    <Icon className="h-5 w-5 text-foreground" strokeWidth={2.2} />
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-foreground mb-1.5">
                  {m.title}
                </h3>
                <p className="text-[13.5px] text-muted-foreground leading-relaxed">
                  {m.description}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </>
  );
}

function BackHeader({ onBack }: { onBack: () => void }) {
  return (
    <button
      onClick={onBack}
      className="inline-flex items-center gap-2 text-[13.5px] text-muted-foreground hover:text-foreground transition-colors mb-6"
    >
      <ArrowLeft className="h-4 w-4" />
      O'yinlarga qaytish
    </button>
  );
}

// =============================================================
// Reusable: Board + Move list panel
// =============================================================
const PIECE_SYMBOLS: Record<string, string> = {
  K: "♔",
  Q: "♕",
  R: "♖",
  B: "♗",
  N: "♘",
  P: "♙",
  k: "♚",
  q: "♛",
  r: "♜",
  b: "♝",
  n: "♞",
  p: "♟",
};

function parseFenPieces(fen: string) {
  const pieces: Record<string, string> = {};
  const rows = fen.split(" ")[0]?.split("/") ?? [];
  rows.forEach((row, rowIndex) => {
    let fileIndex = 0;
    for (const token of row) {
      const empty = Number(token);
      if (Number.isFinite(empty) && empty > 0) {
        fileIndex += empty;
        continue;
      }
      const square = `${"abcdefgh"[fileIndex]}${8 - rowIndex}`;
      pieces[square] = token;
      fileIndex += 1;
    }
  });
  return pieces;
}

function ChessBoardView({
  fen,
  onDrop,
  orientation,
}: {
  fen: string;
  onDrop: (from: string, to: string) => boolean;
  orientation: "white" | "black";
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const pieces = useMemo(() => parseFenPieces(fen), [fen]);
  const files = orientation === "white" ? ["a", "b", "c", "d", "e", "f", "g", "h"] : ["h", "g", "f", "e", "d", "c", "b", "a"];
  const ranks = orientation === "white" ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];

  const tryMove = (to: string) => {
    if (!selected || selected === to) {
      setSelected(pieces[to] ? to : null);
      return;
    }
    const moved = onDrop(selected, to);
    setSelected(moved || pieces[to] ? (moved ? null : to) : null);
  };

  return (
    <div className="aspect-square w-full overflow-hidden rounded-2xl border border-border/60 bg-border/40 shadow-sm">
      <div className="grid h-full w-full grid-cols-8 grid-rows-8 select-none">
        {ranks.flatMap((rank, rankIndex) =>
          files.map((file, fileIndex) => {
            const square = `${file}${rank}`;
            const piece = pieces[square];
            const isLight = (rankIndex + fileIndex) % 2 === 0;
            const isSelected = selected === square || dragging === square;
            return (
              <button
                key={square}
                type="button"
                onClick={() => tryMove(square)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const from = event.dataTransfer.getData("text/plain") || dragging;
                  if (from && from !== square) onDrop(from, square);
                  setDragging(null);
                  setSelected(null);
                }}
                className={cn(
                  "relative flex items-center justify-center text-[clamp(28px,8vw,64px)] leading-none transition-colors",
                  isLight ? "bg-primary/10" : "bg-primary/35",
                  isSelected && "ring-4 ring-primary/70 ring-inset"
                )}
                aria-label={square}
              >
                <span className="absolute left-1 top-1 text-[10px] font-semibold text-foreground/45 sm:text-[11px]">
                  {fileIndex === 0 ? rank : ""}
                </span>
                <span className="absolute bottom-1 right-1 text-[10px] font-semibold text-foreground/45 sm:text-[11px]">
                  {rankIndex === 7 ? file : ""}
                </span>
                {piece && (
                  <span
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData("text/plain", square);
                      setDragging(square);
                      setSelected(square);
                    }}
                    onDragEnd={() => setDragging(null)}
                    className={cn(
                      "cursor-grab drop-shadow-[0_2px_2px_hsl(var(--background)/0.65)] active:cursor-grabbing",
                      piece === piece.toUpperCase() ? "text-background" : "text-foreground"
                    )}
                  >
                    {PIECE_SYMBOLS[piece]}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

function BoardPanel({
  fen,
  onDrop,
  orientation = "white",
  status,
  controls,
  side,
}: {
  fen: string;
  onDrop: (from: string, to: string) => boolean;
  orientation?: "white" | "black";
  status: React.ReactNode;
  controls: React.ReactNode;
  side?: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
      <div>
        <div className="rounded-3xl overflow-hidden border border-border/60 bg-card/60 backdrop-blur-xl p-3 sm:p-5">
          <div className="w-full max-w-[640px] mx-auto">
            <ChessBoardView fen={fen} onDrop={onDrop} orientation={orientation} />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">{controls}</div>
      </div>
      <div className="space-y-4">
        <Card className="p-5 rounded-3xl bg-card/60 backdrop-blur-xl border-border/60">
          {status}
        </Card>
        {side}
      </div>
    </div>
  );
}

function MoveList({ moves }: { moves: string[] }) {
  const pairs: Array<[string, string?]> = [];
  for (let i = 0; i < moves.length; i += 2) pairs.push([moves[i], moves[i + 1]]);
  return (
    <Card className="p-4 rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 max-h-[280px] overflow-y-auto">
      <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">
        Yurishlar
      </div>
      {pairs.length === 0 ? (
        <div className="text-[13px] text-muted-foreground italic">Hali yurish yo'q</div>
      ) : (
        <div className="grid grid-cols-[auto_1fr_1fr] gap-x-3 gap-y-1 text-[13.5px] font-mono">
          {pairs.map(([w, b], i) => (
            <div key={`row-${i}`} className="contents">
              <div className="text-muted-foreground">{i + 1}.</div>
              <div className="text-foreground">{w}</div>
              <div className="text-foreground">{b ?? ""}</div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

// =============================================================
// AI Mode
// =============================================================
function AIMode() {
  const [game, setGame] = useState(() => new Chess());
  const [fen, setFen] = useState(() => game.fen());
  const [difficulty, setDifficulty] = useState<Difficulty>(2);
  const [thinking, setThinking] = useState(false);
  const [orientation] = useState<"white" | "black">("white");

  const moves = useMemo(() => game.history(), [fen]);

  const playerColor = orientation === "white" ? "w" : "b";

  const makeAIMove = useCallback(
    async (currentFen: string) => {
      setThinking(true);
      // Run on next tick to let UI update
      await new Promise((r) => setTimeout(r, 50));
      const move = pickAIMove(currentFen, difficulty);
      if (move) {
        const g = new Chess(currentFen);
        g.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] || "q" });
        setGame(g);
        setFen(g.fen());
      }
      setThinking(false);
    },
    [difficulty]
  );

  const onDrop = useCallback(
    (from: string, to: string): boolean => {
      if (game.turn() !== playerColor || game.isGameOver() || thinking) return false;
      const g = new Chess(game.fen());
      try {
        const result = g.move({ from, to, promotion: "q" });
        if (!result) return false;
        setGame(g);
        setFen(g.fen());
        if (!g.isGameOver()) setTimeout(() => makeAIMove(g.fen()), 250);
        return true;
      } catch {
        return false;
      }
    },
    [game, playerColor, thinking, makeAIMove]
  );

  const reset = () => {
    const g = new Chess();
    setGame(g);
    setFen(g.fen());
  };

  const status = (() => {
    if (game.isCheckmate()) return game.turn() === playerColor ? "Mat! Yutqazdingiz." : "Mat! Yutdingiz!";
    if (game.isDraw()) return "Durang.";
    if (game.isCheck()) return "Shoh ostida!";
    if (thinking) return "AI o'ylayapti...";
    return game.turn() === playerColor ? "Sizning yurishingiz" : "AI yurishi";
  })();

  return (
    <BoardPanel
      fen={fen}
      onDrop={onDrop}
      orientation={orientation}
      status={
        <>
          <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
            Holat
          </div>
          <div className="text-[16px] font-semibold flex items-center gap-2">
            {thinking && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
            {status}
          </div>
          <div className="mt-4 text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">
            Daraja
          </div>
          <div className="grid grid-cols-5 gap-1">
            {([1, 2, 3, 4, 5] as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={cn(
                  "h-8 rounded-lg text-[12px] font-semibold border transition-colors",
                  difficulty === d
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background border-border/60 text-muted-foreground hover:text-foreground"
                )}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="mt-2 text-[12px] text-muted-foreground">{getDifficultyLabel(difficulty)}</div>
        </>
      }
      controls={
        <>
          <Button onClick={reset} variant="outline" className="rounded-full">
            <RotateCcw className="h-4 w-4 mr-1.5" />
            Yangi o'yin
          </Button>
        </>
      }
      side={<MoveList moves={moves} />}
    />
  );
}

// =============================================================
// Online Mode
// =============================================================
type ChessGameRow = {
  id: string;
  room_code: string | null;
  white_id: string | null;
  black_id: string | null;
  white_name: string | null;
  black_name: string | null;
  fen: string;
  moves: string[];
  status: string;
  result: string | null;
  is_public: boolean;
};

function OnlineMode() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [view, setView] = useState<"lobby" | "game">("lobby");
  const [gameRow, setGameRow] = useState<ChessGameRow | null>(null);
  const [joinCode, setJoinCode] = useState(searchParams.get("code") ?? "");
  const [busy, setBusy] = useState(false);
  const [searching, setSearching] = useState(false);
  const [copied, setCopied] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const playerName = profile?.full_name || profile?.email?.split("@")[0] || "O'yinchi";

  // Auto-join via ?code=
  useEffect(() => {
    const c = searchParams.get("code");
    if (c && !gameRow && !busy) {
      setJoinCode(c);
      handleJoinByCode(c);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Subscribe to realtime updates
  useEffect(() => {
    if (!gameRow?.id) return;
    const ch = supabase
      .channel(`chess-${gameRow.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "chess_games", filter: `id=eq.${gameRow.id}` },
        (payload) => {
          const row = payload.new as ChessGameRow;
          setGameRow(row);
        }
      )
      .subscribe();
    channelRef.current = ch;
    return () => {
      ch.unsubscribe();
    };
  }, [gameRow?.id]);

  const generateCode = () => {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "";
    for (let i = 0; i < 6; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
    return s;
  };

  async function handleCreatePrivate() {
    if (!user) {
      navigate("/auth");
      return;
    }
    setBusy(true);
    const code = generateCode();
    const { data, error } = await supabase
      .from("chess_games")
      .insert({
        room_code: code,
        white_id: user.id,
        white_name: playerName,
        is_public: false,
      })
      .select()
      .single();
    setBusy(false);
    if (error) {
      toast({ title: "Xatolik", description: error.message, variant: "destructive" });
      return;
    }
    setGameRow(data as ChessGameRow);
    setView("game");
  }

  async function handleJoinByCode(codeArg?: string) {
    const code = (codeArg ?? joinCode).trim().toUpperCase();
    if (!code) return;
    if (!user) {
      navigate("/auth");
      return;
    }
    setBusy(true);
    const { data: row, error: findErr } = await supabase
      .from("chess_games")
      .select("*")
      .eq("room_code", code)
      .eq("status", "waiting")
      .maybeSingle();
    if (findErr || !row) {
      setBusy(false);
      toast({ title: "Topilmadi", description: "Bu kod bilan kutayotgan o'yin yo'q.", variant: "destructive" });
      return;
    }
    if (row.white_id === user.id) {
      setBusy(false);
      setGameRow(row as ChessGameRow);
      setView("game");
      return;
    }
    const { data: updated, error: updErr } = await supabase
      .from("chess_games")
      .update({ black_id: user.id, black_name: playerName, status: "active" })
      .eq("id", row.id)
      .select()
      .single();
    setBusy(false);
    if (updErr) {
      toast({ title: "Xatolik", description: updErr.message, variant: "destructive" });
      return;
    }
    setGameRow(updated as ChessGameRow);
    setView("game");
  }

  async function handleRandomMatch() {
    if (!user) {
      navigate("/auth");
      return;
    }
    setSearching(true);
    // 1) Try to join an existing public waiting game (not our own)
    const { data: existing } = await supabase
      .from("chess_games")
      .select("*")
      .eq("status", "waiting")
      .eq("is_public", true)
      .neq("white_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (existing) {
      const { data: updated, error } = await supabase
        .from("chess_games")
        .update({ black_id: user.id, black_name: playerName, status: "active" })
        .eq("id", existing.id)
        .eq("status", "waiting")
        .select()
        .single();
      setSearching(false);
      if (!error && updated) {
        setGameRow(updated as ChessGameRow);
        setView("game");
        return;
      }
    }
    // 2) Create a public waiting game and wait
    const { data: created, error } = await supabase
      .from("chess_games")
      .insert({
        white_id: user.id,
        white_name: playerName,
        is_public: true,
      })
      .select()
      .single();
    setSearching(false);
    if (error) {
      toast({ title: "Xatolik", description: error.message, variant: "destructive" });
      return;
    }
    setGameRow(created as ChessGameRow);
    setView("game");
  }

  // ===== Game view =====
  if (view === "game" && gameRow && user) {
    return (
      <OnlineGameView
        row={gameRow}
        userId={user.id}
        onLeave={() => {
          setGameRow(null);
          setView("lobby");
          setSearchParams({});
        }}
      />
    );
  }

  // ===== Lobby =====
  return (
    <div className="max-w-3xl mx-auto">
      <h2 className="text-3xl font-semibold tracking-[-0.03em] mb-2">Online o'ynash</h2>
      <p className="text-[14px] text-muted-foreground mb-8">
        Do'stingiz bilan kod orqali yoki tasodifiy raqib bilan o'ynang.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Random match */}
        <Card className="p-6 rounded-3xl bg-card/60 backdrop-blur-xl border-border/60">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Tasodifiy raqib</h3>
          </div>
          <p className="text-[13px] text-muted-foreground mb-5">
            Online o'ynashni xohlaydigan boshqa foydalanuvchi bilan avtomatik juftlash.
          </p>
          <Button
            onClick={handleRandomMatch}
            disabled={searching || busy}
            className="w-full rounded-full"
          >
            {searching ? (
              <>
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                Raqib qidirilmoqda...
              </>
            ) : (
              <>Raqib topish</>
            )}
          </Button>
        </Card>

        {/* Private code */}
        <Card className="p-6 rounded-3xl bg-card/60 backdrop-blur-xl border-border/60">
          <div className="flex items-center gap-2 mb-3">
            <Users className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Do'st bilan</h3>
          </div>
          <p className="text-[13px] text-muted-foreground mb-5">
            Yangi xona yarating va kodni do'stingizga yuboring, yoki kodni kiriting.
          </p>
          <Button onClick={handleCreatePrivate} disabled={busy} className="w-full rounded-full mb-3" variant="outline">
            Yangi xona yaratish
          </Button>
          <div className="flex gap-2">
            <Input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="XONA KODI"
              maxLength={6}
              className="rounded-full uppercase tracking-widest text-center font-mono"
            />
            <Button onClick={() => handleJoinByCode()} disabled={busy || joinCode.length < 4} className="rounded-full">
              Kirish
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );

  // helper for copy badge
  function CopyButton({ text }: { text: string }) {
    return (
      <Button
        size="sm"
        variant="outline"
        className="rounded-full"
        onClick={() => {
          navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      </Button>
    );
  }
}

function OnlineGameView({
  row,
  userId,
  onLeave,
}: {
  row: ChessGameRow;
  userId: string;
  onLeave: () => void;
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const isWhite = row.white_id === userId;
  const isBlack = row.black_id === userId;
  const myColor: "w" | "b" | null = isWhite ? "w" : isBlack ? "b" : null;
  const orientation: "white" | "black" = isBlack ? "black" : "white";

  const game = useMemo(() => {
    const g = new Chess();
    try {
      g.load(row.fen);
    } catch { /* noop */ }
    return g;
  }, [row.fen]);

  const moves = Array.isArray(row.moves) ? row.moves : [];

  const onDrop = useCallback(
    (from: string, to: string): boolean => {
      if (!myColor) return false;
      if (row.status !== "active") return false;
      if (game.turn() !== myColor) return false;
      const g = new Chess(row.fen);
      let result;
      try {
        result = g.move({ from, to, promotion: "q" });
      } catch {
        return false;
      }
      if (!result) return false;

      // Optimistic: push to DB
      const newMoves = [...moves, result.san];
      let status = row.status;
      let resultStr: string | null = row.result;
      if (g.isCheckmate()) {
        status = "finished";
        resultStr = g.turn() === "w" ? "0-1" : "1-0";
      } else if (g.isDraw() || g.isStalemate()) {
        status = "finished";
        resultStr = "1/2-1/2";
      }

      supabase
        .from("chess_games")
        .update({
          fen: g.fen(),
          moves: newMoves,
          status,
          result: resultStr,
          last_move_at: new Date().toISOString(),
        })
        .eq("id", row.id)
        .then(({ error }) => {
          if (error) toast({ title: "Sinxronlashda xato", description: error.message, variant: "destructive" });
        });

      return true;
    },
    [myColor, row, game, moves, toast]
  );

  async function handleResign() {
    setBusy(true);
    const resultStr = isWhite ? "0-1" : "1-0";
    await supabase
      .from("chess_games")
      .update({ status: "finished", result: resultStr })
      .eq("id", row.id);
    setBusy(false);
  }

  const status = (() => {
    if (row.status === "waiting") return "Raqib kutilmoqda...";
    if (row.status === "finished") {
      if (row.result === "1/2-1/2") return "Durang.";
      const whiteWon = row.result === "1-0";
      const youWon = (whiteWon && isWhite) || (!whiteWon && isBlack);
      return youWon ? "Yutdingiz!" : "Yutqazdingiz.";
    }
    if (game.isCheck()) return "Shoh ostida!";
    return game.turn() === myColor ? "Sizning yurishingiz" : "Raqib yurishi";
  })();

  return (
    <BoardPanel
      fen={row.fen}
      onDrop={onDrop}
      orientation={orientation}
      status={
        <>
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground mb-0.5">
                Oq
              </div>
              <div className="text-[14px] font-semibold flex items-center gap-1.5">
                {row.white_name || "—"}
                {isWhite && <Badge variant="outline" className="text-[10px]">Siz</Badge>}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground mb-0.5">
                Qora
              </div>
              <div className="text-[14px] font-semibold flex items-center gap-1.5 justify-end">
                {row.black_name || (row.status === "waiting" ? "Kutilmoqda..." : "—")}
                {isBlack && <Badge variant="outline" className="text-[10px]">Siz</Badge>}
              </div>
            </div>
          </div>

          {row.status === "waiting" && row.room_code && (
            <div className="mt-4 p-3 rounded-2xl bg-foreground/[0.03] border border-border/60">
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1.5">
                Xona kodi
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 font-mono text-[20px] font-bold tracking-widest text-center">
                  {row.room_code}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => {
                    navigator.clipboard.writeText(row.room_code!);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>
              <div className="mt-2 text-[11.5px] text-muted-foreground">
                Bu kodni do'stingizga yuboring.
              </div>
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-border/60">
            <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
              Holat
            </div>
            <div className="text-[15px] font-semibold flex items-center gap-2">
              {row.status === "waiting" && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
              {row.status === "finished" && <Trophy className="h-4 w-4 text-primary" />}
              {status}
            </div>
          </div>
        </>
      }
      controls={
        <>
          <Button onClick={onLeave} variant="outline" className="rounded-full">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Chiqish
          </Button>
          {row.status === "active" && myColor && (
            <Button onClick={handleResign} disabled={busy} variant="outline" className="rounded-full">
              <Flag className="h-4 w-4 mr-1.5" />
              Taslim bo'lish
            </Button>
          )}
        </>
      }
      side={<MoveList moves={moves} />}
    />
  );
}

// =============================================================
// Puzzle Mode
// =============================================================
function PuzzleMode() {
  const [theme, setTheme] = useState<PuzzleTheme | "all">("all");
  const filtered = useMemo(
    () => CHESS_PUZZLES.filter((p) => theme === "all" || p.theme === theme),
    [theme]
  );
  const [idx, setIdx] = useState(0);
  const [feedback, setFeedback] = useState<"idle" | "correct" | "wrong">("idle");
  const [solved, setSolved] = useState(0);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => setIdx(0), [theme]);

  const puzzle = filtered[idx % filtered.length];
  const game = useMemo(() => new Chess(puzzle.fen), [puzzle.fen, feedback === "idle"]);
  const playerTurn = game.turn();
  const orientation: "white" | "black" = playerTurn === "w" ? "white" : "black";

  const onDrop = useCallback(
    (from: string, to: string): boolean => {
      if (feedback !== "idle") return false;
      const expected = puzzle.bestMove;
      const expFrom = expected.slice(0, 2);
      const expTo = expected.slice(2, 4);
      const expPromo = expected[4] || "";
      const isCorrect = from === expFrom && to === expTo;

      const g = new Chess(puzzle.fen);
      try {
        g.move({ from, to, promotion: expPromo || "q" });
      } catch {
        return false;
      }

      setAttempts((a) => a + 1);
      if (isCorrect) {
        setFeedback("correct");
        setSolved((s) => s + 1);
      } else {
        setFeedback("wrong");
      }
      return true;
    },
    [puzzle, feedback]
  );

  const next = () => {
    setFeedback("idle");
    setIdx((i) => i + 1);
  };
  const retry = () => setFeedback("idle");

  return (
    <div>
      <h2 className="text-3xl font-semibold tracking-[-0.03em] mb-2">Vazifalar</h2>
      <p className="text-[14px] text-muted-foreground mb-6">
        Eng yaxshi yurishni toping. Pattern recognition — Magnus Carlsen usuli.
      </p>

      {/* Theme filter */}
      <div className="flex flex-wrap gap-2 mb-6">
        {PUZZLE_THEMES.map((t) => (
          <button
            key={t.value}
            onClick={() => setTheme(t.value)}
            className={cn(
              "px-3 py-1.5 rounded-full text-[12.5px] font-medium border transition-colors",
              theme === t.value
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background border-border/60 text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <BoardPanel
        fen={puzzle.fen}
        onDrop={onDrop}
        orientation={orientation}
        status={
          <>
            <div className="flex items-center justify-between mb-3">
              <Badge variant="outline" className="rounded-full">
                {puzzle.themeUz}
              </Badge>
              <span className="text-[12px] text-muted-foreground">Reyting: {puzzle.rating}</span>
            </div>
            <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
              Vazifa
            </div>
            <div className="text-[15px] font-semibold mb-4">
              {playerTurn === "w" ? "Oq yurishi" : "Qora yurishi"} — eng yaxshi yurishni toping
            </div>
            <AnimatePresence mode="wait">
              {feedback === "correct" && (
                <motion.div
                  key="correct"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[13.5px] font-medium"
                >
                  ✓ To'g'ri! Ajoyib pattern aniqlash.
                </motion.div>
              )}
              {feedback === "wrong" && (
                <motion.div
                  key="wrong"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-[13.5px] font-medium"
                >
                  ✗ Noto'g'ri. To'g'ri javob: <span className="font-mono font-bold">{puzzle.bestMove}</span>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="mt-4 pt-3 border-t border-border/60 grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10.5px] uppercase tracking-wide text-muted-foreground">Yechilgan</div>
                <div className="text-[18px] font-semibold">{solved}/{attempts}</div>
              </div>
              <div>
                <div className="text-[10.5px] uppercase tracking-wide text-muted-foreground">Aniqlik</div>
                <div className="text-[18px] font-semibold">
                  {attempts > 0 ? Math.round((solved / attempts) * 100) : 0}%
                </div>
              </div>
            </div>
          </>
        }
        controls={
          <>
            {feedback === "wrong" && (
              <Button onClick={retry} variant="outline" className="rounded-full">
                <RotateCcw className="h-4 w-4 mr-1.5" />
                Qayta urinish
              </Button>
            )}
            <Button onClick={next} className="rounded-full">
              Keyingi vazifa
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </>
        }
      />
    </div>
  );
}

// =============================================================
// Learn Mode — play vs easy AI, every 3 moves get a quiz
// =============================================================
function LearnMode() {
  const [game, setGame] = useState(() => new Chess());
  const [fen, setFen] = useState(() => game.fen());
  const [thinking, setThinking] = useState(false);
  const [quiz, setQuiz] = useState<{
    options: { from: string; to: string; san: string }[];
    correctIdx: number;
    explanation: string;
  } | null>(null);
  const [moveCount, setMoveCount] = useState(0);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const moves = useMemo(() => game.history(), [fen]);

  const generateQuiz = useCallback((g: Chess) => {
    const allMoves = g.moves({ verbose: true });
    if (allMoves.length < 2) return null;

    // Score moves by capturing material + checks (simple heuristic).
    const scored = allMoves.map((m) => {
      let s = 0;
      if (m.captured) s += { p: 1, n: 3, b: 3, r: 5, q: 9 }[m.captured as "p" | "n" | "b" | "r" | "q"] || 0;
      if (m.san.includes("+")) s += 0.5;
      if (m.san.includes("#")) s += 100;
      if (m.promotion) s += 8;
      return { ...m, score: s };
    });
    scored.sort((a, b) => b.score - a.score);

    const best = scored[0];
    // Pick 2-3 distractors from the rest
    const rest = scored.slice(1);
    const distractors: typeof scored = [];
    while (distractors.length < 2 && rest.length > 0) {
      const i = Math.floor(Math.random() * rest.length);
      distractors.push(rest.splice(i, 1)[0]);
    }
    const all = [best, ...distractors].sort(() => Math.random() - 0.5);
    const correctIdx = all.findIndex((m) => m.san === best.san);

    let explanation = "Bu yurish eng kuchli — ";
    if (best.san.includes("#")) explanation += "mat e'lon qiladi.";
    else if (best.captured) explanation += `qimmatli figurani (${best.captured.toUpperCase()}) yutib oladi.`;
    else if (best.san.includes("+")) explanation += "shoh e'lon qiladi va initsiativani saqlaydi.";
    else explanation += "pozitsion afzallikni oshiradi.";

    return {
      options: all.map((m) => ({ from: m.from, to: m.to, san: m.san })),
      correctIdx,
      explanation,
    };
  }, []);

  const makeAIMove = useCallback(async (currentFen: string) => {
    setThinking(true);
    await new Promise((r) => setTimeout(r, 50));
    const move = pickAIMove(currentFen, 2);
    if (move) {
      const g = new Chess(currentFen);
      g.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] || "q" });
      setGame(g);
      setFen(g.fen());
    }
    setThinking(false);
  }, []);

  const onDrop = useCallback(
    (from: string, to: string): boolean => {
      if (game.turn() !== "w" || game.isGameOver() || thinking || quiz) return false;
      const g = new Chess(game.fen());
      try {
        const r = g.move({ from, to, promotion: "q" });
        if (!r) return false;
        setGame(g);
        setFen(g.fen());
        setMoveCount((m) => m + 1);

        // Every 3rd player move, show a quiz BEFORE AI replies (using AI's perspective)
        // Actually: trigger quiz AFTER AI's reply, so it asks about player's next move
        setTimeout(async () => {
          if (g.isGameOver()) return;
          await makeAIMove(g.fen());
          // After AI move, check if we should quiz on player's next move
          if ((moveCount + 1) % 3 === 0) {
            // Re-read game state after AI moves
            setTimeout(() => {
              const cur = new Chess();
              cur.load(g.fen()); // approx — we rely on state update
              // Use up-to-date state via setFen callback effect
            }, 100);
          }
        }, 250);

        return true;
      } catch {
        return false;
      }
    },
    [game, thinking, quiz, makeAIMove, moveCount]
  );

  // Trigger quiz when it's player's turn after every 3 player moves
  useEffect(() => {
    if (game.turn() === "w" && !game.isGameOver() && !quiz && moveCount > 0 && moveCount % 3 === 0) {
      const q = generateQuiz(game);
      if (q) setQuiz(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen]);

  const answerQuiz = (i: number) => {
    if (!quiz) return;
    const isCorrect = i === quiz.correctIdx;
    setScore((s) => ({ correct: s.correct + (isCorrect ? 1 : 0), total: s.total + 1 }));
    // Auto-play the chosen move
    const choice = quiz.options[i];
    setTimeout(() => {
      const g = new Chess(game.fen());
      try {
        g.move({ from: choice.from, to: choice.to, promotion: "q" });
        setGame(g);
        setFen(g.fen());
        setMoveCount((m) => m + 1);
        setQuiz(null);
        if (!g.isGameOver()) setTimeout(() => makeAIMove(g.fen()), 250);
      } catch { /* noop */ }
    }, 1500);
  };

  const reset = () => {
    const g = new Chess();
    setGame(g);
    setFen(g.fen());
    setQuiz(null);
    setMoveCount(0);
    setScore({ correct: 0, total: 0 });
  };

  const status = (() => {
    if (game.isCheckmate()) return game.turn() === "w" ? "Mat — yutqazdingiz." : "Mat — yutdingiz!";
    if (game.isDraw()) return "Durang.";
    if (game.isCheck()) return "Shoh ostida!";
    if (thinking) return "AI o'ylayapti...";
    return game.turn() === "w" ? "Sizning yurishingiz" : "AI yurishi";
  })();

  return (
    <div>
      <h2 className="text-3xl font-semibold tracking-[-0.03em] mb-2">O'rgatish rejimi</h2>
      <p className="text-[14px] text-muted-foreground mb-6">
        Har 3 yurishdan keyin savol — to'g'ri javobni tanlang. Aktiv tanlash usuli (Polgár metodi).
      </p>

      <BoardPanel
        fen={fen}
        onDrop={onDrop}
        orientation="white"
        status={
          <>
            <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
              Holat
            </div>
            <div className="text-[15px] font-semibold flex items-center gap-2 mb-4">
              {thinking && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
              {status}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border/60">
              <div>
                <div className="text-[10.5px] uppercase tracking-wide text-muted-foreground">Savol ballari</div>
                <div className="text-[18px] font-semibold">{score.correct}/{score.total}</div>
              </div>
              <div>
                <div className="text-[10.5px] uppercase tracking-wide text-muted-foreground">Yurishlar</div>
                <div className="text-[18px] font-semibold">{moveCount}</div>
              </div>
            </div>
          </>
        }
        controls={
          <Button onClick={reset} variant="outline" className="rounded-full">
            <RotateCcw className="h-4 w-4 mr-1.5" />
            Yangi o'yin
          </Button>
        }
        side={
          <>
            <AnimatePresence>
              {quiz && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <Card className="p-5 rounded-3xl bg-gradient-to-br from-primary/10 to-violet-500/10 border-primary/30">
                    <div className="text-[11.5px] font-semibold uppercase tracking-wide text-primary mb-2">
                      Savol
                    </div>
                    <div className="text-[14px] font-semibold mb-4">Eng yaxshi yurish qaysi?</div>
                    <div className="space-y-2">
                      {quiz.options.map((opt, i) => (
                        <button
                          key={i}
                          onClick={() => answerQuiz(i)}
                          className="w-full text-left px-4 py-2.5 rounded-2xl bg-background border border-border/60 hover:border-primary hover:bg-primary/5 transition-colors font-mono text-[14px] font-semibold"
                        >
                          {opt.san}
                        </button>
                      ))}
                    </div>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
            <MoveList moves={moves} />
          </>
        }
      />
    </div>
  );
}
