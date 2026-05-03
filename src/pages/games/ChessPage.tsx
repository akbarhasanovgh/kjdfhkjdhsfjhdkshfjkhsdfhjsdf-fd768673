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
// MAIN PAGE — online 1v1 only, chess.com-inspired UI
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
// Chess.com-style board with SVG pieces (cburnett via Wikimedia)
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
    } catch {
      return new Set<string>();
    }
  };

  const handleSquare = (sq: string) => {
    if (!interactive) return;
    const piece = pieces[sq];
    if (selected) {
      if (sq === selected) {
        setSelected(null);
        setLegalTargets(new Set());
        return;
      }
      if (legalTargets.has(sq)) {
        const ok = onMove(selected, sq);
        if (ok) {
          setSelected(null);
          setLegalTargets(new Set());
          return;
        }
      }
      // Clicked another own piece → reselect
      if (piece) {
        setSelected(sq);
        setLegalTargets(computeTargets(sq));
        return;
      }
      setSelected(null);
      setLegalTargets(new Set());
      return;
    }
    if (piece) {
      setSelected(sq);
      setLegalTargets(computeTargets(sq));
    }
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
                    if (onMove(from, square)) {
                      setSelected(null);
                      setLegalTargets(new Set());
                    }
                  }
                }}
                className={cn(
                  "relative flex items-center justify-center transition-colors",
                  isLight
                    ? "bg-[#eeeed2]"
                    : "bg-[#769656]",
                  isSelected && "!bg-[#bbcb44]",
                  isLast && !isSelected && (isLight ? "!bg-[#f6f669]" : "!bg-[#baca2b]"),
                )}
                aria-label={square}
              >
                {/* Coordinates: rank on left files, file on bottom rank */}
                {fileIndex === 0 && (
                  <span
                    className={cn(
                      "absolute left-[3px] top-[1px] text-[9px] sm:text-[11px] font-bold pointer-events-none",
                      isLight ? "text-[#769656]" : "text-[#eeeed2]"
                    )}
                  >
                    {rank}
                  </span>
                )}
                {rankIndex === 7 && (
                  <span
                    className={cn(
                      "absolute right-[3px] bottom-[1px] text-[9px] sm:text-[11px] font-bold pointer-events-none",
                      isLight ? "text-[#769656]" : "text-[#eeeed2]"
                    )}
                  >
                    {file}
                  </span>
                )}

                {/* Legal move dot / capture ring */}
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
                    className="relative h-[88%] w-[88%] pointer-events-none drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)]"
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
// Online Mode (lobby + game)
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
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const playerName = profile?.full_name || profile?.email?.split("@")[0] || "O'yinchi";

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
    return () => { ch.unsubscribe(); };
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
    const { data, error } = await supabase
      .from("chess_games")
      .insert({ room_code: code, white_id: user.id, white_name: playerName, is_public: false })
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
      .update({ black_id: user.id, black_name: playerName, status: "active" })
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
      .neq("white_id", user.id).order("created_at", { ascending: true })
      .limit(1).maybeSingle();
    if (existing) {
      const { data: updated, error } = await supabase
        .from("chess_games")
        .update({ black_id: user.id, black_name: playerName, status: "active" })
        .eq("id", existing.id).eq("status", "waiting").select().single();
      setSearching(false);
      if (!error && updated) {
        setGameRow(updated as ChessGameRow);
        setView("game");
        return;
      }
    }
    const { data: created, error } = await supabase
      .from("chess_games")
      .insert({ white_id: user.id, white_name: playerName, is_public: true })
      .select().single();
    setSearching(false);
    if (error) { toast({ title: "Xatolik", description: error.message, variant: "destructive" }); return; }
    setGameRow(created as ChessGameRow);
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
      />
    );
  }

  // ===== Lobby =====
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
            <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
              raqib
            </span>{" "}
            bilan o'ynang
          </h1>
          <p className="mt-3 text-[15px] text-muted-foreground max-w-2xl leading-relaxed">
            Do'stingiz bilan xona kodi orqali yoki tasodifiy raqib bilan real vaqt rejimida.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl">
          {/* Random match */}
          <Card className="p-6 rounded-3xl bg-card/60 backdrop-blur-xl border-border/60">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-primary/10 mb-4">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <h3 className="text-[18px] font-semibold tracking-[-0.02em] mb-1.5">Tasodifiy raqib</h3>
            <p className="text-[13.5px] text-muted-foreground mb-5 leading-relaxed">
              Online o'ynashni xohlaydigan boshqa foydalanuvchi bilan avtomatik juftlash.
            </p>
            <Button onClick={handleRandomMatch} disabled={searching || busy} className="w-full rounded-full">
              {searching ? (
                <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" />Raqib qidirilmoqda...</>
              ) : (
                <>O'yin boshlash</>
              )}
            </Button>
          </Card>

          {/* Private code */}
          <Card className="p-6 rounded-3xl bg-card/60 backdrop-blur-xl border-border/60">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-primary/10 mb-4">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <h3 className="text-[18px] font-semibold tracking-[-0.02em] mb-1.5">Do'st bilan</h3>
            <p className="text-[13.5px] text-muted-foreground mb-5 leading-relaxed">
              Yangi xona yarating va kodni do'stingizga yuboring, yoki kod bilan kiring.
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
      </motion.div>
    </AnimatePresence>
  );
}

