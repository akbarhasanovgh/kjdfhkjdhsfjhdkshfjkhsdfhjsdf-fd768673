// SAT Battle — 1v1 head-to-head SAT race.
// ─────────────────────────────────────────────────────────────────────────────
// Mirrors the Chess room flow: host creates a room (English/Math + optional
// domain + question count + time limit), gets a code to share with a friend
// OR makes it public so anyone can match. Both players see THE SAME questions
// in the same order. Score = correct count; ties broken by total time.
// Realtime via Supabase subscriptions on `sat_battles` + `sat_battle_answers`.
// Question content is fetched client-side from PineSAT (cheap, free) and kept
// only by snapshotted IDs in the DB — so we don't pay storage for content.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Copy, Check, Loader2, Sparkles, Trophy, Users,
  Globe2, Lock, Swords, Clock, Crown, Flag, Hourglass,
} from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useSEO } from "@/hooks/useSEO";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/hooks/useProfile";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { MathRenderer, MathBlock } from "@/components/learning/MathRenderer";
import {
  usePineSATCounts, usePineSATQuestions,
  type NormalizedQuestion, type SATSection,
} from "@/hooks/usePineSAT";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
interface BattleRow {
  id: string;
  room_code: string;
  host_id: string;
  host_name: string | null;
  opponent_id: string | null;
  opponent_name: string | null;
  section: SATSection;
  domain: string | null;
  num_questions: number;
  time_limit_seconds: number;
  question_ids: string[];
  status: "waiting" | "active" | "finished" | "aborted";
  is_public: boolean;
  winner_id: string | null;
  result: string | null;
  started_at: string | null;
  finished_at: string | null;
}

interface AnswerRow {
  id: string;
  battle_id: string;
  user_id: string;
  question_index: number;
  selected_index: number | null;
  is_correct: boolean;
  answered_at: string;
}

const TIME_OPTIONS = [
  { label: "2 daqiqa", value: 120 },
  { label: "5 daqiqa", value: 300 },
  { label: "10 daqiqa", value: 600 },
  { label: "20 daqiqa", value: 1200 },
];
const NUM_OPTIONS = [5, 10, 15, 20];

function genCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────
export default function SATBattlePage() {
  useSEO({
    title: "SAT Battle — 1v1 — EduPath",
    description:
      "SAT savollarida 1v1 musobaqa: do'st bilan kod orqali yoki tasodifiy raqib bilan o'ynang.",
  });

  const [params] = useSearchParams();
  const battleId = params.get("id");

  return (
    <SidebarLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        {battleId ? <BattleRoom battleId={battleId} /> : <Lobby />}
      </div>
    </SidebarLayout>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Lobby — create / join / random match
// ─────────────────────────────────────────────────────────────────────────────
function Lobby() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();

  const [section, setSection] = useState<SATSection>("ENGLISH");
  const [domain, setDomain] = useState<string>("__any__");
  const [numQuestions, setNumQuestions] = useState(10);
  const [timeLimit, setTimeLimit] = useState(300);
  const [isPublic, setIsPublic] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [matchmaking, setMatchmaking] = useState(false);
  const [openRooms, setOpenRooms] = useState<BattleRow[]>([]);

  const { data: countsData } = usePineSATCounts(section);
  const domains = useMemo(() => {
    if (!countsData?.counts) return [];
    return Object.entries(countsData.counts)
      .filter(([, c]) => c >= 5)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([d, c]) => ({ domain: d, count: c }));
  }, [countsData]);

  // Live list of open public rooms
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data } = await supabase
        .from("sat_battles")
        .select("*")
        .eq("status", "waiting")
        .eq("is_public", true)
        .is("opponent_id", null)
        .order("created_at", { ascending: false })
        .limit(20);
      if (!cancelled) setOpenRooms((data ?? []) as unknown as BattleRow[]);
    };
    load();
    const ch = supabase
      .channel("sat-battles-lobby")
      .on("postgres_changes", { event: "*", schema: "public", table: "sat_battles" }, load)
      .subscribe();
    return () => {
      cancelled = true;
      supabase.removeChannel(ch);
    };
  }, []);

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Player";

  async function pickQuestionIds(): Promise<string[]> {
    // Fetch a generous pool from PineSAT (free), then random-sample N.
    const url = new URL(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/pinesat-proxy`);
    url.searchParams.set("section", section);
    if (domain !== "__any__") url.searchParams.set("domain", domain);
    url.searchParams.set("limit", "200");
    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
    });
    if (!res.ok) throw new Error("Savollarni olishda xato");
    const json = (await res.json()) as Array<{ id: string }>;
    if (!json.length) throw new Error("Bu mavzuda yetarli savollar yo'q");
    // Fisher-Yates
    const ids = json.map((q) => q.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return ids.slice(0, Math.min(numQuestions, ids.length));
  }

  const createRoom = async (publicRoom: boolean) => {
    if (!user) {
      toast({ title: "Tizimga kiring", variant: "destructive" });
      return;
    }
    setCreating(true);
    try {
      // Enforce: only ONE open waiting room per user. If they already have
      // one, abort it before creating a new one (mirrors the DB unique index).
      await supabase
        .from("sat_battles")
        .update({ status: "aborted" })
        .eq("host_id", user.id)
        .eq("status", "waiting");

      const ids = await pickQuestionIds();
      if (ids.length < 3) throw new Error("Kamida 3 ta savol topilmadi");
      const code = genCode();
      const { data, error } = await supabase
        .from("sat_battles")
        .insert({
          room_code: code,
          host_id: user.id,
          host_name: displayName,
          section,
          domain: domain === "__any__" ? null : domain,
          num_questions: ids.length,
          time_limit_seconds: timeLimit,
          question_ids: ids,
          is_public: publicRoom,
          status: "waiting",
        })
        .select()
        .single();
      if (error) {
        if ((error as { code?: string }).code === "23505") {
          throw new Error("Sizda allaqachon ochiq xona bor. Avval uni yoping.");
        }
        throw error;
      }
      navigate(`/games/sat-battle?id=${data.id}`);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Xatolik";
      toast({ title: msg, variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const joinByCode = async () => {
    if (!user) {
      toast({ title: "Tizimga kiring", variant: "destructive" });
      return;
    }
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) {
      toast({ title: "Kod noto'g'ri", variant: "destructive" });
      return;
    }
    setJoining(true);
    try {
      const { data: room, error } = await supabase
        .from("sat_battles")
        .select("*")
        .eq("room_code", code)
        .maybeSingle();
      if (error || !room) throw new Error("Kod topilmadi");
      if (room.status !== "waiting" || room.opponent_id) {
        // Already running — try to enter if you're a participant
        if (room.host_id === user.id || room.opponent_id === user.id) {
          navigate(`/games/sat-battle?id=${room.id}`);
          return;
        }
        throw new Error("Bu xona to'la yoki tugagan");
      }
      if (room.host_id === user.id) {
        navigate(`/games/sat-battle?id=${room.id}`);
        return;
      }
      const { error: upErr } = await supabase
        .from("sat_battles")
        .update({
          opponent_id: user.id,
          opponent_name: displayName,
          status: "active",
          started_at: new Date().toISOString(),
        })
        .eq("id", room.id);
      if (upErr) throw upErr;
      navigate(`/games/sat-battle?id=${room.id}`);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Xatolik";
      toast({ title: msg, variant: "destructive" });
    } finally {
      setJoining(false);
    }
  };

  const joinPublicRoom = async (room: BattleRow) => {
    if (!user) return;
    if (room.host_id === user.id) {
      navigate(`/games/sat-battle?id=${room.id}`);
      return;
    }
    setMatchmaking(true);
    try {
      const { error } = await supabase
        .from("sat_battles")
        .update({
          opponent_id: user.id,
          opponent_name: displayName,
          status: "active",
          started_at: new Date().toISOString(),
        })
        .eq("id", room.id)
        .eq("status", "waiting")
        .is("opponent_id", null);
      if (error) throw error;
      navigate(`/games/sat-battle?id=${room.id}`);
    } catch {
      toast({ title: "Xona band bo'lib qoldi", variant: "destructive" });
    } finally {
      setMatchmaking(false);
    }
  };

  // Auto-match: try the freshest open room matching section; if none, create a public one.
  const randomMatch = async () => {
    if (!user) {
      toast({ title: "Tizimga kiring", variant: "destructive" });
      return;
    }
    setMatchmaking(true);
    try {
      const { data: candidates } = await supabase
        .from("sat_battles")
        .select("*")
        .eq("status", "waiting")
        .eq("is_public", true)
        .eq("section", section)
        .is("opponent_id", null)
        .neq("host_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10);
      if (candidates && candidates.length > 0) {
        // Try them in order; first successful conditional update wins.
        for (const c of candidates) {
          const { data: upd, error } = await supabase
            .from("sat_battles")
            .update({
              opponent_id: user.id,
              opponent_name: displayName,
              status: "active",
              started_at: new Date().toISOString(),
            })
            .eq("id", c.id)
            .eq("status", "waiting")
            .is("opponent_id", null)
            .select()
            .maybeSingle();
          if (!error && upd) {
            navigate(`/games/sat-battle?id=${upd.id}`);
            return;
          }
        }
      }
      // Nothing to join — create our own public room and wait.
      await createRoom(true);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Xatolik";
      toast({ title: msg, variant: "destructive" });
    } finally {
      setMatchmaking(false);
    }
  };

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate("/games")}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> O'yinlarga qaytish
      </button>

      <header>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 mb-4">
          <Swords className="h-3.5 w-3.5 text-primary" />
          <span className="text-[11.5px] font-semibold tracking-wide uppercase text-primary">
            SAT Battle 1v1
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-[-0.04em]">
          Bilim{" "}
          <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
            jangi
          </span>
        </h1>
        <p className="mt-3 text-sm sm:text-[15px] text-muted-foreground max-w-2xl leading-relaxed">
          Do'st bilan kod orqali yoki tasodifiy raqib bilan o'ynang. Bir xil
          savollar — kim ko'p to'g'ri javob bersa, g'olib bo'ladi.
        </p>

        {/* One-click random matchmaking */}
        <div className="mt-5">
          <Button
            onClick={randomMatch}
            disabled={matchmaking || creating}
            size="lg"
            className="rounded-full gap-2 px-6 shadow-md hover:shadow-lg"
          >
            {matchmaking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Swords className="h-4 w-4" />}
            Tasodifiy raqib topish
          </Button>
          <span className="ml-3 text-xs text-muted-foreground hidden sm:inline">
            ({section === "ENGLISH" ? "English" : "Math"})
          </span>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Create room */}
        <Card className="rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-9 h-9 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-primary" />
            </div>
            <div className="text-base font-semibold tracking-tight">Xona yaratish</div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1.5">Bo'lim</label>
                <Select value={section} onValueChange={(v) => { setSection(v as SATSection); setDomain("__any__"); }}>
                  <SelectTrigger className="rounded-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ENGLISH">SAT English</SelectItem>
                    <SelectItem value="MATH">SAT Math</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1.5">Mavzu</label>
                <Select value={domain} onValueChange={setDomain}>
                  <SelectTrigger className="rounded-full"><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value="__any__">Aralash (barcha)</SelectItem>
                    {domains.map((d) => (
                      <SelectItem key={d.domain} value={d.domain}>
                        {d.domain} ({d.count})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1.5">Savollar soni</label>
                <Select value={String(numQuestions)} onValueChange={(v) => setNumQuestions(Number(v))}>
                  <SelectTrigger className="rounded-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {NUM_OPTIONS.map((n) => (
                      <SelectItem key={n} value={String(n)}>{n} ta</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1.5">Vaqt</label>
                <Select value={String(timeLimit)} onValueChange={(v) => setTimeLimit(Number(v))}>
                  <SelectTrigger className="rounded-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TIME_OPTIONS.map((t) => (
                      <SelectItem key={t.value} value={String(t.value)}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button
                onClick={() => createRoom(false)}
                disabled={creating}
                className="rounded-full flex-1 gap-2"
              >
                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                Do'st bilan (kod)
              </Button>
              <Button
                variant="outline"
                onClick={() => createRoom(true)}
                disabled={creating}
                className="rounded-full flex-1 gap-2"
              >
                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe2 className="h-4 w-4" />}
                Ochiq xona (har kim)
              </Button>
            </div>
          </div>
        </Card>

        {/* Join + public rooms */}
        <Card className="rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-9 h-9 rounded-2xl bg-violet-500/10 flex items-center justify-center">
              <Users className="h-4 w-4 text-violet-500" />
            </div>
            <div className="text-base font-semibold tracking-tight">Qo'shilish</div>
          </div>

          <div className="space-y-2 mb-5">
            <label className="text-xs font-medium text-muted-foreground block">Xona kodi</label>
            <div className="flex gap-2">
              <Input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="ABC123"
                maxLength={8}
                className="rounded-full uppercase tracking-[0.2em] font-mono text-center"
              />
              <Button onClick={joinByCode} disabled={joining} className="rounded-full">
                {joining ? <Loader2 className="h-4 w-4 animate-spin" /> : "Kirish"}
              </Button>
            </div>
          </div>

          <div className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground mb-2">
            Ochiq xonalar
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {openRooms.length === 0 ? (
              <div className="text-sm text-muted-foreground py-6 text-center">
                Hozircha ochiq xona yo'q. Birinchi bo'lib yarating!
              </div>
            ) : (
              openRooms.map((r) => (
                <button
                  key={r.id}
                  onClick={() => joinPublicRoom(r)}
                  disabled={matchmaking}
                  className="w-full text-left rounded-2xl border border-border/60 hover:border-foreground/30 bg-secondary/20 hover:bg-secondary/40 px-4 py-3 transition-colors flex items-center justify-between"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">
                      {r.host_name || "Player"} · {r.section === "ENGLISH" ? "English" : "Math"}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {r.domain || "Aralash"} · {r.num_questions} ta · {Math.round(r.time_limit_seconds / 60)} daq.
                    </div>
                  </div>
                  <Badge className="rounded-full bg-primary/10 text-primary border-primary/20 shrink-0">
                    Qo'shilish
                  </Badge>
                </button>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Battle Room — the actual match
// ─────────────────────────────────────────────────────────────────────────────
function BattleRoom({ battleId }: { battleId: string }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();

  const [battle, setBattle] = useState<BattleRow | null>(null);
  const [answers, setAnswers] = useState<AnswerRow[]>([]);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(Date.now());

  // Tick clock
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  // Auto-abort the waiting room when the host leaves the page (unmount,
  // tab close, navigation away). Only fires while status === 'waiting' and
  // no opponent has joined yet.
  const battleRef = useRef<BattleRow | null>(null);
  useEffect(() => {
    battleRef.current = battle;
  });
  useEffect(() => {
    if (!user) return;
    const abortIfWaiting = () => {
      const b = battleRef.current;
      if (!b) return;
      if (b.host_id !== user.id) return;
      if (b.status !== "waiting") return;
      if (b.opponent_id) return;
      // Fire-and-forget — works on unmount; for tab close we use sendBeacon-ish
      // pattern via fetch keepalive in beforeunload below.
      supabase
        .from("sat_battles")
        .update({ status: "aborted" })
        .eq("id", b.id)
        .eq("status", "waiting")
        .is("opponent_id", null)
        .then(() => undefined);
    };
    const onBeforeUnload = () => abortIfWaiting();
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pagehide", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pagehide", onBeforeUnload);
      abortIfWaiting();
    };
  }, [user]);

  // Load + subscribe to battle row
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data } = await supabase.from("sat_battles").select("*").eq("id", battleId).maybeSingle();
      if (!cancelled && data) setBattle(data as unknown as BattleRow);
    };
    load();
    const ch = supabase
      .channel(`sat-battle-${battleId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sat_battles", filter: `id=eq.${battleId}` },
        (payload) => {
          if (payload.new) setBattle(payload.new as unknown as BattleRow);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sat_battle_answers", filter: `battle_id=eq.${battleId}` },
        (payload) => {
          if (payload.eventType === "INSERT" && payload.new) {
            setAnswers((prev) => [...prev, payload.new as unknown as AnswerRow]);
          }
        }
      )
      .subscribe();
    // also load initial answers
    supabase
      .from("sat_battle_answers")
      .select("*")
      .eq("battle_id", battleId)
      .then(({ data }) => {
        if (!cancelled && data) setAnswers(data as unknown as AnswerRow[]);
      });
    return () => {
      cancelled = true;
      supabase.removeChannel(ch);
    };
  }, [battleId]);

  // Fetch the actual question content (from PineSAT) once we have IDs
  const section = battle?.section ?? "ENGLISH";
  const domainKey = battle?.domain || null;
  const { data: pool, isLoading: loadingPool } = usePineSATQuestions(section, domainKey || "_loaded_for_battle");
  const questions: NormalizedQuestion[] = useMemo(() => {
    if (!battle || !pool) return [];
    const map = new Map(pool.map((q) => [q.id, q]));
    const out: NormalizedQuestion[] = [];
    for (const id of battle.question_ids) {
      const q = map.get(id);
      if (q) out.push(q);
    }
    return out;
  }, [battle, pool]);

  const isHost = !!user && battle?.host_id === user.id;
  const isOpponent = !!user && battle?.opponent_id === user.id;
  const isParticipant = isHost || isOpponent;
  const opponentInfo = isHost
    ? { id: battle?.opponent_id, name: battle?.opponent_name }
    : { id: battle?.host_id, name: battle?.host_name };

  // Score map
  const scores = useMemo(() => {
    const map: Record<string, { correct: number; answered: number }> = {};
    for (const a of answers) {
      const cur = map[a.user_id] ?? { correct: 0, answered: 0 };
      cur.answered += 1;
      if (a.is_correct) cur.correct += 1;
      map[a.user_id] = cur;
    }
    return map;
  }, [answers]);

  const myScore = (user && scores[user.id]) || { correct: 0, answered: 0 };
  const oppScore = (opponentInfo.id && scores[opponentInfo.id]) || { correct: 0, answered: 0 };

  // Time remaining
  const elapsedMs = battle?.started_at ? now - new Date(battle.started_at).getTime() : 0;
  const remainingMs = battle ? Math.max(0, battle.time_limit_seconds * 1000 - elapsedMs) : 0;
  const remainingSec = Math.ceil(remainingMs / 1000);

  // Auto-finish when time's up or both finished
  const finishingRef = useRef(false);
  useEffect(() => {
    if (!battle || battle.status !== "active" || !isParticipant) return;
    const myAnswered = myScore.answered >= battle.num_questions;
    const oppAnswered = oppScore.answered >= battle.num_questions;
    const timeUp = remainingMs <= 0;
    if ((myAnswered && oppAnswered) || timeUp) {
      if (finishingRef.current) return;
      finishingRef.current = true;
      // Determine result (host writes; opponent will see it via realtime)
      const finalize = async () => {
        const hostScore = scores[battle.host_id] ?? { correct: 0, answered: 0 };
        const oppId = battle.opponent_id;
        const opp = (oppId && scores[oppId]) || { correct: 0, answered: 0 };
        let winner: string | null = null;
        let result: string;
        if (hostScore.correct > opp.correct) { winner = battle.host_id; result = "host_won"; }
        else if (opp.correct > hostScore.correct) { winner = oppId; result = "opponent_won"; }
        else { result = "draw"; }
        // Only host updates to avoid double writes
        if (isHost) {
          await supabase
            .from("sat_battles")
            .update({
              status: "finished",
              winner_id: winner,
              result,
              finished_at: new Date().toISOString(),
            })
            .eq("id", battle.id)
            .eq("status", "active");
        }
      };
      finalize();
    }
  }, [battle, isParticipant, isHost, myScore.answered, oppScore.answered, remainingMs, scores]);

  if (!battle) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // ── Waiting room ──────────────────────────────────────────────────────────
  if (battle.status === "waiting") {
    const shareLink = `${window.location.origin}/games/sat-battle?id=${battle.id}`;
    return (
      <div className="max-w-xl mx-auto space-y-6">
        <button
          onClick={() => navigate("/games/sat-battle")}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Lobbiga qaytish
        </button>
        <Card className="rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 p-8 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
            <Hourglass className="h-6 w-6 text-primary animate-pulse" />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight mb-1">Raqib kutilmoqda…</h2>
          <p className="text-sm text-muted-foreground mb-6">
            {battle.is_public ? "Ochiq xona — har kim qo'shilishi mumkin" : "Kodingizni do'stingizga yuboring"}
          </p>

          <div className="bg-foreground/[0.04] rounded-2xl p-5 mb-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground mb-2">
              Xona kodi
            </div>
            <div className="text-4xl font-mono font-semibold tracking-[0.3em]">{battle.room_code}</div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="rounded-full gap-2"
              onClick={async () => {
                await navigator.clipboard.writeText(battle.room_code);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Nusxalandi" : "Kodni nusxalash"}
            </Button>
            <Button
              variant="outline"
              className="rounded-full gap-2"
              onClick={async () => {
                await navigator.clipboard.writeText(shareLink);
                toast({ title: "Havola nusxalandi" });
              }}
            >
              <Copy className="h-4 w-4" /> Havola
            </Button>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline" className="rounded-full">
              {battle.section === "ENGLISH" ? "English" : "Math"}
            </Badge>
            <Badge variant="outline" className="rounded-full">
              {battle.domain || "Aralash"}
            </Badge>
            <Badge variant="outline" className="rounded-full">
              {battle.num_questions} ta savol
            </Badge>
            <Badge variant="outline" className="rounded-full">
              {Math.round(battle.time_limit_seconds / 60)} daqiqa
            </Badge>
          </div>

          {isHost && (
            <Button
              variant="ghost"
              className="mt-6 rounded-full text-muted-foreground"
              onClick={async () => {
                await supabase.from("sat_battles").update({ status: "aborted" }).eq("id", battle.id);
                navigate("/games/sat-battle");
              }}
            >
              Bekor qilish
            </Button>
          )}
        </Card>
      </div>
    );
  }

  // ── Finished ──────────────────────────────────────────────────────────────
  if (battle.status === "finished" || battle.status === "aborted") {
    const won = battle.winner_id && battle.winner_id === user?.id;
    const draw = battle.result === "draw";
    return (
      <div className="max-w-xl mx-auto space-y-6">
        <Card className="rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 p-8 text-center">
          <div
            className={cn(
              "mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-4",
              won ? "bg-amber-500/15 text-amber-500" : draw ? "bg-muted text-muted-foreground" : "bg-rose-500/10 text-rose-500"
            )}
          >
            {won ? <Trophy className="h-7 w-7" /> : draw ? <Crown className="h-7 w-7" /> : <Flag className="h-7 w-7" />}
          </div>
          <h2 className="text-3xl font-semibold tracking-tight mb-1">
            {battle.status === "aborted" ? "Bekor qilindi" : won ? "G'olib siz!" : draw ? "Durang" : "Mag'lubiyat"}
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            {battle.status === "aborted" ? "O'yin tugatildi" : "Yakuniy natija"}
          </p>

          <div className="grid grid-cols-2 gap-3 mb-6">
            <ScoreCard
              name={isHost ? "Siz" : battle.host_name || "Host"}
              correct={(scores[battle.host_id] ?? { correct: 0 }).correct}
              total={battle.num_questions}
              winner={battle.winner_id === battle.host_id}
            />
            <ScoreCard
              name={isOpponent ? "Siz" : battle.opponent_name || "Opponent"}
              correct={battle.opponent_id ? (scores[battle.opponent_id] ?? { correct: 0 }).correct : 0}
              total={battle.num_questions}
              winner={!!battle.opponent_id && battle.winner_id === battle.opponent_id}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <Button onClick={() => navigate("/games/sat-battle")} className="rounded-full flex-1 gap-2">
              <Swords className="h-4 w-4" /> Yangi o'yin
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate("/games")}
              className="rounded-full flex-1"
            >
              O'yinlarga
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // ── Active match ──────────────────────────────────────────────────────────
  if (!isParticipant) {
    return (
      <Card className="rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 p-8 text-center">
        <div className="text-base font-semibold mb-2">Bu o'yin allaqachon boshlangan</div>
        <Button onClick={() => navigate("/games/sat-battle")} className="rounded-full">
          Lobbiga qaytish
        </Button>
      </Card>
    );
  }

  return (
    <ActiveMatch
      battle={battle}
      questions={questions}
      loadingPool={loadingPool}
      myScore={myScore}
      oppScore={oppScore}
      opponentName={opponentInfo.name || "Raqib"}
      meName={(isHost ? battle.host_name : battle.opponent_name) || "Siz"}
      remainingSec={remainingSec}
      myAnswers={user ? answers.filter((a) => a.user_id === user.id) : []}
    />
  );
}

function ScoreCard({ name, correct, total, winner }: { name: string; correct: number; total: number; winner: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl p-4 border",
        winner ? "border-amber-500/40 bg-amber-500/5" : "border-border/60 bg-secondary/20"
      )}
    >
      <div className="text-xs text-muted-foreground mb-1 truncate">{name}</div>
      <div className="text-3xl font-semibold tabular-nums">
        {correct}<span className="text-base text-muted-foreground">/{total}</span>
      </div>
      {winner && (
        <div className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-amber-600">
          🏆 G'olib
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Active match UI — renders one question at a time + live scoreboard
// ─────────────────────────────────────────────────────────────────────────────
function ActiveMatch({
  battle, questions, loadingPool, myScore, oppScore,
  opponentName, meName, remainingSec, myAnswers,
}: {
  battle: BattleRow;
  questions: NormalizedQuestion[];
  loadingPool: boolean;
  myScore: { correct: number; answered: number };
  oppScore: { correct: number; answered: number };
  opponentName: string;
  meName: string;
  remainingSec: number;
  myAnswers: AnswerRow[];
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const myIndex = myAnswers.length; // next question to answer
  const total = battle.num_questions;
  const done = myIndex >= total;
  const current = !done ? questions[myIndex] : null;
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<null | "correct" | "wrong">(null);

  const submitAnswer = async (selectedIndex: number) => {
    if (!user || !current || pending) return;
    setPending(true);
    const isCorrect = selectedIndex === current.correct_answer;
    setFeedback(isCorrect ? "correct" : "wrong");
    try {
      const { error } = await supabase.from("sat_battle_answers").insert({
        battle_id: battle.id,
        user_id: user.id,
        question_index: myIndex,
        selected_index: selectedIndex,
        is_correct: isCorrect,
      });
      if (error) throw error;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Xatolik";
      toast({ title: msg, variant: "destructive" });
    } finally {
      setTimeout(() => {
        setFeedback(null);
        setPending(false);
      }, 700);
    }
  };

  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const lowTime = remainingSec <= 30;

  return (
    <div className="space-y-5">
      {/* Live scoreboard */}
      <Card className="rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 p-4 sm:p-5">
        <div className="grid grid-cols-3 gap-3 items-center">
          <div className="text-left">
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground truncate">
              {meName}
            </div>
            <div className="text-2xl sm:text-3xl font-semibold tabular-nums">
              {myScore.correct}
              <span className="text-sm text-muted-foreground"> / {total}</span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              {myScore.answered}/{total} javoblangan
            </div>
          </div>
          <div className="text-center">
            <div
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono font-semibold tabular-nums",
                lowTime
                  ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                  : "bg-foreground/[0.06] text-foreground"
              )}
            >
              <Clock className="h-3.5 w-3.5" />
              {mins}:{secs.toString().padStart(2, "0")}
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mt-1">
              VS
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground truncate">
              {opponentName}
            </div>
            <div className="text-2xl sm:text-3xl font-semibold tabular-nums">
              {oppScore.correct}
              <span className="text-sm text-muted-foreground"> / {total}</span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              {oppScore.answered}/{total} javoblangan
            </div>
          </div>
        </div>
      </Card>

      {/* Question */}
      {loadingPool ? (
        <Card className="rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 p-12 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </Card>
      ) : done ? (
        <Card className="rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 p-10 text-center">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-3">
            <Check className="h-5 w-5 text-emerald-500" />
          </div>
          <div className="text-lg font-semibold tracking-tight">Hammasi yakunlandi!</div>
          <div className="text-sm text-muted-foreground mt-1">
            Raqibingizni kutmoqdamiz…
          </div>
        </Card>
      ) : current ? (
        <Card
          className={cn(
            "rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 p-5 sm:p-7 transition-colors",
            feedback === "correct" && "ring-2 ring-emerald-500/50",
            feedback === "wrong" && "ring-2 ring-rose-500/50"
          )}
        >
          <div className="flex items-center justify-between mb-4 text-xs">
            <Badge variant="outline" className="rounded-full">
              Savol {myIndex + 1} / {total}
            </Badge>
            <Badge variant="outline" className="rounded-full">
              {current.domain}
            </Badge>
          </div>

          <div className={cn("grid gap-5", current.passage_text ? "lg:grid-cols-2" : "")}>
            {current.passage_text && (
              <div className="rounded-2xl bg-secondary/30 border border-border/50 p-4 max-h-[60vh] overflow-y-auto">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                  Matn
                </div>
                <div className="prose prose-sm max-w-none">
                  <MathRenderer text={current.passage_text} />
                </div>
              </div>
            )}

            <div>
              {current.svg_content && (
                <div
                  className="mb-4 [&_svg]:max-w-full [&_svg]:h-auto"
                  dangerouslySetInnerHTML={{ __html: current.svg_content }}
                />
              )}
              <div className="text-base sm:text-lg font-medium tracking-tight mb-5">
                <MathBlock text={current.question_text} />
              </div>

              <div className="space-y-2">
                {current.options.map((opt, idx) => (
                  <motion.button
                    key={idx}
                    whileTap={{ scale: 0.99 }}
                    disabled={pending}
                    onClick={() => submitAnswer(idx)}
                    className={cn(
                      "w-full text-left rounded-2xl border px-4 py-3 transition-all",
                      "border-border/60 bg-secondary/20 hover:border-foreground/30 hover:bg-secondary/40",
                      "disabled:opacity-60 disabled:cursor-not-allowed"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className="shrink-0 w-7 h-7 rounded-full bg-background border border-border/60 flex items-center justify-center text-xs font-semibold">
                        {"ABCD"[idx]}
                      </div>
                      <div className="flex-1 text-sm">
                        <MathRenderer text={opt} />
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          </div>

          <AnimatePresence>
            {feedback && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={cn(
                  "mt-4 text-center text-sm font-semibold rounded-full py-2",
                  feedback === "correct" ? "bg-emerald-500/15 text-emerald-600" : "bg-rose-500/15 text-rose-600"
                )}
              >
                {feedback === "correct" ? "✓ To'g'ri" : "✗ Noto'g'ri"}
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      ) : (
        <Card className="rounded-3xl bg-card/60 backdrop-blur-xl border-border/60 p-8 text-center text-sm text-muted-foreground">
          Savol topilmadi.
        </Card>
      )}
    </div>
  );
}
