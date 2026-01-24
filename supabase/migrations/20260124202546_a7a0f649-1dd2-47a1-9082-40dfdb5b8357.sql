
-- ============================================
-- COMPREHENSIVE SECURITY HARDENING MIGRATION
-- ============================================

-- 1. Fix profiles table - Create a secure view for mates feature
-- Drop existing overly permissive policies on profiles
DROP POLICY IF EXISTS "Users can view mates profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view visible mates limited info" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;

-- Create strict policy: users can ONLY view their own profile
CREATE POLICY "Users can only view own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = user_id);

-- Create a secure view for mates with ONLY necessary non-sensitive fields
CREATE OR REPLACE VIEW public.mates_public
WITH (security_invoker = true)
AS SELECT 
  id,
  user_id,
  full_name,
  country,
  field_of_study,
  target_countries,
  sat_score,
  ielts_score,
  telegram_username
FROM public.profiles
WHERE is_visible_in_mates = true;

-- Grant access to authenticated users for the mates view
GRANT SELECT ON public.mates_public TO authenticated;

-- 2. Strengthen page_views RLS - Ensure only admins can read
DROP POLICY IF EXISTS "Admins can view all page views" ON public.page_views;

CREATE POLICY "Only admins can view page views"
ON public.page_views FOR SELECT
USING (is_admin());

-- 3. Strengthen user_activity RLS - Ensure strict user isolation
DROP POLICY IF EXISTS "Users can view own activity" ON public.user_activity;
DROP POLICY IF EXISTS "Admins can view all activity" ON public.user_activity;

CREATE POLICY "Users can only view own activity strict"
ON public.user_activity FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all user activity"
ON public.user_activity FOR SELECT
USING (is_admin());

-- 4. Add rate limiting metadata to prevent abuse
-- Add index for faster RLS policy checks
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_visible_mates ON public.profiles(is_visible_in_mates) WHERE is_visible_in_mates = true;
CREATE INDEX IF NOT EXISTS idx_user_activity_user_id ON public.user_activity(user_id);
CREATE INDEX IF NOT EXISTS idx_page_views_user_id ON public.page_views(user_id);
CREATE INDEX IF NOT EXISTS idx_notebooks_user_id ON public.notebooks(user_id);
CREATE INDEX IF NOT EXISTS idx_todos_user_id ON public.todos(user_id);
CREATE INDEX IF NOT EXISTS idx_habits_user_id ON public.habits(user_id);
CREATE INDEX IF NOT EXISTS idx_habit_logs_user_id ON public.habit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_notes_user_id ON public.learning_notes(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_progress_user_id ON public.learning_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_mock_test_results_user_id ON public.mock_test_results(user_id);

-- 5. Ensure all user-specific tables have proper unique constraints for upsert operations
-- Fix learning_progress to have proper unique constraint for upsert
ALTER TABLE public.learning_progress 
DROP CONSTRAINT IF EXISTS learning_progress_user_video_unique;

ALTER TABLE public.learning_progress 
ADD CONSTRAINT learning_progress_user_video_unique UNIQUE (user_id, video_id);

-- 6. Add created_at indexes for better query performance on admin views
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_activity_created_at ON public.user_activity(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_page_views_created_at ON public.page_views(created_at DESC);
