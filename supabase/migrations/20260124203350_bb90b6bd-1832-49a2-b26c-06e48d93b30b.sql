
-- Fix user_badges policy - users should only see their own badges in the user_badges table
-- But badges themselves (the badge definitions) should remain public
DROP POLICY IF EXISTS "Users can view all badges" ON public.user_badges;

-- Users can only view their own earned badges
CREATE POLICY "Users can view their own badges"
ON public.user_badges FOR SELECT
USING (auth.uid() = user_id);

-- Admins can view all user badges for analytics
CREATE POLICY "Admins can view all user badges"
ON public.user_badges FOR SELECT
USING (is_admin());
