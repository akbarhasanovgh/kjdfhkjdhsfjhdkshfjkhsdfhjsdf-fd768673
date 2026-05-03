// SAT Battle history + stats card for the Dashboard.
// Pulls the current user's finished battles (RLS already restricts to
// participants), computes win/loss/draw stats and shows the last 5 matches.

import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Swords, Trophy, Flag, Crown, ArrowRight, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface BattleHistoryRow {
  id: string;
  host_id: string;
  host_name: string | null;
  opponent_id: string | null;
  opponent_name: string | null;
  section: "ENGLISH" | "MATH";
  num_questions: number;
  winner_id: string | null;
  result: string | null;
  finished_at: string | null;
  status: string;
}

export function SATBattleHistoryCard() {
  const { user } = useAuth();

  const { data: battles, isLoading } = useQuery({
    queryKey: ["sat-battle-history", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sat_battles")
        .select(
          "id, host_id, host_name, opponent_id, opponent_name, section, num_questions, winner_id, result, finished_at, status"
        )
        .or(`host_id.eq.${user!.id},opponent_id.eq.${user!.id}`)
        .eq("status", "finished")
        .order("finished_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return (data ?? []) as BattleHistoryRow[];
    },
    staleTime: 30_000,
  });

  const stats = useMemo(() => {
    if (!battles || !user) return { played: 0, wins: 0, losses: 0, draws: 0, winRate: 0 };
    let wins = 0,
      losses = 0,
      draws = 0;
    for (const b of battles) {
      if (b.result === "draw") draws++;
      else if (b.winner_id && b.winner_id === user.id) wins++;
      else losses++;
    }
    const played = battles.length;
    const winRate = played ? Math.round((wins / played) * 100) : 0;
    return { played, wins, losses, draws, winRate };
  }, [battles, user]);

  return (
    <Card className="border-2 border-foreground hover:shadow-brutal transition-all duration-300">
      <div className="h-2 bg-coral" />
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-3 text-base font-black uppercase tracking-tight">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 bg-coral border-2 border-foreground flex items-center justify-center shrink-0">
              <Swords className="w-4 h-4 text-white" />
            </div>
            <span className="truncate">SAT Battle</span>
          </div>
          <Link to="/games/sat-battle" className="shrink-0">
            <Button
              size="sm"
              className="font-bold uppercase tracking-wide bg-foreground text-background border-2 border-foreground shadow-brutal-sm hover:shadow-brutal h-8 text-[11px] px-3"
            >
              O'ynash <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Stats grid */}
        <div className="grid grid-cols-4 gap-2">
          <StatTile label="O'ynagan" value={stats.played} />
          <StatTile label="G'alaba" value={stats.wins} accent="text-emerald-600" />
          <StatTile label="Mag'lub." value={stats.losses} accent="text-rose-600" />
          <StatTile label="% G'alaba" value={`${stats.winRate}%`} />
        </div>

        {/* Recent matches */}
        <div>
          <div className="text-[10px] font-black uppercase tracking-[0.12em] text-muted-foreground mb-2">
            Oxirgi o'yinlar
          </div>
          {isLoading ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : !battles || battles.length === 0 ? (
            <div className="text-xs text-muted-foreground py-6 text-center border-2 border-dashed border-foreground/20">
              Hali o'yin o'ynamadingiz. SAT Battle’da raqib toping!
            </div>
          ) : (
            <ul className="divide-y divide-foreground/10 border-2 border-foreground">
              {battles.slice(0, 5).map((b) => {
                const won = b.winner_id && b.winner_id === user?.id;
                const draw = b.result === "draw";
                const opp =
                  b.host_id === user?.id ? b.opponent_name || "Raqib" : b.host_name || "Host";
                return (
                  <li
                    key={b.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 sm:px-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={cn(
                          "w-7 h-7 flex items-center justify-center border-2 border-foreground shrink-0",
                          won
                            ? "bg-emerald-500 text-white"
                            : draw
                              ? "bg-secondary text-foreground"
                              : "bg-rose-500 text-white"
                        )}
                      >
                        {won ? (
                          <Trophy className="h-3.5 w-3.5" />
                        ) : draw ? (
                          <Crown className="h-3.5 w-3.5" />
                        ) : (
                          <Flag className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold truncate">
                          vs {opp}
                        </div>
                        <div className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
                          {b.section === "ENGLISH" ? "English" : "Math"} · {b.num_questions} ta ·{" "}
                          {b.finished_at ? new Date(b.finished_at).toLocaleDateString() : ""}
                        </div>
                      </div>
                    </div>
                    <Badge
                      className={cn(
                        "text-[10px] font-black uppercase border-2 border-foreground shrink-0",
                        won
                          ? "bg-emerald-500 text-white"
                          : draw
                            ? "bg-secondary text-foreground"
                            : "bg-rose-500 text-white"
                      )}
                    >
                      {won ? "G'alaba" : draw ? "Durang" : "Mag'lub."}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function StatTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent?: string;
}) {
  return (
    <div className="border-2 border-foreground bg-card p-2 sm:p-3 text-center">
      <div className={cn("text-lg sm:text-xl font-black tabular-nums", accent)}>{value}</div>
      <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
    </div>
  );
}
