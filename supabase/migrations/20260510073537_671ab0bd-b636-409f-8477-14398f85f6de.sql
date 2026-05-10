DROP POLICY IF EXISTS "Admins can manage landing video" ON public.landing_video;

CREATE POLICY "Admins can insert landing video"
ON public.landing_video FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update landing video"
ON public.landing_video FOR UPDATE
TO authenticated
USING (public.is_admin());

CREATE POLICY "Admins can delete landing video"
ON public.landing_video FOR DELETE
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can read all landing video" ON public.landing_video;
CREATE POLICY "Admins can read all landing video"
ON public.landing_video FOR SELECT
TO authenticated
USING (public.is_admin());