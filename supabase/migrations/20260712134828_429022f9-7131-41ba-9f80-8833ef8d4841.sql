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
  is_user_admin BOOLEAN;
  bonus_credits INTEGER;
BEGIN
  SELECT get_user_tier(target_user_id) INTO user_tier;
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = target_user_id AND role = 'admin') INTO is_user_admin;

  SELECT usage_count INTO current_usage
  FROM public.user_usage
  WHERE user_id = target_user_id AND usage_type = limit_type AND reset_at > now();
  IF current_usage IS NULL THEN current_usage := 0; END IF;

  CASE limit_type
    WHEN 'ai_requests' THEN
      max_limit := 999999;
    WHEN 'ai_recommendations' THEN
      max_limit := 999999;
    WHEN 'translation' THEN
      max_limit := 999999;
    WHEN 'dictionary_lookups' THEN
      max_limit := 999999;
    WHEN 'vocab_word_save' THEN
      IF is_user_admin THEN max_limit := 1000;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 20;
        WHEN 'premium' THEN max_limit := 150;
        WHEN 'elite'   THEN max_limit := 300;
      END CASE; END IF;
    WHEN 'vocab_folders_created' THEN
      IF is_user_admin THEN max_limit := 100;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 1;
        WHEN 'premium' THEN max_limit := 5;
        WHEN 'elite'   THEN max_limit := 10;
      END CASE; END IF;
    WHEN 'notes_created' THEN
      IF is_user_admin THEN max_limit := 200;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 5;
        WHEN 'premium' THEN max_limit := 25;
        WHEN 'elite'   THEN max_limit := 50;
      END CASE; END IF;
    WHEN 'boards_created' THEN
      max_limit := 999999;
    WHEN 'crossword_create' THEN
      max_limit := 999999;
    WHEN 'youtube_widget_paste' THEN
      max_limit := 999999;
    ELSE
      max_limit := 0;
  END CASE;

  SELECT COALESCE(SUM(credits_remaining), 0) INTO bonus_credits
  FROM public.referral_credits
  WHERE user_id = target_user_id
    AND capability = limit_type
    AND (expires_at IS NULL OR expires_at > now());

  RETURN current_usage < (max_limit + bonus_credits);
END;
$function$;