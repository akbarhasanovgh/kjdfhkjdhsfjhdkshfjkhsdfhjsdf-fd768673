-- Drop and recreate get_visible_mates function to NOT return telegram_username
-- Instead, create a separate function to get contact info only for premium/elite users

CREATE OR REPLACE FUNCTION public.get_visible_mates(current_user_id uuid)
 RETURNS TABLE(id uuid, user_id uuid, full_name text, country text, field_of_study text, target_countries text[], sat_score integer, ielts_score numeric, telegram_username text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  user_tier subscription_tier;
BEGIN
  -- Get the current user's subscription tier
  SELECT get_user_tier(current_user_id) INTO user_tier;
  
  -- Only return telegram_username for premium and elite users
  IF user_tier IN ('premium', 'elite') THEN
    RETURN QUERY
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
  ELSE
    -- For free users, return NULL for telegram_username
    RETURN QUERY
    SELECT 
      p.id,
      p.user_id,
      p.full_name,
      p.country,
      p.field_of_study,
      p.target_countries,
      p.sat_score,
      p.ielts_score,
      NULL::text as telegram_username
    FROM public.profiles p
    WHERE p.is_visible_in_mates = true
      AND p.user_id != current_user_id;
  END IF;
END;
$function$;