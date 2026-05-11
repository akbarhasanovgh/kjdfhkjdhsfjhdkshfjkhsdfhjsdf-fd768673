/**
 * Cost-effective cloud sync for study artifacts.
 *
 * Strategy:
 *  - localStorage = instant cache & offline buffer (source on first paint)
 *  - cloud = source of truth on hydrate (last-write-wins via updated_at)
 *  - writes are debounced (text 3s, drawings 5s) to keep row writes minimal
 *  - empty payloads are skipped (no row spam)
 *  - skipped entirely when user is not authenticated
 */
import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

type SyncOpts = {
  /** unique identifier for this artifact (e.g. `original-video:<uuid>`) */
  key: string | undefined;
  /** Supabase table */
  table: "video_notes" | "study_drawings";
  /** Column that holds the payload */
  column: "content" | "data";
  /** Current local value (string for text, json-serialisable for drawings) */
  value: unknown;
  /** Setter to hydrate local state when cloud has newer data */
  onHydrate: (cloudValue: unknown) => void;
  /** Debounce ms for writes (text: ~3000, drawings: ~5000) */
  debounceMs?: number;
  /** Skip writes when value is "empty" (e.g. "" or []) */
  isEmpty?: (v: unknown) => boolean;
};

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
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset hydration when key or user changes
  useEffect(() => {
    hydratedRef.current = false;
    lastWrittenRef.current = null;
  }, [key, userId]);

  // ── Hydrate from cloud once per (user,key) ──
  useEffect(() => {
    if (!userId || !key) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from(table)
        .select(`${column}, updated_at`)
        .eq("user_id", userId)
        .eq("item_id", key)
        .maybeSingle();
      if (cancelled) return;
      if (!error && data && (data as any)[column] != null) {
        onHydrate((data as any)[column]);
        lastWrittenRef.current = JSON.stringify((data as any)[column]);
      }
      hydratedRef.current = true;
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, key]);

  // ── Debounced write-through ──
  useEffect(() => {
    if (!userId || !key) return;
    // Don't write before we've checked the cloud (avoid clobbering newer cloud data)
    if (!hydratedRef.current) return;

    const serialized = JSON.stringify(value);
    if (serialized === lastWrittenRef.current) return;
    if (isEmpty?.(value)) {
      // Skip writing empty payloads (saves rows for unused items)
      return;
    }

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      const payload: Record<string, unknown> = {
        user_id: userId,
        item_id: key,
        [column]: value,
      };
      const { error } = await supabase
        .from(table)
        .upsert(payload, { onConflict: "user_id,item_id" });
      if (!error) lastWrittenRef.current = serialized;
    }, debounceMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, userId, key]);
}
