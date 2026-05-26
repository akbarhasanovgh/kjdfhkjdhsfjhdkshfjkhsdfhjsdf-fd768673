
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
      IF is_user_admin THEN max_limit := 200;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 0;
        WHEN 'premium' THEN max_limit := 50;
        WHEN 'elite'   THEN max_limit := 70;
      END CASE; END IF;
    WHEN 'ai_recommendations' THEN
      IF is_user_admin THEN max_limit := 50;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 0;
        WHEN 'premium' THEN max_limit := 2;
        WHEN 'elite'   THEN max_limit := 5;
      END CASE; END IF;
    WHEN 'translation' THEN
      IF is_user_admin THEN max_limit := 500;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 0;
        WHEN 'premium' THEN max_limit := 50;
        WHEN 'elite'   THEN max_limit := 100;
      END CASE; END IF;
    WHEN 'dictionary_lookups' THEN
      IF is_user_admin THEN max_limit := 500;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 10;
        WHEN 'premium' THEN max_limit := 999999;
        WHEN 'elite'   THEN max_limit := 999999;
      END CASE; END IF;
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
        WHEN 'free'    THEN max_limit := 0;
        WHEN 'premium' THEN max_limit := 30;
        WHEN 'elite'   THEN max_limit := 100;
      END CASE; END IF;
    WHEN 'boards_created' THEN
      IF is_user_admin THEN max_limit := 200;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 3;
        WHEN 'premium' THEN max_limit := 10;
        WHEN 'elite'   THEN max_limit := 30;
      END CASE; END IF;
    WHEN 'crossword_create' THEN
      IF is_user_admin THEN max_limit := 100;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 1;
        WHEN 'premium' THEN max_limit := 10;
        WHEN 'elite'   THEN max_limit := 30;
      END CASE; END IF;
    WHEN 'youtube_widget_paste' THEN
      IF is_user_admin THEN max_limit := 200;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 2;
        WHEN 'premium' THEN max_limit := 10;
        WHEN 'elite'   THEN max_limit := 30;
      END CASE; END IF;
    ELSE
      max_limit := 0;
  END CASE;

  SELECT COALESCE(credits_remaining, 0) INTO bonus_credits
  FROM public.referral_credits
  WHERE user_id = target_user_id
    AND capability = limit_type
    AND (expires_at IS NULL OR expires_at > now());
  IF bonus_credits IS NULL THEN bonus_credits := 0; END IF;

  RETURN current_usage < (max_limit + bonus_credits);
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_all_usage(target_user_id uuid)
 RETURNS TABLE(capability text, used integer, max_limit integer, bonus integer, reset_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  user_tier subscription_tier;
  is_user_admin boolean;
  caps text[] := ARRAY[
    'ai_requests','ai_recommendations','translation','vocab_word_save',
    'vocab_folders_created','notes_created','boards_created','crossword_create',
    'youtube_widget_paste'
  ];
  cap text;
  ml integer;
  used_v integer;
  bonus_v integer;
  reset_v timestamptz;
BEGIN
  IF target_user_id IS NULL OR target_user_id <> auth.uid() THEN
    RETURN;
  END IF;

  SELECT public.get_user_tier(target_user_id) INTO user_tier;
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = target_user_id AND role = 'admin') INTO is_user_admin;

  FOREACH cap IN ARRAY caps LOOP
    CASE cap
      WHEN 'ai_requests' THEN
        ml := CASE WHEN is_user_admin THEN 200 WHEN user_tier='free' THEN 0 WHEN user_tier='premium' THEN 50 ELSE 70 END;
      WHEN 'ai_recommendations' THEN
        ml := CASE WHEN is_user_admin THEN 50 WHEN user_tier='free' THEN 0 WHEN user_tier='premium' THEN 2 ELSE 5 END;
      WHEN 'translation' THEN
        ml := CASE WHEN is_user_admin THEN 500 WHEN user_tier='free' THEN 0 WHEN user_tier='premium' THEN 50 ELSE 100 END;
      WHEN 'vocab_word_save' THEN
        ml := CASE WHEN is_user_admin THEN 1000 WHEN user_tier='free' THEN 20 WHEN user_tier='premium' THEN 150 ELSE 300 END;
      WHEN 'vocab_folders_created' THEN
        ml := CASE WHEN is_user_admin THEN 100 WHEN user_tier='free' THEN 1 WHEN user_tier='premium' THEN 5 ELSE 10 END;
      WHEN 'notes_created' THEN
        ml := CASE WHEN is_user_admin THEN 200 WHEN user_tier='free' THEN 0 WHEN user_tier='premium' THEN 30 ELSE 100 END;
      WHEN 'boards_created' THEN
        ml := CASE WHEN is_user_admin THEN 200 WHEN user_tier='free' THEN 3 WHEN user_tier='premium' THEN 10 ELSE 30 END;
      WHEN 'crossword_create' THEN
        ml := CASE WHEN is_user_admin THEN 100 WHEN user_tier='free' THEN 1 WHEN user_tier='premium' THEN 10 ELSE 30 END;
      WHEN 'youtube_widget_paste' THEN
        ml := CASE WHEN is_user_admin THEN 200 WHEN user_tier='free' THEN 2 WHEN user_tier='premium' THEN 10 ELSE 30 END;
    END CASE;

    SELECT
      CASE WHEN reset_at IS NULL OR reset_at <= now() THEN 0 ELSE usage_count END,
      reset_at
    INTO used_v, reset_v
    FROM public.user_usage
    WHERE user_id = target_user_id AND usage_type = cap;
    IF used_v IS NULL THEN used_v := 0; END IF;

    SELECT COALESCE(credits_remaining, 0) INTO bonus_v
    FROM public.referral_credits
    WHERE user_id = target_user_id
      AND capability = cap
      AND (expires_at IS NULL OR expires_at > now());
    IF bonus_v IS NULL THEN bonus_v := 0; END IF;

    capability := cap;
    used := used_v;
    max_limit := ml;
    bonus := bonus_v;
    reset_at := reset_v;
    RETURN NEXT;
  END LOOP;
END;
$function$;
