-- Drop the existing combined ALL policies (USING-only, no WITH CHECK) and
-- replace them with explicit per-command policies that include WITH CHECK
-- for INSERT/UPDATE. Restrict to authenticated role for tighter scoping.

-- vocab_sets ---------------------------------------------------------------
DROP POLICY IF EXISTS "Admins can manage vocab sets" ON public.vocab_sets;

CREATE POLICY "Admins can insert vocab sets"
  ON public.vocab_sets
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update vocab sets"
  ON public.vocab_sets
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete vocab sets"
  ON public.vocab_sets
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Admin SELECT — admins must always see all sets (including inactive),
-- not just the public "is_active = true" subset.
CREATE POLICY "Admins can view all vocab sets"
  ON public.vocab_sets
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- vocab_words --------------------------------------------------------------
DROP POLICY IF EXISTS "Admins can manage vocab words" ON public.vocab_words;

CREATE POLICY "Admins can insert vocab words"
  ON public.vocab_words
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update vocab words"
  ON public.vocab_words
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete vocab words"
  ON public.vocab_words
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Admin SELECT — admins must see all words, including those belonging to
-- inactive sets (for editing).
CREATE POLICY "Admins can view all vocab words"
  ON public.vocab_words
  FOR SELECT
  TO authenticated
  USING (public.is_admin());