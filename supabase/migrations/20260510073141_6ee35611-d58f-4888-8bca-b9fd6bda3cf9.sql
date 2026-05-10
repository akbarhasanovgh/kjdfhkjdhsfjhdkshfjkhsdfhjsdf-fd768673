DROP POLICY IF EXISTS "Active page previews are viewable by everyone" ON public.page_previews;

CREATE POLICY "Anyone can read active page previews"
ON public.page_previews FOR SELECT
USING (is_active = true);

CREATE POLICY "Admins can read all page previews"
ON public.page_previews FOR SELECT
TO authenticated
USING (public.is_admin());