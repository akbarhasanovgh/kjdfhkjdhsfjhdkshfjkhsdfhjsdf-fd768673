
-- Add DELETE policy for profiles so users can delete their own profile (GDPR compliance)
CREATE POLICY "Users can delete their own profile"
ON public.profiles FOR DELETE
USING (auth.uid() = user_id);

-- Add policy for users to view their own page views
CREATE POLICY "Users can view their own page views"
ON public.page_views FOR SELECT
USING (auth.uid() = user_id);

-- Allow users to delete their own page view history
CREATE POLICY "Users can delete their own page views"
ON public.page_views FOR DELETE
USING (auth.uid() = user_id);
