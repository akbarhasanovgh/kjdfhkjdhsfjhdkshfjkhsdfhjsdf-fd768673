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
import { detectSeason, getSeasonThemeBySeason, type Season, type SeasonTheme } from "@/lib/season";

export type SeasonOverride = "auto" | Season;

const SETTING_KEY = "season_override";

export function parseSeasonOverride(raw: unknown): SeasonOverride {
  // Realtime sometimes hands jsonb back as the raw JSON text
  // (e.g. `"winter"` *with* surrounding quotes) instead of the parsed value.
  // Normalize both shapes.
  let v: unknown = raw;
  if (typeof v === "string") {
    const trimmed = v.trim();
    if (
      (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'"))
    ) {
      try {
        v = JSON.parse(trimmed.replace(/^'|'$/g, '"'));
      } catch {
        v = trimmed.slice(1, -1);
      }
    }
  }
  if (v === "auto" || v === "winter" || v === "spring" || v === "summer" || v === "autumn") return v;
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

    const fetchNow = async () => {
      const { data } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", SETTING_KEY)
        .maybeSingle();
      if (!mounted) return;
      setOverride(parseSeasonOverride(data?.value));
      setLoading(false);
    };

    fetchNow();

    const channel = supabase
      .channel("app-settings-season")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_settings", filter: `key=eq.${SETTING_KEY}` },
        (payload) => {
          const next = (payload.new as { value?: unknown } | null)?.value;
          setOverride(parseSeasonOverride(next));
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") fetchNow();
      });

    // Safety net: re-sync whenever the tab becomes visible again.
    const onVisible = () => {
      if (document.visibilityState === "visible") fetchNow();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const effectiveSeason: Season = override === "auto" ? detectSeason() : override;
  const theme = getSeasonThemeBySeason(effectiveSeason);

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
  const { data, error } = await supabase
    .from("app_settings")
    .upsert({ key: SETTING_KEY, value, updated_at: new Date().toISOString() }, { onConflict: "key" })
    .select("value")
    .single();
  if (error) throw error;
  return parseSeasonOverride(data?.value);
}
