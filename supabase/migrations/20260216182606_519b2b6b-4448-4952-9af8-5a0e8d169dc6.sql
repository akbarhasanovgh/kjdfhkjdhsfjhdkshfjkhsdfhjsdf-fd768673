-- Fix the get_visible_user_badges function - remove non-existent column reference
CREATE OR REPLACE FUNCTION public.get_visible_user_badges(target_user_id uuid)
 RETURNS TABLE(id uuid, user_id uuid, badge_id uuid, earned_at timestamp with time zone, badge_name text, badge_description text, badge_icon text, badge_category text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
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
  WHERE ub.user_id = target_user_id;
$$;

-- Add unique constraint to prevent duplicate badge awards
ALTER TABLE public.user_badges 
  ADD CONSTRAINT user_badges_user_badge_unique UNIQUE (user_id, badge_id);