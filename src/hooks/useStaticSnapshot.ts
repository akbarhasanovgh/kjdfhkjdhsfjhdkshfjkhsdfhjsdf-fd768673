// useStaticSnapshot
// ─────────────────────────────────────────────────────────────────────────────
// Reads a precomputed JSON snapshot from the public `static-snapshots` bucket
// (served via Supabase Smart CDN, ~20ms warm). Falls back to a caller-provided
// live DB query if the snapshot is missing, stale beyond `maxAgeMs`, or fails.
//
// This is a pure-performance optimization — every code path eventually returns
// the same shape as the live query, so removing snapshots is a no-op rollback.
// ─────────────────────────────────────────────────────────────────────────────

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface Snapshot<T> {
  items: T[];
  generated_at: string;
}

function snapshotUrl(path: string): string {
  const { data } = supabase.storage.from("static-snapshots").getPublicUrl(path);
  return data.publicUrl;
}

async function fetchSnapshot<T>(path: string, maxAgeMs: number): Promise<T[] | null> {
  try {
    const res = await fetch(snapshotUrl(path), { cache: "default" });
    if (!res.ok) return null;
    const json = (await res.json()) as Snapshot<T>;
    if (!json?.items || !Array.isArray(json.items)) return null;
    const generatedAt = json.generated_at ? new Date(json.generated_at).getTime() : 0;
    if (Date.now() - generatedAt > maxAgeMs) return null;
    return json.items;
  } catch {
    return null;
  }
}

export interface UseStaticSnapshotOptions<T> {
  /** Snapshot filename in the static-snapshots bucket (e.g. "universities.json"). */
  path: string;
  /** Stable react-query key prefix used for caching. */
  queryKey: readonly unknown[];
  /** Fallback live query — runs only if the snapshot is missing/stale/failed. */
  liveQuery: () => Promise<T[]>;
  /** Maximum age of the snapshot before we ignore it and hit the live query (default 25h). */
  maxAgeMs?: number;
  /** react-query staleTime override. */
  staleTime?: number;
  enabled?: boolean;
}

/**
 * Tries the precomputed snapshot first; falls back to the live query
 * automatically if the snapshot is missing, too old, or fails to parse.
 */
export function useStaticSnapshot<T>(opts: UseStaticSnapshotOptions<T>) {
  const maxAgeMs = opts.maxAgeMs ?? 25 * 60 * 60 * 1000;
  return useQuery({
    queryKey: ["static-snapshot", opts.path, ...opts.queryKey],
    queryFn: async () => {
      const snap = await fetchSnapshot<T>(opts.path, maxAgeMs);
      if (snap) return snap;
      return await opts.liveQuery();
    },
    staleTime: opts.staleTime ?? 10 * 60 * 1000,
    enabled: opts.enabled !== false,
  });
}
