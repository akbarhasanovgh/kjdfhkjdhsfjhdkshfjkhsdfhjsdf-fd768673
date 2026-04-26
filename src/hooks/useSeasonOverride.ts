/**
 * Subscribes to the global `season_override` admin setting and exposes the
 * effective season for the current viewer.
 *
 *   value = "auto"     → fall back to device-clock detection
 *   value = "winter"…  → admin-forced season for everyone
 *
 * Realtime keeps every open tab in sync the moment an admin flips it.
 */
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { detectSeason, getSeasonTheme, type Season, type SeasonTheme } from "@/lib/season";

export type SeasonOverride = "auto" | Season;

const SETTING_KEY = "season_override";

function parseOverride(raw: unknown): SeasonOverride {
  const v = typeof raw === "string" ? raw : "auto";
  if (v === "winter" || v === "spring" || v === "summer" || v === "autumn") return v;
  return "auto";
}

export function useSeasonOverride(): {
  override: SeasonOverride;
  effectiveSeason: Season;
  theme: SeasonTheme;
  loading: boolean;
} {
  const [override, setOverride] = useState<SeasonOverride>("auto");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabase
      .from("app_settings")
      .select("value")
      .eq("key", SETTING_KEY)
      .maybeSingle()
      .then(({ data }) => {
        if (!mounted) return;
        setOverride(parseOverride(data?.value));
        setLoading(false);
      });

    const channel = supabase
      .channel("app-settings-season")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_settings", filter: `key=eq.${SETTING_KEY}` },
        (payload) => {
          const next = (payload.new as { value?: unknown } | null)?.value;
          setOverride(parseOverride(next));
        },
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const effectiveSeason: Season = override === "auto" ? detectSeason() : override;
  const theme = getSeasonTheme(
    override === "auto"
      ? new Date()
      : // Construct a sentinel date in the middle of the chosen season so
        // getSeasonTheme returns the right palette without us re-implementing it.
        new Date(seasonAnchorMonth(override), 15),
  );

  return { override, effectiveSeason, theme, loading };
}

function seasonAnchorMonth(season: Season): number {
  switch (season) {
    case "winter":
      return 0; // January
    case "spring":
      return 3; // April
    case "summer":
      return 6; // July
    case "autumn":
      return 9; // October
  }
}

/** Admin-only mutation. RLS will reject this for non-admins. */
export async function setSeasonOverride(value: SeasonOverride) {
  const { error } = await supabase
    .from("app_settings")
    .update({ value: JSON.stringify(value) as unknown as object, updated_at: new Date().toISOString() })
    .eq("key", SETTING_KEY);
  if (error) throw error;
}
