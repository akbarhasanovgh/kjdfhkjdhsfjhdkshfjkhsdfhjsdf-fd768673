/**
 * Cost-effective cloud sync for study artifacts with conflict resolution.
 *
 * Strategy:
 *  - localStorage = instant offline cache (also stores `localUpdatedAt`)
 *  - cloud  = source of truth, but never blindly overwrites concurrent edits
 *  - Conflict policy:
 *      • drawings  → Last-Write-Wins by `updated_at`
 *      • notes     → 3-way merge: if both sides diverged, keep BOTH
 *                    by appending the cloud version under a separator,
 *                    so user data is never lost on cross-device edits.
 *  - Writes go through SECURITY DEFINER RPCs that compare a baseline
 *    `updated_at`. If the cloud moved past the baseline, the RPC returns
 *    `conflict=true` + the cloud row, and the client reconciles in one trip.
 *  - Debounced (text 3s, drawings 5s); empty payloads skipped.
 *  - `prefetchSyncDelta()` lets the app warm a per-user cache with a single
 *    RPC call (delta since last seen ts) instead of one SELECT per item.
 */
import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

type Table = "video_notes" | "study_drawings";

type SyncOpts = {
  /** unique identifier for this artifact (e.g. `original-video:<uuid>`) */
  key: string | undefined;
  table: Table;
  /** Column that holds the payload (kept for caller clarity) */
  column: "content" | "data";
  /** Current local value (string for text, json-serialisable for drawings) */
  value: unknown;
  /** Setter used to hydrate / reconcile local state from cloud */
  onHydrate: (cloudValue: unknown) => void;
  /** Debounce ms for writes (text: ~3000, drawings: ~5000) */
  debounceMs?: number;
  /** Skip writes when value is "empty" (e.g. "" or []) */
  isEmpty?: (v: unknown) => boolean;
};

/* ──────────────────────────────────────────────────────────── */
/*  Process-level cache populated by `prefetchSyncDelta`.        */
/*  Keyed by `${table}::${item_id}` → { payload, updated_at }.   */
/*  Lets the per-component hook skip its initial SELECT if data  */
/*  is already in the warm cache.                                */
/* ──────────────────────────────────────────────────────────── */
type CacheEntry = { payload: unknown; updatedAt: string };
const warmCache = new Map<string, CacheEntry>();
const cacheKey = (t: Table | "user_kv", k: string) => `${t}::${k}`;

const LS_LAST_SYNC = (uid: string) => `cloud-sync:last-pull:${uid}`;
const LS_LOCAL_TS = (t: Table, k: string) =>
  `cloud-sync:local-ts:${t}:${k}`;

/** Batched delta hydrate: one RPC fetches every row touched since the
 *  last successful pull for the current user. Cuts startup reads from
 *  O(items) to O(1). Safe to call from app shell on auth-ready. */
export async function prefetchSyncDelta(userId: string | undefined) {
  if (!userId) return;
  const since =
    (typeof window !== "undefined" &&
      localStorage.getItem(LS_LAST_SYNC(userId))) ||
    "1970-01-01T00:00:00Z";

  const { data, error } = await supabase.rpc("sync_hydrate_delta", {
    since_ts: since,
  });
  if (error || !Array.isArray(data)) return;

  let maxTs = since;
  for (const row of data as Array<{
    source: string;
    item_key: string;
    payload: unknown;
    updated_at: string;
  }>) {
    warmCache.set(cacheKey(row.source as any, row.item_key), {
      payload: row.payload,
      updatedAt: row.updated_at,
    });
    if (row.updated_at > maxTs) maxTs = row.updated_at;
  }
  try {
    localStorage.setItem(LS_LAST_SYNC(userId), maxTs);
  } catch {}
}

/* ──────────────────────────────────────────────────────────── */
/*  Conflict-resolution helpers                                  */
/* ──────────────────────────────────────────────────────────── */
function mergeNotes(local: string, cloud: string): string {
  if (!local) return cloud;
  if (!cloud) return local;
  if (local === cloud) return local;
  // 3-way-ish merge: preserve both. We can't true-merge HTML safely,
  // but keeping both is strictly better than data loss.
  return (
    cloud +
    '<hr data-merge="conflict" style="border:0;border-top:1px dashed #999;margin:12px 0" />' +
    '<p style="font-size:12px;color:#999"><em>↓ Boshqa qurilmadagi nusxa</em></p>' +
    local
  );
}

function pickNewer<T>(
  local: T,
  localTs: number,
  cloud: T,
  cloudTs: number,
): T {
  return cloudTs > localTs ? cloud : local;
}

/* ──────────────────────────────────────────────────────────── */

