
-- Create a secure function to get visible user badges for the mates feature
-- This only returns badges for users who have opted into the mates feature
CREATE OR REPLACE FUNCTION public.get_visible_user_badges(target_user_id uuid)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  badge_id uuid,
  earned_at timestamptz,
  badge_name text,
  badge_description text,
  badge_icon text,
  badge_category text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    ub.id,
    ub.user_id,
    ub.badge_id,
    ub.earned_at,
    b.name as badge_name,
    b.description as badge_description,
    b.icon as badge_icon,
    b.category as badge_category
  FROM public.user_badges ub
  JOIN public.badges b ON b.id = ub.badge_id
  JOIN public.profiles p ON p.user_id = ub.user_id
  WHERE ub.user_id = target_user_id
    AND (p.is_visible_in_mates = true OR ub.user_id = auth.uid());
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_visible_user_badges(uuid) TO authenticated;
