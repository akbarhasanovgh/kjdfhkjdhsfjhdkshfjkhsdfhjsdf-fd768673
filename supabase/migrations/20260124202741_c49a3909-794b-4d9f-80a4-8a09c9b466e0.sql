
-- Fix the mates_public view to work properly with RLS
-- The view needs security_definer to bypass RLS since profiles table is now locked down
DROP VIEW IF EXISTS public.mates_public;

-- Create a security definer function to get mates (bypasses RLS safely)
CREATE OR REPLACE FUNCTION public.get_visible_mates(current_user_id uuid)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  full_name text,
  country text,
  field_of_study text,
  target_countries text[],
  sat_score integer,
  ielts_score numeric,
  telegram_username text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    p.id,
    p.user_id,
    p.full_name,
    p.country,
    p.field_of_study,
    p.target_countries,
    p.sat_score,
    p.ielts_score,
    p.telegram_username
  FROM public.profiles p
  WHERE p.is_visible_in_mates = true
    AND p.user_id != current_user_id;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_visible_mates(uuid) TO authenticated;
