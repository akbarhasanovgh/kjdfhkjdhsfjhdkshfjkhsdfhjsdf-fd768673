
CREATE OR REPLACE FUNCTION public.check_usage_limit(target_user_id uuid, limit_type text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  user_tier subscription_tier;
  current_usage INTEGER;
  max_limit INTEGER;
  ref_count INTEGER;
BEGIN
  SELECT get_user_tier(target_user_id) INTO user_tier;
  SELECT COUNT(*)::integer INTO ref_count FROM public.referrals WHERE referrer_id = target_user_id AND status = 'completed';
  
  SELECT usage_count INTO current_usage
  FROM public.user_usage
  WHERE user_id = target_user_id AND usage_type = limit_type AND reset_at > now();
  
  IF current_usage IS NULL THEN current_usage := 0; END IF;
  
  CASE limit_type
    WHEN 'ai_requests' THEN
      CASE user_tier
        WHEN 'free' THEN max_limit := 5;
        WHEN 'premium' THEN max_limit := 50;
        WHEN 'elite' THEN max_limit := 100;
      END CASE;
      max_limit := max_limit + (ref_count * 5);
    WHEN 'dictionary_lookups' THEN
      CASE user_tier
        WHEN 'free' THEN max_limit := 10;
        WHEN 'premium' THEN max_limit := 999999;
        WHEN 'elite' THEN max_limit := 999999;
      END CASE;
    WHEN 'notes_created' THEN
      CASE user_tier
        WHEN 'free' THEN max_limit := 5;
        WHEN 'premium' THEN max_limit := 30;
        WHEN 'elite' THEN max_limit := 100;
      END CASE;
    WHEN 'extracurricular_analysis' THEN
      CASE user_tier
        WHEN 'free' THEN max_limit := 1;
        WHEN 'premium' THEN max_limit := 3;
        WHEN 'elite' THEN max_limit := 10;
      END CASE;
    WHEN 'research_ai' THEN
      CASE user_tier
        WHEN 'free' THEN max_limit := 1;
        WHEN 'premium' THEN max_limit := 20;
        WHEN 'elite' THEN max_limit := 100;
      END CASE;
    WHEN 'essay_analysis' THEN
      CASE user_tier
        WHEN 'free' THEN max_limit := 1;
        WHEN 'premium' THEN max_limit := 5;
        WHEN 'elite' THEN max_limit := 10;
      END CASE;
    WHEN 'boards_created' THEN
      CASE user_tier
        WHEN 'free' THEN max_limit := 3;
        WHEN 'premium' THEN max_limit := 10;
        WHEN 'elite' THEN max_limit := 30;
      END CASE;
      max_limit := max_limit + ref_count;
    ELSE
      max_limit := 0;
  END CASE;
  
  RETURN current_usage < max_limit;
END;
$function$;