// =============================================================
// Online Game — chess.com-inspired layout
// =============================================================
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
  const [drawOffered, setDrawOffered] = useState(false);

  const isWhite = row.white_id === userId;
  const isBlack = row.black_id === userId;
  const myColor: "w" | "b" | null = isWhite ? "w" : isBlack ? "b" : null;
  const orientation: "white" | "black" = isBlack ? "black" : "white";

  const game = useMemo(() => {
    const g = new Chess();
    try { g.load(row.fen); } catch { /* noop */ }
    return g;
  }, [row.fen]);

  const moves = Array.isArray(row.moves) ? row.moves : [];

  // Compute lastMove from FEN diff is complex; use moves length and re-derive
  const lastMove = useMemo(() => {
    if (moves.length === 0) return null;
    const replay = new Chess();
    let last: { from: string; to: string } | null = null;
    for (const san of moves) {
      try {
        const r = replay.move(san);
        if (r) last = { from: r.from, to: r.to };
      } catch { /* ignore */ }
    }
    return last;
  }, [moves]);

  const onMove = useCallback(
    (from: string, to: string): boolean => {
      if (!myColor) return false;
      if (row.status !== "active") return false;
      if (game.turn() !== myColor) return false;
      const g = new Chess(row.fen);
      let result;
      try {
        result = g.move({ from, to, promotion: "q" });
      } catch { return false; }
      if (!result) return false;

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
    if (!confirm("Taslim bo'lishni xohlaysizmi?")) return;
    setBusy(true);
    const resultStr = isWhite ? "0-1" : "1-0";
    await supabase.from("chess_games").update({ status: "finished", result: resultStr }).eq("id", row.id);
    setBusy(false);
  }

  async function handleDraw() {
    setBusy(true);
    await supabase.from("chess_games").update({ status: "finished", result: "1/2-1/2" }).eq("id", row.id);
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

  // Captured pieces
  const captured = useMemo(() => {
    const start: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, P: 8, N: 2, B: 2, R: 2, Q: 1 };
    const current: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, P: 0, N: 0, B: 0, R: 0, Q: 0 };
    for (const ch of row.fen.split(" ")[0]) {
      if (current[ch] !== undefined) current[ch]++;
    }
    const byWhite: string[] = []; // pieces white captured (lowercase = black)
    const byBlack: string[] = [];
    for (const k of ["p", "n", "b", "r", "q"]) {
      const lost = start[k] - (current[k] ?? 0);
      for (let i = 0; i < lost; i++) byWhite.push(k);
    }
    for (const k of ["P", "N", "B", "R", "Q"]) {
      const lost = start[k] - (current[k] ?? 0);
      for (let i = 0; i < lost; i++) byBlack.push(k);
    }
    return { byWhite, byBlack };
  }, [row.fen]);

  // Material balance
  const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, P: 1, N: 3, B: 3, R: 5, Q: 9 };
  const balance = useMemo(() => {
    const w = captured.byWhite.reduce((s, p) => s + (VALUE[p] || 0), 0);
    const b = captured.byBlack.reduce((s, p) => s + (VALUE[p] || 0), 0);
    return w - b; // positive = white ahead
  }, [captured]);

  const topName = orientation === "white" ? (row.black_name || "Raqib") : (row.white_name || "Raqib");
  const bottomName = orientation === "white" ? (row.white_name || "—") : (row.black_name || "—");
  const topYou = orientation === "white" ? isBlack : isWhite;
  const bottomYou = orientation === "white" ? isWhite : isBlack;
  const topCaptured = orientation === "white" ? captured.byBlack : captured.byWhite;
  const bottomCaptured = orientation === "white" ? captured.byWhite : captured.byBlack;
  const topMaterial = orientation === "white" ? -balance : balance;
  const bottomMaterial = -topMaterial;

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
          {/* Top player */}
          <PlayerBar
            name={topName}
            you={topYou}
            captured={topCaptured}
            material={topMaterial}
            active={row.status === "active" && game.turn() !== myColor}
          />

          <div className="my-2 w-full max-w-[680px]">
            <ChessBoardView
              fen={row.fen}
              onMove={onMove}
              orientation={orientation}
              lastMove={lastMove}
              interactive={row.status === "active" && !!myColor}
            />
          </div>

          {/* Bottom player */}
          <PlayerBar
            name={bottomName}
            you={bottomYou}
            captured={bottomCaptured}
            material={bottomMaterial}
            active={row.status === "active" && game.turn() === myColor}
          />
        </div>

        {/* Side panel */}
        <div className="space-y-4">
          {/* Status */}
          <Card className="p-5 rounded-3xl bg-card/60 backdrop-blur-xl border-border/60">
            <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
              Holat
            </div>
            <div className="text-[16px] font-semibold flex items-center gap-2">
              {row.status === "waiting" && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
              {row.status === "finished" && <Trophy className="h-4 w-4 text-primary" />}
              {status}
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

            {row.status === "active" && myColor && (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={handleResign} disabled={busy} variant="outline" size="sm" className="rounded-full">
                  <Flag className="h-3.5 w-3.5 mr-1.5" />
                  Taslim
                </Button>
                <Button onClick={handleDraw} disabled={busy} variant="outline" size="sm" className="rounded-full">
                  <Handshake className="h-3.5 w-3.5 mr-1.5" />
                  Durang
                </Button>
              </div>
            )}

            {row.status === "finished" && (
              <Button onClick={onLeave} className="mt-4 w-full rounded-full" size="sm">
                Yangi o'yin
              </Button>
            )}
          </Card>

          {/* Move list */}
          <MoveList moves={moves} />
        </div>
      </div>
    </div>
  );
}

function PlayerBar({
  name,
  you,
  captured,
  material,
  active,
}: {
  name: string;
  you: boolean;
  captured: string[];
  material: number;
  active?: boolean;
}) {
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
              <img
                key={i}
                src={PIECE_SVG[p]}
                alt={p}
                className="h-4 w-4 opacity-80"
              />
            ))}
            {material > 0 && (
              <span className="text-[11px] font-semibold text-muted-foreground ml-1">
                +{material}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MoveList({ moves }: { moves: string[] }) {
  const pairs: Array<[string, string?]> = [];
  for (let i = 0; i < moves.length; i += 2) pairs.push([moves[i], moves[i + 1]]);
  return (
    <Card className="p-4 rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 max-h-[360px] overflow-y-auto">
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
