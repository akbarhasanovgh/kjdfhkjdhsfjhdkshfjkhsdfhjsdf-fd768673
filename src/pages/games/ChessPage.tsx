import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Chess, type Square } from "chess.js";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  ArrowLeft,
  Copy,
  Check,
  Flag,
  Sparkles,
  Trophy,
  Loader2,
  Crown,
  Handshake,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MessageSquare,
  Send,
  X,
  Clock,
  RotateCw,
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
import { cn } from "@/lib/utils";

// =============================================================
// MAIN PAGE — online 1v1, chess.com-inspired UI
// =============================================================
export default function ChessPage() {
  useSEO({
    title: "Shaxmat — Online 1v1 — EduPath",
    description:
      "Online shaxmat: do'st bilan kod orqali yoki tasodifiy raqib bilan real vaqt rejimida o'ynang.",
  });

  return (
    <SidebarLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <OnlineMode />
      </div>
    </SidebarLayout>
  );
}

// =============================================================
// Time controls
// =============================================================
type TimeControl = { label: string; initial: number; increment: number };
const TIME_CONTROLS: TimeControl[] = [
  { label: "1+0 — Bullet", initial: 60, increment: 0 },
  { label: "3+0 — Blitz", initial: 180, increment: 0 },
  { label: "3+2 — Blitz", initial: 180, increment: 2 },
  { label: "5+0 — Blitz", initial: 300, increment: 0 },
  { label: "10+0 — Rapid", initial: 600, increment: 0 },
  { label: "15+10 — Rapid", initial: 900, increment: 10 },
];

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (ms < 10000) {
    const tenths = Math.max(0, Math.floor((ms % 1000) / 100));
    return `${m}:${s.toString().padStart(2, "0")}.${tenths}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// =============================================================
// Board (chess.com-style)
// =============================================================
const PIECE_SVG: Record<string, string> = {
  K: "https://upload.wikimedia.org/wikipedia/commons/4/42/Chess_klt45.svg",
  Q: "https://upload.wikimedia.org/wikipedia/commons/1/15/Chess_qlt45.svg",
  R: "https://upload.wikimedia.org/wikipedia/commons/7/72/Chess_rlt45.svg",
  B: "https://upload.wikimedia.org/wikipedia/commons/b/b1/Chess_blt45.svg",
  N: "https://upload.wikimedia.org/wikipedia/commons/7/70/Chess_nlt45.svg",
  P: "https://upload.wikimedia.org/wikipedia/commons/4/45/Chess_plt45.svg",
  k: "https://upload.wikimedia.org/wikipedia/commons/f/f0/Chess_kdt45.svg",
  q: "https://upload.wikimedia.org/wikipedia/commons/4/47/Chess_qdt45.svg",
  r: "https://upload.wikimedia.org/wikipedia/commons/f/ff/Chess_rdt45.svg",
  b: "https://upload.wikimedia.org/wikipedia/commons/9/98/Chess_bdt45.svg",
  n: "https://upload.wikimedia.org/wikipedia/commons/e/ef/Chess_ndt45.svg",
  p: "https://upload.wikimedia.org/wikipedia/commons/c/c7/Chess_pdt45.svg",
};

function parseFenPieces(fen: string) {
  const pieces: Record<string, string> = {};
  const rows = fen.split(" ")[0]?.split("/") ?? [];
  rows.forEach((row, rowIndex) => {
    let fileIndex = 0;
    for (const token of row) {
      const empty = Number(token);
      if (Number.isFinite(empty) && empty > 0) { fileIndex += empty; continue; }
      const square = `${"abcdefgh"[fileIndex]}${8 - rowIndex}`;
      pieces[square] = token;
      fileIndex += 1;
    }
  });
  return pieces;
}

function ChessBoardView({
  fen,
  onMove,
  orientation,
  lastMove,
  interactive = true,
}: {
  fen: string;
  onMove: (from: string, to: string) => boolean;
  orientation: "white" | "black";
  lastMove?: { from: string; to: string } | null;
  interactive?: boolean;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [legalTargets, setLegalTargets] = useState<Set<string>>(new Set());
  const pieces = useMemo(() => parseFenPieces(fen), [fen]);
  const game = useMemo(() => {
    try { return new Chess(fen); } catch { return new Chess(); }
  }, [fen]);

  // Reset selection when board state changes from outside
  useEffect(() => { setSelected(null); setLegalTargets(new Set()); }, [fen, interactive]);

  const files = orientation === "white"
    ? ["a","b","c","d","e","f","g","h"]
    : ["h","g","f","e","d","c","b","a"];
  const ranks = orientation === "white"
    ? [8,7,6,5,4,3,2,1]
    : [1,2,3,4,5,6,7,8];

  const computeTargets = (sq: string) => {
    try {
      const ms = game.moves({ square: sq as Square, verbose: true }) as Array<{ to: string }>;
      return new Set(ms.map((m) => m.to));
    } catch { return new Set<string>(); }
  };

  const handleSquare = (sq: string) => {
    if (!interactive) return;
    const piece = pieces[sq];
    if (selected) {
      if (sq === selected) { setSelected(null); setLegalTargets(new Set()); return; }
      if (legalTargets.has(sq)) {
        const ok = onMove(selected, sq);
        if (ok) { setSelected(null); setLegalTargets(new Set()); return; }
      }
      if (piece) { setSelected(sq); setLegalTargets(computeTargets(sq)); return; }
      setSelected(null); setLegalTargets(new Set()); return;
    }
    if (piece) { setSelected(sq); setLegalTargets(computeTargets(sq)); }
  };

  return (
    <div className="aspect-square w-full overflow-hidden rounded-md shadow-[0_8px_30px_-12px_rgba(0,0,0,0.35)] ring-1 ring-black/10">
      <div className="grid h-full w-full grid-cols-8 grid-rows-8 select-none">
        {ranks.flatMap((rank, rankIndex) =>
          files.map((file, fileIndex) => {
            const square = `${file}${rank}`;
            const piece = pieces[square];
            const isLight = (rankIndex + fileIndex) % 2 === 0;
            const isSelected = selected === square;
            const isLast = lastMove && (lastMove.from === square || lastMove.to === square);
            const isTarget = legalTargets.has(square);
            const hasEnemy = isTarget && !!piece;

            return (
              <button
                key={square}
                type="button"
                onClick={() => handleSquare(square)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const from = e.dataTransfer.getData("text/plain");
                  if (from && from !== square) {
                    if (onMove(from, square)) { setSelected(null); setLegalTargets(new Set()); }
                  }
                }}
                className={cn(
                  "relative flex items-center justify-center transition-colors",
                  isLight ? "bg-[#eeeed2]" : "bg-[#769656]",
                  isSelected && "!bg-[#bbcb44]",
                  isLast && !isSelected && (isLight ? "!bg-[#f6f669]" : "!bg-[#baca2b]"),
                )}
                aria-label={square}
              >
                {fileIndex === 0 && (
                  <span className={cn("absolute left-[3px] top-[1px] text-[9px] sm:text-[11px] font-bold pointer-events-none", isLight ? "text-[#769656]" : "text-[#eeeed2]")}>{rank}</span>
                )}
                {rankIndex === 7 && (
                  <span className={cn("absolute right-[3px] bottom-[1px] text-[9px] sm:text-[11px] font-bold pointer-events-none", isLight ? "text-[#769656]" : "text-[#eeeed2]")}>{file}</span>
                )}

                {isTarget && !hasEnemy && (
                  <span className="absolute h-[28%] w-[28%] rounded-full bg-black/25 pointer-events-none" />
                )}
                {hasEnemy && (
                  <span className="absolute inset-[6%] rounded-full ring-[4px] ring-black/30 pointer-events-none" />
                )}

                {piece && (
                  <img
                    src={PIECE_SVG[piece]}
                    alt={piece}
                    draggable={interactive}
                    onDragStart={(e) => {
                      if (!interactive) return;
                      e.dataTransfer.setData("text/plain", square);
                      setSelected(square);
                      setLegalTargets(computeTargets(square));
                    }}
                    className="relative h-[88%] w-[88%] drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)]"
                    style={{ pointerEvents: interactive ? "auto" : "none" }}
                  />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

// =============================================================
// Lobby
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
  initial_seconds: number;
  increment_seconds: number;
  white_time_ms: number;
  black_time_ms: number;
  turn_started_at: string | null;
  rematch_offer_by: string | null;
  rematch_game_id: string | null;
  draw_offer_by: string | null;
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
  const [tcIdx, setTcIdx] = useState(4); // default 10+0
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const playerName = profile?.full_name || profile?.email?.split("@")[0] || "O'yinchi";
  const tc = TIME_CONTROLS[tcIdx];

  useEffect(() => {
    const c = searchParams.get("code");
    if (c && !gameRow && !busy) {
      setJoinCode(c);
      handleJoinByCode(c);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!gameRow?.id) return;
    const ch = supabase
      .channel(`chess-${gameRow.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "chess_games", filter: `id=eq.${gameRow.id}` },
        (payload) => setGameRow(payload.new as ChessGameRow)
      )
      .subscribe();
    channelRef.current = ch;

    const onPolled = (e: Event) => {
      const detail = (e as CustomEvent).detail as ChessGameRow | undefined;
      if (detail && detail.id === gameRow.id) setGameRow(detail);
    };
    window.addEventListener("chess:row-refresh", onPolled);

    return () => {
      ch.unsubscribe();
      window.removeEventListener("chess:row-refresh", onPolled);
    };
  }, [gameRow?.id]);

  const generateCode = () => {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "";
    for (let i = 0; i < 6; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
    return s;
  };

  async function handleCreatePrivate() {
    if (!user) { navigate("/auth"); return; }
    setBusy(true);
    const code = generateCode();
    const ms = tc.initial * 1000;
    const { data, error } = await supabase
      .from("chess_games")
      .insert({
        room_code: code, white_id: user.id, white_name: playerName, is_public: false,
        initial_seconds: tc.initial, increment_seconds: tc.increment,
        white_time_ms: ms, black_time_ms: ms,
      })
      .select().single();
    setBusy(false);
    if (error) { toast({ title: "Xatolik", description: error.message, variant: "destructive" }); return; }
    setGameRow(data as ChessGameRow);
    setView("game");
  }

  async function handleJoinByCode(codeArg?: string) {
    const code = (codeArg ?? joinCode).trim().toUpperCase();
    if (!code) return;
    if (!user) { navigate("/auth"); return; }
    setBusy(true);
    const { data: row, error: findErr } = await supabase
      .from("chess_games").select("*")
      .eq("room_code", code).eq("status", "waiting").maybeSingle();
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
      .update({
        black_id: user.id, black_name: playerName, status: "active",
        turn_started_at: new Date().toISOString(),
      })
      .eq("id", row.id).select().single();
    setBusy(false);
    if (updErr) { toast({ title: "Xatolik", description: updErr.message, variant: "destructive" }); return; }
    setGameRow(updated as ChessGameRow);
    setView("game");
  }

  async function handleRandomMatch() {
    if (!user) { navigate("/auth"); return; }
    setSearching(true);
    const { data: existing } = await supabase
      .from("chess_games").select("*")
      .eq("status", "waiting").eq("is_public", true)
      .eq("initial_seconds", tc.initial).eq("increment_seconds", tc.increment)
      .neq("white_id", user.id).order("created_at", { ascending: true })
      .limit(1).maybeSingle();
    if (existing) {
      const { data: updated, error } = await supabase
        .from("chess_games")
        .update({
          black_id: user.id, black_name: playerName, status: "active",
          turn_started_at: new Date().toISOString(),
        })
        .eq("id", existing.id).eq("status", "waiting").select().single();
      setSearching(false);
      if (!error && updated) {
        setGameRow(updated as ChessGameRow);
        setView("game");
        return;
      }
    }
    const ms = tc.initial * 1000;
    const { data: created, error } = await supabase
      .from("chess_games")
      .insert({
        white_id: user.id, white_name: playerName, is_public: true,
        initial_seconds: tc.initial, increment_seconds: tc.increment,
        white_time_ms: ms, black_time_ms: ms,
      })
      .select().single();
    setSearching(false);
    if (error) { toast({ title: "Xatolik", description: error.message, variant: "destructive" }); return; }
    setGameRow(created as ChessGameRow);
    setView("game");
  }

  async function jumpToGame(gameId: string) {
    const { data, error } = await supabase.from("chess_games").select("*").eq("id", gameId).maybeSingle();
    if (error || !data) return;
    setGameRow(data as ChessGameRow);
    setView("game");
  }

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
        onJumpToGame={jumpToGame}
      />
    );
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key="lobby"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-foreground/[0.04] border border-border/50 mb-4">
            <Crown className="h-3.5 w-3.5 text-primary" />
            <span className="text-[11.5px] font-semibold tracking-wide uppercase text-muted-foreground">
              Shaxmat — Online 1v1
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.04em] text-foreground">
            Real{" "}
            <span className="text-primary">
              raqib
            </span>{" "}
            bilan o'ynang
          </h1>
          <p className="mt-3 text-[15px] text-muted-foreground max-w-2xl leading-relaxed">
            Vaqt nazorati bilan, do'stingiz bilan xona kodi orqali yoki tasodifiy raqib bilan.
          </p>
        </div>

        {/* Time control selector */}
        <Card className="p-5 rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 mb-6 max-w-4xl">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="h-4 w-4 text-primary" />
            <h3 className="text-[14px] font-semibold tracking-[-0.01em]">Vaqt nazorati</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {TIME_CONTROLS.map((t, i) => (
              <button
                key={t.label}
                onClick={() => setTcIdx(i)}
                className={cn(
                  "px-3 py-2.5 rounded-2xl text-[13px] font-semibold border transition-all",
                  tcIdx === i
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-background border-border/60 text-foreground hover:border-foreground/40"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl">
          <Card className="p-6 rounded-3xl bg-card/60 backdrop-blur-xl border-border/60">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-primary/10 mb-4">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <h3 className="text-[18px] font-semibold tracking-[-0.02em] mb-1.5">Tasodifiy raqib</h3>
            <p className="text-[13.5px] text-muted-foreground mb-5 leading-relaxed">
              Tanlangan vaqt nazoratida online o'ynashni xohlovchi boshqa foydalanuvchi bilan avtomatik juftlash.
            </p>
            <Button onClick={handleRandomMatch} disabled={searching || busy} className="w-full rounded-full">
              {searching ? (<><Loader2 className="h-4 w-4 mr-1.5 animate-spin" />Raqib qidirilmoqda...</>) : (<>O'yin boshlash</>)}
            </Button>
          </Card>

          <Card className="p-6 rounded-3xl bg-card/60 backdrop-blur-xl border-border/60">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-primary/10 mb-4">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <h3 className="text-[18px] font-semibold tracking-[-0.02em] mb-1.5">Do'st bilan</h3>
            <p className="text-[13.5px] text-muted-foreground mb-5 leading-relaxed">
              Yangi xona oching va kodni do'stingizga yuboring, yoki kod bilan kiring.
            </p>
            <Button onClick={handleCreatePrivate} disabled={busy} className="w-full rounded-full mb-3" variant="outline">
              Yangi xona ochish
            </Button>
            <div className="space-y-2">
              <label className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground block">
                Xona kodi bilan kirish
              </label>
              <div className="flex gap-2">
                <Input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                  placeholder="ABC123"
                  maxLength={6}
                  className="rounded-full uppercase tracking-[0.3em] text-center font-mono font-bold text-[15px]"
                />
                <Button onClick={() => handleJoinByCode()} disabled={busy || joinCode.length < 4} className="rounded-full">
                  Kirish
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

// =============================================================
// Game view — board + clocks + chat + review
// =============================================================
function OnlineGameView({
  row,
  userId,
  onLeave,
  onJumpToGame,
}: {
  row: ChessGameRow;
  userId: string;
  onLeave: () => void;
  onJumpToGame: (id: string) => void;
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);

  // Realtime fallback: poll the game row every 2.5s while waiting/active
  // (some networks drop postgres_changes events; this guarantees state sync)
  useEffect(() => {
    if (row.status === "finished") return;
    const id = window.setInterval(async () => {
      const { data } = await supabase
        .from("chess_games")
        .select("*")
        .eq("id", row.id)
        .maybeSingle();
      if (!data) return;
      // Only push if something meaningful changed
      const a = row;
      const b = data as ChessGameRow;
      if (
        a.status !== b.status ||
        a.fen !== b.fen ||
        a.draw_offer_by !== b.draw_offer_by ||
        a.rematch_offer_by !== b.rematch_offer_by ||
        a.rematch_game_id !== b.rematch_game_id ||
        a.black_id !== b.black_id ||
        (a.moves?.length ?? 0) !== (b.moves?.length ?? 0)
      ) {
        // Bubble up via window event consumed by parent? Simpler: write to local mirror.
        // Parent already subscribes via realtime; trigger a soft refresh by dispatching.
        window.dispatchEvent(new CustomEvent("chess:row-refresh", { detail: b }));
      }
    }, 2500);
    return () => window.clearInterval(id);
  }, [row]);

  const isWhite = row.white_id === userId;
  const isBlack = row.black_id === userId;
  const myColor: "w" | "b" | null = isWhite ? "w" : isBlack ? "b" : null;
  const orientation: "white" | "black" = isBlack ? "black" : "white";

  // Replay all moves to get per-ply FENs and last-move pairs
  const history = useMemo(() => {
    const moves = Array.isArray(row.moves) ? row.moves : [];
    const fens: string[] = [new Chess().fen()];
    const lastMoves: Array<{ from: string; to: string } | null> = [null];
    const replay = new Chess();
    for (const san of moves) {
      try {
        const r = replay.move(san);
        fens.push(replay.fen());
        lastMoves.push(r ? { from: r.from, to: r.to } : null);
      } catch { /* ignore */ }
    }
    return { fens, lastMoves, sans: moves };
  }, [row.moves]);

  const totalPly = history.fens.length - 1;
  const [reviewPly, setReviewPly] = useState<number>(totalPly);
  const reviewing = reviewPly !== totalPly;

  // Snap to live position when new move arrives, unless user is reviewing
  useEffect(() => {
    if (!reviewing) setReviewPly(totalPly);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalPly]);

  // Keyboard nav
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target && (e.target as HTMLElement).tagName === "INPUT") return;
      if (e.key === "ArrowLeft") setReviewPly((p) => Math.max(0, p - 1));
      else if (e.key === "ArrowRight") setReviewPly((p) => Math.min(totalPly, p + 1));
      else if (e.key === "Home") setReviewPly(0);
      else if (e.key === "End") setReviewPly(totalPly);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [totalPly]);

  const displayFen = history.fens[reviewPly];
  const displayLast = history.lastMoves[reviewPly];

  const liveGame = useMemo(() => {
    const g = new Chess();
    try { g.load(row.fen); } catch { /* noop */ }
    return g;
  }, [row.fen]);

  // ===== Clocks =====
  const [now, setNow] = useState<number>(Date.now());
  useEffect(() => {
    if (row.status !== "active") return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [row.status]);

  const turnColor: "w" | "b" = liveGame.turn();
  const elapsedSinceMove =
    row.status === "active" && row.turn_started_at
      ? Math.max(0, now - new Date(row.turn_started_at).getTime())
      : 0;
  const whiteMs = Math.max(0, row.white_time_ms - (turnColor === "w" ? elapsedSinceMove : 0));
  const blackMs = Math.max(0, row.black_time_ms - (turnColor === "b" ? elapsedSinceMove : 0));

  // Auto-flag (timeout) — only player whose turn it is reports it (race-safe via .eq status)
  const flaggedRef = useRef(false);
  useEffect(() => {
    if (row.status !== "active" || !myColor) return;
    if (flaggedRef.current) return;
    if (turnColor !== myColor) return;
    const myMs = myColor === "w" ? whiteMs : blackMs;
    if (myMs <= 0) {
      flaggedRef.current = true;
      const resultStr = myColor === "w" ? "0-1" : "1-0";
      supabase
        .from("chess_games")
        .update({
          status: "finished",
          result: resultStr,
          white_time_ms: turnColor === "w" ? 0 : row.white_time_ms,
          black_time_ms: turnColor === "b" ? 0 : row.black_time_ms,
        })
        .eq("id", row.id)
        .eq("status", "active");
    }
  }, [whiteMs, blackMs, turnColor, myColor, row.status, row.id, row.white_time_ms, row.black_time_ms]);

  // Reset flag guard when game changes
  useEffect(() => { flaggedRef.current = row.status !== "active"; }, [row.id, row.status]);

  // ===== Move handler =====
  const onMove = useCallback(
    (from: string, to: string): boolean => {
      if (reviewing) {
        toast({ title: "Ko'rib chiqish rejimi", description: "Avval joriy holatga qayting." });
        return false;
      }
      if (!myColor) return false;
      if (row.status !== "active") return false;
      if (liveGame.turn() !== myColor) return false;

      const g = new Chess(row.fen);
      let result;
      try { result = g.move({ from, to, promotion: "q" }); } catch { return false; }
      if (!result) return false;

      const newMoves = [...(row.moves || []), result.san];
      let status = row.status;
      let resultStr: string | null = row.result;
      if (g.isCheckmate()) {
        status = "finished";
        resultStr = g.turn() === "w" ? "0-1" : "1-0";
      } else if (g.isDraw() || g.isStalemate()) {
        status = "finished";
        resultStr = "1/2-1/2";
      }

      // Clock update
      const elapsed = row.turn_started_at ? Date.now() - new Date(row.turn_started_at).getTime() : 0;
      const incMs = row.increment_seconds * 1000;
      let newWhite = row.white_time_ms;
      let newBlack = row.black_time_ms;
      if (myColor === "w") newWhite = Math.max(0, row.white_time_ms - elapsed) + incMs;
      else newBlack = Math.max(0, row.black_time_ms - elapsed) + incMs;

      supabase
        .from("chess_games")
        .update({
          fen: g.fen(),
          moves: newMoves,
          status,
          result: resultStr,
          last_move_at: new Date().toISOString(),
          turn_started_at: status === "active" ? new Date().toISOString() : row.turn_started_at,
          white_time_ms: newWhite,
          black_time_ms: newBlack,
          draw_offer_by: null, // any move cancels draw offer
        })
        .eq("id", row.id)
        .then(({ error }) => {
          if (error) toast({ title: "Sinxronlashda xato", description: error.message, variant: "destructive" });
        });

      return true;
    },
    [myColor, row, liveGame, toast, reviewing]
  );

  async function handleResign() {
    if (!confirmResign) {
      setConfirmResign(true);
      window.setTimeout(() => setConfirmResign(false), 4000);
      return;
    }
    setConfirmResign(false);
    setBusy(true);
    const resultStr = isWhite ? "0-1" : "1-0";
    const { error } = await supabase
      .from("chess_games")
      .update({ status: "finished", result: resultStr })
      .eq("id", row.id);
    setBusy(false);
    if (error) toast({ title: "Xatolik", description: error.message, variant: "destructive" });
  }

  async function handleOfferDraw() {
    setBusy(true);
    const { error } = await supabase
      .from("chess_games")
      .update({ draw_offer_by: userId })
      .eq("id", row.id);
    setBusy(false);
    if (error) toast({ title: "Xatolik", description: error.message, variant: "destructive" });
    else toast({ title: "Durang taklifi yuborildi" });
  }

  async function handleAcceptDraw() {
    setBusy(true);
    await supabase.from("chess_games").update({ status: "finished", result: "1/2-1/2", draw_offer_by: null }).eq("id", row.id);
    setBusy(false);
  }

  async function handleDeclineDraw() {
    setBusy(true);
    await supabase.from("chess_games").update({ draw_offer_by: null }).eq("id", row.id);
    setBusy(false);
  }

  // ===== Rematch =====
  async function handleOfferRematch() {
    setBusy(true);
    await supabase.from("chess_games").update({ rematch_offer_by: userId }).eq("id", row.id);
    setBusy(false);
  }

  async function handleAcceptRematch() {
    if (!myColor) return;
    setBusy(true);
    // Swap colors: previous black becomes new white
    const newWhiteId = row.black_id;
    const newWhiteName = row.black_name;
    const newBlackId = row.white_id;
    const newBlackName = row.white_name;
    const ms = row.initial_seconds * 1000;
    const { data: created, error } = await supabase
      .from("chess_games")
      .insert({
        white_id: newWhiteId,
        white_name: newWhiteName,
        black_id: newBlackId,
        black_name: newBlackName,
        is_public: false,
        room_code: null,
        status: "active",
        initial_seconds: row.initial_seconds,
        increment_seconds: row.increment_seconds,
        white_time_ms: ms,
        black_time_ms: ms,
        turn_started_at: new Date().toISOString(),
      })
      .select().single();
    if (error || !created) {
      setBusy(false);
      toast({ title: "Rematch xatosi", description: error?.message ?? "Yaratib bo'lmadi", variant: "destructive" });
      return;
    }
    // Link old game to the new one so the other player auto-jumps via realtime
    await supabase
      .from("chess_games")
      .update({ rematch_game_id: created.id, rematch_offer_by: null })
      .eq("id", row.id);
    setBusy(false);
    onJumpToGame(created.id);
  }

  // Auto-jump when peer accepts rematch
  const jumpedRef = useRef(false);
  useEffect(() => {
    if (row.rematch_game_id && !jumpedRef.current && row.status === "finished") {
      // Only the OTHER player needs auto-jump (the one who created already navigated)
      jumpedRef.current = true;
      onJumpToGame(row.rematch_game_id);
    }
  }, [row.rematch_game_id, row.status, onJumpToGame]);

  const status = (() => {
    if (row.status === "waiting") return "Raqib kutilmoqda...";
    if (row.status === "finished") {
      if (row.result === "1/2-1/2") return "Durang.";
      const whiteWon = row.result === "1-0";
      const youWon = (whiteWon && isWhite) || (!whiteWon && isBlack);
      return youWon ? "Yutdingiz!" : "Yutqazdingiz.";
    }
    if (liveGame.isCheck()) return "Shoh ostida!";
    return liveGame.turn() === myColor ? "Sizning yurishingiz" : "Raqib yurishi";
  })();

  // Captured material (from live FEN)
  const captured = useMemo(() => {
    const start: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, P: 8, N: 2, B: 2, R: 2, Q: 1 };
    const current: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, P: 0, N: 0, B: 0, R: 0, Q: 0 };
    for (const ch of row.fen.split(" ")[0]) if (current[ch] !== undefined) current[ch]++;
    const byWhite: string[] = [];
    const byBlack: string[] = [];
    for (const k of ["p","n","b","r","q"]) for (let i = 0; i < start[k] - (current[k] ?? 0); i++) byWhite.push(k);
    for (const k of ["P","N","B","R","Q"]) for (let i = 0; i < start[k] - (current[k] ?? 0); i++) byBlack.push(k);
    return { byWhite, byBlack };
  }, [row.fen]);

  const VALUE: Record<string, number> = { p:1,n:3,b:3,r:5,q:9,P:1,N:3,B:3,R:5,Q:9 };
  const balance = useMemo(() => {
    const w = captured.byWhite.reduce((s, p) => s + (VALUE[p] || 0), 0);
    const b = captured.byBlack.reduce((s, p) => s + (VALUE[p] || 0), 0);
    return w - b;
  }, [captured]);

  const peerOfferedDraw = !!row.draw_offer_by && row.draw_offer_by !== userId;
  const iOfferedDraw = row.draw_offer_by === userId;
  const peerOfferedRematch = !!row.rematch_offer_by && row.rematch_offer_by !== userId;
  const iOfferedRematch = row.rematch_offer_by === userId;

  const topName = orientation === "white" ? (row.black_name || "Raqib") : (row.white_name || "Raqib");
  const bottomName = orientation === "white" ? (row.white_name || "—") : (row.black_name || "—");
  const topYou = orientation === "white" ? isBlack : isWhite;
  const bottomYou = orientation === "white" ? isWhite : isBlack;
  const topCaptured = orientation === "white" ? captured.byBlack : captured.byWhite;
  const bottomCaptured = orientation === "white" ? captured.byWhite : captured.byBlack;
  const topMaterial = orientation === "white" ? -balance : balance;
  const bottomMaterial = -topMaterial;
  const topMs = orientation === "white" ? blackMs : whiteMs;
  const bottomMs = orientation === "white" ? whiteMs : blackMs;
  const topActive = row.status === "active" && turnColor === (orientation === "white" ? "b" : "w");
  const bottomActive = row.status === "active" && turnColor === (orientation === "white" ? "w" : "b");

  return (
    <div>
      <button
        onClick={onLeave}
        className="inline-flex items-center gap-2 text-[13.5px] text-muted-foreground hover:text-foreground transition-colors mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Lobbiga qaytish
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6">
        {/* Board column */}
        <div className="min-w-0">
          <PlayerBar
            name={topName} you={topYou} captured={topCaptured} material={topMaterial}
            active={topActive} clockMs={topMs} hasClock={true}
          />

          <div className="my-2 w-full max-w-[680px] relative">
            <ChessBoardView
              fen={displayFen}
              onMove={onMove}
              orientation={orientation}
              lastMove={displayLast}
              interactive={!reviewing && row.status === "active" && !!myColor}
            />
            {reviewing && (
              <div className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-foreground/80 text-background text-[11px] font-semibold">
                Ko'rib chiqish: {reviewPly}/{totalPly}
              </div>
            )}
          </div>

          <PlayerBar
            name={bottomName} you={bottomYou} captured={bottomCaptured} material={bottomMaterial}
            active={bottomActive} clockMs={bottomMs} hasClock={true}
          />

          {/* Review nav */}
          <div className="mt-4 flex items-center gap-1.5">
            <Button size="sm" variant="outline" className="rounded-full h-9 w-9 p-0"
              onClick={() => setReviewPly(0)} disabled={reviewPly === 0}>
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="outline" className="rounded-full h-9 w-9 p-0"
              onClick={() => setReviewPly((p) => Math.max(0, p - 1))} disabled={reviewPly === 0}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="outline" className="rounded-full h-9 w-9 p-0"
              onClick={() => setReviewPly((p) => Math.min(totalPly, p + 1))} disabled={reviewPly === totalPly}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="outline" className="rounded-full h-9 w-9 p-0"
              onClick={() => setReviewPly(totalPly)} disabled={reviewPly === totalPly}>
              <ChevronsRight className="h-4 w-4" />
            </Button>
            {reviewing && (
              <Button size="sm" variant="ghost" className="rounded-full text-[12px] ml-1"
                onClick={() => setReviewPly(totalPly)}>
                Joriy holatga
              </Button>
            )}
          </div>
        </div>

        {/* Side panel */}
        <div className="space-y-4">
          {/* Status / actions */}
          <Card className="p-5 rounded-3xl bg-card/60 backdrop-blur-xl border-border/60">
            <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
              Holat
            </div>
            <div className="text-[16px] font-semibold flex items-center gap-2">
              {row.status === "waiting" && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
              {row.status === "finished" && <Trophy className="h-4 w-4 text-primary" />}
              {status}
            </div>
            <div className="mt-1 text-[12px] text-muted-foreground">
              {Math.floor(row.initial_seconds / 60)}+{row.increment_seconds}
            </div>

            {row.status === "waiting" && row.room_code && (
              <RoomCodeBox code={row.room_code} copied={copied} onCopy={() => {
                navigator.clipboard.writeText(`${window.location.origin}/games/chess?code=${row.room_code}`);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }} />
            )}

            {/* Draw offer banner */}
            {row.status === "active" && peerOfferedDraw && (
              <div className="mt-4 p-3 rounded-2xl bg-primary/10 border border-primary/30">
                <div className="text-[12.5px] font-semibold mb-2">Raqib durang taklif qildi</div>
                <div className="flex gap-2">
                  <Button onClick={handleAcceptDraw} disabled={busy} size="sm" className="rounded-full flex-1">Qabul</Button>
                  <Button onClick={handleDeclineDraw} disabled={busy} variant="outline" size="sm" className="rounded-full flex-1">Rad etish</Button>
                </div>
              </div>
            )}
            {row.status === "active" && iOfferedDraw && (
              <div className="mt-4 p-3 rounded-2xl bg-foreground/[0.04] border border-border/60 text-[12.5px] text-muted-foreground">
                Durang taklifi yuborildi...
              </div>
            )}

            {row.status === "active" && myColor && (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  onClick={handleResign}
                  disabled={busy}
                  variant={confirmResign ? "destructive" : "outline"}
                  size="sm"
                  className="rounded-full"
                >
                  <Flag className="h-3.5 w-3.5 mr-1.5" />
                  {confirmResign ? "Tasdiqlang" : "Taslim"}
                </Button>
                {!iOfferedDraw && !peerOfferedDraw && (
                  <Button onClick={handleOfferDraw} disabled={busy} variant="outline" size="sm" className="rounded-full">
                    <Handshake className="h-3.5 w-3.5 mr-1.5" />Durang taklifi
                  </Button>
                )}
              </div>
            )}

            {/* Rematch / new game (after finish) */}
            {row.status === "finished" && (
              <div className="mt-4 space-y-2">
                {peerOfferedRematch ? (
                  <Button onClick={handleAcceptRematch} disabled={busy} className="w-full rounded-full">
                    <RotateCw className="h-4 w-4 mr-1.5" />Rematch qabul qilish
                  </Button>
                ) : iOfferedRematch ? (
                  <Button disabled className="w-full rounded-full" variant="outline">
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />Raqib javobini kutish...
                  </Button>
                ) : (
                  myColor && (
                    <Button onClick={handleOfferRematch} disabled={busy} className="w-full rounded-full">
                      <RotateCw className="h-4 w-4 mr-1.5" />Rematch
                    </Button>
                  )
                )}
                <Button onClick={onLeave} variant="outline" className="w-full rounded-full">
                  Yangi o'yin
                </Button>
              </div>
            )}
          </Card>

          {/* Move list */}
          <MoveList
            moves={history.sans}
            currentPly={reviewPly}
            onJumpToPly={setReviewPly}
          />

          {/* Chat (only if both players present) */}
          {myColor && row.white_id && row.black_id && (
            <ChatPanel gameId={row.id} userId={userId} myName={isWhite ? row.white_name : row.black_name} />
          )}
        </div>
      </div>
    </div>
  );
}

// =============================================================
// Player bar with clock
// =============================================================
function PlayerBar({
  name, you, captured, material, active, clockMs, hasClock,
}: {
  name: string;
  you: boolean;
  captured: string[];
  material: number;
  active?: boolean;
  clockMs?: number;
  hasClock?: boolean;
}) {
  const lowTime = (clockMs ?? Infinity) < 30000;
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border transition-colors max-w-[680px]",
        active ? "bg-primary/10 border-primary/40" : "bg-card/60 border-border/60"
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-full bg-foreground/10 flex items-center justify-center text-[13px] font-bold text-foreground/70 shrink-0">
          {name.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="text-[14px] font-semibold flex items-center gap-1.5 truncate">
            {name}
            {you && <Badge variant="outline" className="text-[10px]">Siz</Badge>}
          </div>
          <div className="flex items-center gap-1 mt-0.5 flex-wrap">
            {captured.map((p, i) => (
              <img key={i} src={PIECE_SVG[p]} alt={p} className="h-4 w-4 opacity-80" />
            ))}
            {material > 0 && (
              <span className="text-[11px] font-semibold text-muted-foreground ml-1">+{material}</span>
            )}
          </div>
        </div>
      </div>
      {hasClock && clockMs !== undefined && (
        <div
          className={cn(
            "px-3 py-1.5 rounded-xl font-mono font-bold text-[18px] tabular-nums tracking-tight transition-colors",
            active
              ? lowTime
                ? "bg-destructive text-destructive-foreground"
                : "bg-foreground text-background"
              : "bg-foreground/[0.06] text-foreground"
          )}
        >
          {formatClock(clockMs)}
        </div>
      )}
    </div>
  );
}

// =============================================================
// Room code box
// =============================================================
function RoomCodeBox({ code, copied, onCopy }: { code: string; copied: boolean; onCopy: () => void }) {
  return (
    <div className="mt-4 p-4 rounded-2xl bg-foreground/[0.03] border border-border/60">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground mb-2">
        Xona kodi
      </div>
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 font-mono text-[24px] font-bold tracking-[0.3em] text-center py-2 rounded-xl bg-background border border-border/60">
          {code}
        </div>
      </div>
      <Button onClick={onCopy} variant="outline" className="w-full rounded-full" size="sm">
        {copied ? (<><Check className="h-3.5 w-3.5 mr-1.5" />Nusxalandi!</>) : (<><Copy className="h-3.5 w-3.5 mr-1.5" />Havolani nusxalash</>)}
      </Button>
      <div className="mt-2 text-[11.5px] text-muted-foreground text-center">
        Bu havolani do'stingizga yuboring — u darhol qo'shiladi.
      </div>
    </div>
  );
}

// =============================================================
// Move list (PGN-style) with click-to-jump
// =============================================================
function MoveList({
  moves, currentPly, onJumpToPly,
}: {
  moves: string[];
  currentPly: number;
  onJumpToPly: (p: number) => void;
}) {
  const pairs: Array<[string, string?]> = [];
  for (let i = 0; i < moves.length; i += 2) pairs.push([moves[i], moves[i + 1]]);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [moves.length]);

  return (
    <Card className="p-4 rounded-3xl bg-card/60 backdrop-blur-xl border-border/60">
      <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">
        Yurishlar (PGN)
      </div>
      <div ref={scrollRef} className="max-h-[280px] overflow-y-auto">
        {pairs.length === 0 ? (
          <div className="text-[13px] text-muted-foreground italic">Hali yurish yo'q</div>
        ) : (
          <div className="grid grid-cols-[auto_1fr_1fr] gap-x-2 gap-y-0.5 text-[13.5px] font-mono">
            {pairs.map(([w, b], i) => {
              const wPly = i * 2 + 1;
              const bPly = i * 2 + 2;
              return (
                <div key={`row-${i}`} className="contents">
                  <div className="text-muted-foreground py-1">{i + 1}.</div>
                  <button
                    onClick={() => onJumpToPly(wPly)}
                    className={cn(
                      "text-left px-1.5 py-1 rounded transition-colors",
                      currentPly === wPly ? "bg-primary/20 text-foreground font-semibold" : "text-foreground hover:bg-foreground/[0.05]"
                    )}
                  >
                    {w}
                  </button>
                  {b ? (
                    <button
                      onClick={() => onJumpToPly(bPly)}
                      className={cn(
                        "text-left px-1.5 py-1 rounded transition-colors",
                        currentPly === bPly ? "bg-primary/20 text-foreground font-semibold" : "text-foreground hover:bg-foreground/[0.05]"
                      )}
                    >
                      {b}
                    </button>
                  ) : <div />}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}

// =============================================================
// Chat panel
// =============================================================
type ChatMsg = { id: string; user_id: string; content: string; created_at: string };

function ChatPanel({
  gameId, userId, myName,
}: {
  gameId: string;
  userId: string;
  myName: string | null;
}) {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [unread, setUnread] = useState(0);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);
  useEffect(() => { openRef.current = open; }, [open]);

  // Initial load
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("chess_chat_messages")
        .select("id, user_id, content, created_at")
        .eq("game_id", gameId)
        .order("created_at", { ascending: true })
        .limit(200);
      if (!cancelled && data) setMessages(data as ChatMsg[]);
    })();
    return () => { cancelled = true; };
  }, [gameId]);

  // Realtime
  useEffect(() => {
    const ch = supabase
      .channel(`chess-chat-${gameId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chess_chat_messages", filter: `game_id=eq.${gameId}` },
        (payload) => {
          const m = payload.new as ChatMsg;
          setMessages((prev) => (prev.some((p) => p.id === m.id) ? prev : [...prev, m]));
          if (m.user_id !== userId && !openRef.current) {
            setUnread((u) => u + 1);
          }
        }
      )
      .subscribe();
    return () => { ch.unsubscribe(); };
  }, [gameId, userId]);

  // Auto-scroll on open / new message
  useEffect(() => {
    if (open) {
      setUnread(0);
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
      });
    }
  }, [open, messages.length]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    const { error } = await supabase.from("chess_chat_messages").insert({
      game_id: gameId,
      user_id: userId,
      content: text.slice(0, 500),
    });
    setSending(false);
    if (!error) setInput("");
  }

  return (
    <Card className="rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 hover:bg-foreground/[0.03] transition-colors"
      >
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary" />
          <span className="text-[13.5px] font-semibold">Chat</span>
          {!open && unread > 0 && (
            <span className="ml-1 inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold">
              {unread}
            </span>
          )}
        </div>
        {open ? <X className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
      </button>

      {open && (
        <div className="border-t border-border/60">
          <div ref={scrollRef} className="max-h-[260px] overflow-y-auto px-4 py-3 space-y-2">
            {messages.length === 0 ? (
              <div className="text-[13px] text-muted-foreground italic text-center py-4">
                Hali xabar yo'q. Birinchi bo'lib salom yozing!
              </div>
            ) : (
              messages.map((m) => {
                const mine = m.user_id === userId;
                return (
                  <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                    <div
                      className={cn(
                        "max-w-[80%] px-3 py-1.5 rounded-2xl text-[13px] leading-snug break-words",
                        mine
                          ? "bg-primary text-primary-foreground rounded-br-md"
                          : "bg-foreground/[0.06] text-foreground rounded-bl-md"
                      )}
                    >
                      {m.content}
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <form
            onSubmit={(e) => { e.preventDefault(); send(); }}
            className="flex items-center gap-2 px-3 py-2.5 border-t border-border/60 bg-background/40"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Xabar yozing..."
              maxLength={500}
              className="rounded-full h-9 text-[13px]"
            />
            <Button type="submit" size="sm" disabled={!input.trim() || sending} className="rounded-full h-9 w-9 p-0">
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>
      )}
    </Card>
  );
}
