-- Indexes for cost-effective sync hydration at scale
-- PK already covers (user_id, item_id) point lookups. We add covering indexes
-- so the "delta hydrate" RPC can do a single index scan per user.
CREATE INDEX IF NOT EXISTS idx_study_drawings_user_updated
  ON public.study_drawings (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_video_notes_user_updated
  ON public.video_notes (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_kv_user_updated
  ON public.user_kv (user_id, updated_at DESC);

-- ──────────────────────────────────────────────────────────────────
-- Batched delta hydrate: returns only rows changed since `since_ts`
-- across the three sync tables in ONE round-trip. Cuts hydrate cost
-- from 3 SELECTs per video × N videos to 1 SELECT per session.
-- ──────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.sync_hydrate_delta(since_ts timestamptz)
RETURNS TABLE (
  source text,
  item_key text,
  payload jsonb,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 'video_notes'::text, item_id, to_jsonb(content), updated_at
    FROM public.video_notes
   WHERE user_id = auth.uid() AND updated_at > since_ts
  UNION ALL
  SELECT 'study_drawings'::text, item_id, data, updated_at
    FROM public.study_drawings
   WHERE user_id = auth.uid() AND updated_at > since_ts
  UNION ALL
  SELECT 'user_kv'::text, key, value, updated_at
    FROM public.user_kv
   WHERE user_id = auth.uid() AND updated_at > since_ts;
$$;

REVOKE ALL ON FUNCTION public.sync_hydrate_delta(timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sync_hydrate_delta(timestamptz) TO authenticated;

-- ──────────────────────────────────────────────────────────────────
-- Conditional write with optimistic concurrency (LWW for drawings,
-- caller-supplied merged content for notes). Returns the authoritative
-- row so the client can reconcile without a follow-up SELECT.
-- ──────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.sync_upsert_drawing(
  p_item_id text,
  p_data jsonb,
  p_base_updated_at timestamptz
)
RETURNS TABLE (data jsonb, updated_at timestamptz, conflict boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  existing_updated timestamptz;
  existing_data jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'auth required';
  END IF;

  SELECT sd.updated_at, sd.data INTO existing_updated, existing_data
    FROM public.study_drawings sd
   WHERE sd.user_id = auth.uid() AND sd.item_id = p_item_id;

  -- Cloud moved past our baseline ⇒ conflict, return cloud version
  IF existing_updated IS NOT NULL
     AND p_base_updated_at IS NOT NULL
     AND existing_updated > p_base_updated_at THEN
    RETURN QUERY SELECT existing_data, existing_updated, true;
    RETURN;
  END IF;

  INSERT INTO public.study_drawings (user_id, item_id, data, updated_at)
  VALUES (auth.uid(), p_item_id, p_data, now())
  ON CONFLICT (user_id, item_id) DO UPDATE
    SET data = EXCLUDED.data, updated_at = now();

  RETURN QUERY
    SELECT sd.data, sd.updated_at, false
      FROM public.study_drawings sd
     WHERE sd.user_id = auth.uid() AND sd.item_id = p_item_id;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_upsert_drawing(text, jsonb, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sync_upsert_drawing(text, jsonb, timestamptz) TO authenticated;

CREATE OR REPLACE FUNCTION public.sync_upsert_note(
  p_item_id text,
  p_content text,
  p_base_updated_at timestamptz
)
RETURNS TABLE (content text, updated_at timestamptz, conflict boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  existing_updated timestamptz;
  existing_content text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'auth required';
  END IF;

  SELECT vn.updated_at, vn.content INTO existing_updated, existing_content
    FROM public.video_notes vn
   WHERE vn.user_id = auth.uid() AND vn.item_id = p_item_id;

  -- Cloud moved past our baseline ⇒ return cloud so client can merge
  IF existing_updated IS NOT NULL
     AND p_base_updated_at IS NOT NULL
     AND existing_updated > p_base_updated_at THEN
    RETURN QUERY SELECT existing_content, existing_updated, true;
    RETURN;
  END IF;

  INSERT INTO public.video_notes (user_id, item_id, content, updated_at)
  VALUES (auth.uid(), p_item_id, p_content, now())
  ON CONFLICT (user_id, item_id) DO UPDATE
    SET content = EXCLUDED.content, updated_at = now();

  RETURN QUERY
    SELECT vn.content, vn.updated_at, false
      FROM public.video_notes vn
     WHERE vn.user_id = auth.uid() AND vn.item_id = p_item_id;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_upsert_note(text, text, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sync_upsert_note(text, text, timestamptz) TO authenticated;