
-- 1) HTTP response cache (server-side cache for upstream API calls)
CREATE TABLE IF NOT EXISTS public.http_response_cache (
  cache_key TEXT PRIMARY KEY,
  namespace TEXT NOT NULL,
  payload JSONB NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_http_response_cache_expires ON public.http_response_cache(expires_at);
CREATE INDEX IF NOT EXISTS idx_http_response_cache_namespace ON public.http_response_cache(namespace);

GRANT ALL ON public.http_response_cache TO service_role;

ALTER TABLE public.http_response_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service role manages cache"
ON public.http_response_cache
FOR ALL
TO service_role
USING (true) WITH CHECK (true);

-- 2) Static snapshots bucket (public read, service-role write)
INSERT INTO storage.buckets (id, name, public)
VALUES ('static-snapshots', 'static-snapshots', true)
ON CONFLICT (id) DO NOTHING;

DO $$ BEGIN
  CREATE POLICY "Public can read static snapshots"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'static-snapshots');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Service role writes static snapshots"
  ON storage.objects FOR ALL
  TO service_role
  USING (bucket_id = 'static-snapshots')
  WITH CHECK (bucket_id = 'static-snapshots');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3) Tiered audit/usage cleanup
CREATE OR REPLACE FUNCTION public.cleanup_audit_data()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  promo_deleted INT := 0;
  usage_deleted INT := 0;
  cache_deleted INT := 0;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can run cleanup';
  END IF;

  -- Promocode brute-force log: keep 90 days
  DELETE FROM public.promocode_attempts
   WHERE created_at < now() - interval '90 days';
  GET DIAGNOSTICS promo_deleted = ROW_COUNT;

  -- Expired usage counters older than 180 days (already-reset rows)
  DELETE FROM public.user_usage
   WHERE reset_at < now() - interval '180 days';
  GET DIAGNOSTICS usage_deleted = ROW_COUNT;

  -- Expired HTTP cache rows
  DELETE FROM public.http_response_cache
   WHERE expires_at < now() - interval '1 day';
  GET DIAGNOSTICS cache_deleted = ROW_COUNT;

  RETURN jsonb_build_object(
    'promocode_attempts_deleted', promo_deleted,
    'user_usage_deleted', usage_deleted,
    'http_cache_deleted', cache_deleted,
    'ran_at', now()
  );
END;
$fn$;

REVOKE ALL ON FUNCTION public.cleanup_audit_data() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cleanup_audit_data() TO authenticated;

-- 4) Public RPC to fetch cached entry (used by edge functions via service role)
CREATE OR REPLACE FUNCTION public.http_cache_get(p_key TEXT)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT payload FROM public.http_response_cache
   WHERE cache_key = p_key AND expires_at > now()
   LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.http_cache_get(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.http_cache_get(TEXT) TO service_role;
