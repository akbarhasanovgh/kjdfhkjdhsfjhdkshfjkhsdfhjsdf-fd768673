DO $$
DECLARE pol record;
BEGIN
  FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename='landing_video' AND cmd='SELECT' LOOP
    EXECUTE format('DROP POLICY %I ON public.landing_video', pol.policyname);
  END LOOP;
END$$;

CREATE POLICY "Anyone can read active landing video"
ON public.landing_video FOR SELECT
USING (is_active = true);

CREATE POLICY "Admins can read all landing video"
ON public.landing_video FOR SELECT
TO authenticated
USING (public.is_admin());