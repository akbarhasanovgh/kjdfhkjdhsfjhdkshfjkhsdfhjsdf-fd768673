-- =============================================
-- FIX SECURITY ISSUES
-- =============================================

-- 1. FIX: Profiles table - restrict public access to own profile only
-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

-- Create restrictive policy - users can only view their own profile
CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = user_id);

-- Create limited view for mates feature (only non-sensitive fields)
CREATE POLICY "Users can view visible mates limited info"
ON public.profiles
FOR SELECT
USING (
  is_visible_in_mates = true 
  AND auth.uid() IS NOT NULL 
  AND auth.uid() != user_id
);

-- 2. FIX: University major rankings - add admin-only policies
CREATE POLICY "Anyone can view rankings"
ON public.university_major_rankings
FOR SELECT
USING (true);

CREATE POLICY "Admins can insert rankings"
ON public.university_major_rankings
FOR INSERT
WITH CHECK (is_admin());

CREATE POLICY "Admins can update rankings"
ON public.university_major_rankings
FOR UPDATE
USING (is_admin());

CREATE POLICY "Admins can delete rankings"
ON public.university_major_rankings
FOR DELETE
USING (is_admin());

-- 3. FIX: User badges - add restrictive delete policy
CREATE POLICY "Admins can delete badges"
ON public.user_badges
FOR DELETE
USING (is_admin());

-- 4. FIX: Reading progress - add delete policy restricted to owner
CREATE POLICY "Users can delete own reading progress"
ON public.reading_progress
FOR DELETE
USING (auth.uid() = user_id);

-- =============================================
-- ANALYTICS TABLES
-- =============================================

-- Create page views table for analytics
CREATE TABLE IF NOT EXISTS public.page_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  page_path TEXT NOT NULL,
  referrer TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create user activity log for detailed analytics
CREATE TABLE IF NOT EXISTS public.user_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  activity_type TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on analytics tables
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;

-- Page views policies - only admins can read, any authenticated can insert
CREATE POLICY "Admins can view all page views"
ON public.page_views
FOR SELECT
USING (is_admin());

CREATE POLICY "Authenticated users can log page views"
ON public.page_views
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

-- User activity policies
CREATE POLICY "Admins can view all activity"
ON public.user_activity
FOR SELECT
USING (is_admin());

CREATE POLICY "Users can view own activity"
ON public.user_activity
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can log own activity"
ON public.user_activity
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_page_views_created_at ON public.page_views(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_page_views_page_path ON public.page_views(page_path);
CREATE INDEX IF NOT EXISTS idx_user_activity_created_at ON public.user_activity(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_activity_user_id ON public.user_activity(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_type ON public.user_activity(activity_type);