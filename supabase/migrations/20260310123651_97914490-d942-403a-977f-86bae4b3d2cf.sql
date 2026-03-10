
-- 1. Update check_usage_limit: free tier ai_requests from 3 to 2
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
BEGIN
  SELECT get_user_tier(target_user_id) INTO user_tier;
  
  SELECT usage_count INTO current_usage
  FROM public.user_usage
  WHERE user_id = target_user_id AND usage_type = limit_type
    AND reset_at > now();
  
  IF current_usage IS NULL THEN
    current_usage := 0;
  END IF;
  
  CASE limit_type
    WHEN 'ai_requests' THEN
      CASE user_tier
        WHEN 'free' THEN max_limit := 2;
        WHEN 'premium' THEN max_limit := 50;
        WHEN 'elite' THEN max_limit := 100;
      END CASE;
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
    ELSE
      max_limit := 0;
  END CASE;
  
  RETURN current_usage < max_limit;
END;
$function$;

-- 2. Drop page_views table
DROP TABLE IF EXISTS public.page_views CASCADE;

-- 3. Drop battle system tables (order matters for FK)
DROP TABLE IF EXISTS public.battle_participants CASCADE;
DROP TABLE IF EXISTS public.battle_sessions CASCADE;
DROP TABLE IF EXISTS public.battle_questions CASCADE;
DROP TABLE IF EXISTS public.battle_themes CASCADE;
DROP TABLE IF EXISTS public.battle_categories CASCADE;

-- 4. Drop books + reading_progress
DROP TABLE IF EXISTS public.reading_progress CASCADE;
DROP TABLE IF EXISTS public.books CASCADE;

-- 5. Drop podcast system
DROP TABLE IF EXISTS public.podcast_notes CASCADE;
DROP TABLE IF EXISTS public.podcast_episodes CASCADE;
DROP TABLE IF EXISTS public.podcast_series CASCADE;
DROP TABLE IF EXISTS public.podcasts CASCADE;

-- 6. Drop device_fingerprints
DROP TABLE IF EXISTS public.device_fingerprints CASCADE;

-- 7. Drop unused DB functions related to removed tables
DROP FUNCTION IF EXISTS public.generate_room_code();
DROP FUNCTION IF EXISTS public.lookup_battle_session_by_code(text);
DROP FUNCTION IF EXISTS public.check_device_abuse(text, text);
DROP FUNCTION IF EXISTS public.register_device_fingerprint(uuid, text, text, text);

-- 8. Remove battle columns from custom_test_questions (nullable FKs that ref dropped tables)
ALTER TABLE public.custom_test_questions DROP COLUMN IF EXISTS battle_theme_id;
ALTER TABLE public.custom_test_questions DROP COLUMN IF EXISTS synced_battle_question_id;
ALTER TABLE public.custom_test_questions DROP COLUMN IF EXISTS use_in_battle;