export function useCloudStudySync({
  key,
  table,
  column,
  value,
  onHydrate,
  debounceMs = 3000,
  isEmpty,
}: SyncOpts) {
  const { user } = useAuth();
  const userId = user?.id;
  const hydratedRef = useRef(false);
  const lastWrittenRef = useRef<string | null>(null);
  /** Authoritative cloud `updated_at` we last observed — our concurrency baseline. */
  const baselineTsRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset hydration when key or user changes
  useEffect(() => {
    hydratedRef.current = false;
    lastWrittenRef.current = null;
    baselineTsRef.current = null;
  }, [key, userId]);

  // ── Hydrate ──
  useEffect(() => {
    if (!userId || !key) return;
    let cancelled = false;

    const apply = (cloudPayload: unknown, cloudTs: string) => {
      const localTsRaw = (() => {
        try {
          return localStorage.getItem(LS_LOCAL_TS(table, key)) || "0";
        } catch {
          return "0";
        }
      })();
      const localTs = Number(localTsRaw) || 0;
      const cloudTsMs = Date.parse(cloudTs);
      baselineTsRef.current = cloudTs;

      if (table === "video_notes") {
        const localStr = typeof value === "string" ? value : "";
        // No local edits since last sync → just take cloud
        if (!localStr || localTs === 0) {
          onHydrate(cloudPayload);
          lastWrittenRef.current = JSON.stringify(cloudPayload);
        } else if (cloudTsMs > localTs) {
          // Both sides edited → merge to avoid data loss
          const merged = mergeNotes(localStr, String(cloudPayload ?? ""));
          onHydrate(merged);
          lastWrittenRef.current = null; // force resync of merged result
        }
      } else {
        // drawings → strict LWW
        const winner = pickNewer(value, localTs, cloudPayload, cloudTsMs);
        if (winner === cloudPayload) {
          onHydrate(cloudPayload);
          lastWrittenRef.current = JSON.stringify(cloudPayload);
        }
      }
      hydratedRef.current = true;
    };

    // 1) Try warm cache (populated by `prefetchSyncDelta`)
    const cached = warmCache.get(cacheKey(table, key));
    if (cached) {
      apply(cached.payload, cached.updatedAt);
      return;
    }

    // 2) Fall back to a single targeted SELECT
    (async () => {
      const { data, error } = await supabase
        .from(table)
        .select(`${column}, updated_at`)
        .eq("user_id", userId)
        .eq("item_id", key)
        .maybeSingle();
      if (cancelled) return;
      if (!error && data && (data as any)[column] != null) {
        apply((data as any)[column], (data as any).updated_at);
      } else {
        hydratedRef.current = true;
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, key, table]);

  // ── Track local edits with a timestamp (used by hydrate to detect divergence) ──
  useEffect(() => {
    if (!userId || !key) return;
    if (!hydratedRef.current) return;
    if (isEmpty?.(value)) return;
    try {
      localStorage.setItem(LS_LOCAL_TS(table, key), String(Date.now()));
    } catch {}
  }, [value, userId, key, table, isEmpty]);

  // ── Debounced write-through with optimistic concurrency ──
  useEffect(() => {
    if (!userId || !key) return;
    if (!hydratedRef.current) return;

    const serialized = JSON.stringify(value);
    if (serialized === lastWrittenRef.current) return;
    if (isEmpty?.(value)) return;

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      const baseline = baselineTsRef.current;
      const rpc =
        table === "video_notes" ? "sync_upsert_note" : "sync_upsert_drawing";
      const params: Record<string, unknown> =
        table === "video_notes"
          ? {
              p_item_id: key,
              p_content: String(value ?? ""),
              p_base_updated_at: baseline,
            }
          : {
              p_item_id: key,
              p_data: value as any,
              p_base_updated_at: baseline,
            };

      const { data, error } = await supabase.rpc(rpc as any, params as any);
      if (error) return;
      const row = Array.isArray(data) ? (data[0] as any) : (data as any);
      if (!row) return;

      if (row.conflict) {
        // Cloud changed beneath us → reconcile
        const cloudPayload = table === "video_notes" ? row.content : row.data;
        if (table === "video_notes") {
          const merged = mergeNotes(String(value ?? ""), String(cloudPayload ?? ""));
          onHydrate(merged);
          lastWrittenRef.current = null; // will retry with merged value
        } else {
          // drawings: cloud wins under strict LWW (cloud ts is newer)
          onHydrate(cloudPayload);
          lastWrittenRef.current = JSON.stringify(cloudPayload);
        }
        baselineTsRef.current = row.updated_at;
      } else {
        baselineTsRef.current = row.updated_at;
        lastWrittenRef.current = serialized;
        // Bump global pull cursor so prefetch won't re-pull our own write
        try {
          localStorage.setItem(LS_LAST_SYNC(userId), row.updated_at);
        } catch {}
      }
    }, debounceMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, userId, key, table]);
}
