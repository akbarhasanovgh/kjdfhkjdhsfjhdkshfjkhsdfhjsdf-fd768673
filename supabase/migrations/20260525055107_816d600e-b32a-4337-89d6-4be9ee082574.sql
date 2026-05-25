
-- 1. Add expiry to referral_credits
ALTER TABLE public.referral_credits
  ADD COLUMN IF NOT EXISTS expires_at timestamptz;

-- 2. Replace grant trigger: per completed referral, give vocab bonuses with 30-day expiry
CREATE OR REPLACE FUNCTION public.grant_referral_credits()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM 'completed') THEN
    -- +10 vocabulary word saves (30 day expiry)
    INSERT INTO public.referral_credits (user_id, capability, credits_remaining, expires_at)
    VALUES (NEW.referrer_id, 'vocab_word_save', 10, now() + interval '30 days')
    ON CONFLICT (user_id, capability) DO UPDATE
      SET credits_remaining = CASE
            WHEN referral_credits.expires_at IS NULL OR referral_credits.expires_at <= now()
              THEN 10
              ELSE referral_credits.credits_remaining + 10
          END,
          expires_at = now() + interval '30 days',
          updated_at = now();

    -- +1 vocab folder (30 day expiry)
    INSERT INTO public.referral_credits (user_id, capability, credits_remaining, expires_at)
    VALUES (NEW.referrer_id, 'vocab_folders_created', 1, now() + interval '30 days')
    ON CONFLICT (user_id, capability) DO UPDATE
      SET credits_remaining = CASE
            WHEN referral_credits.expires_at IS NULL OR referral_credits.expires_at <= now()
              THEN 1
              ELSE referral_credits.credits_remaining + 1
          END,
          expires_at = now() + interval '30 days',
          updated_at = now();
  END IF;
  RETURN NEW;
END;
$function$;

-- 3. check_usage_limit — ignore expired bonus credits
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

-- 4. increment_usage — only consume non-expired credits
CREATE OR REPLACE FUNCTION public.increment_usage(target_user_id uuid, limit_type text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  sub_started_at TIMESTAMP WITH TIME ZONE;
  next_reset TIMESTAMP WITH TIME ZONE;
  remaining INTEGER;
  exp_at TIMESTAMP WITH TIME ZONE;
BEGIN
  SELECT credits_remaining, expires_at INTO remaining, exp_at
  FROM public.referral_credits
  WHERE user_id = target_user_id AND capability = limit_type
  FOR UPDATE;

  IF remaining IS NOT NULL AND remaining > 0 AND (exp_at IS NULL OR exp_at > now()) THEN
    UPDATE public.referral_credits
       SET credits_remaining = credits_remaining - 1,
           updated_at = now()
     WHERE user_id = target_user_id AND capability = limit_type;
    RETURN TRUE;
  END IF;

  SELECT started_at INTO sub_started_at
  FROM public.user_subscriptions WHERE user_id = target_user_id;
  IF sub_started_at IS NULL THEN sub_started_at := now(); END IF;

  next_reset := sub_started_at + (FLOOR(EXTRACT(EPOCH FROM (now() - sub_started_at)) / (30 * 24 * 60 * 60)) + 1) * INTERVAL '30 days';

  INSERT INTO public.user_usage (user_id, usage_type, usage_count, reset_at)
  VALUES (target_user_id, limit_type, 1, next_reset)
  ON CONFLICT (user_id, usage_type) DO UPDATE
  SET usage_count = CASE WHEN public.user_usage.reset_at <= now() THEN 1 ELSE public.user_usage.usage_count + 1 END,
      reset_at    = CASE WHEN public.user_usage.reset_at <= now() THEN next_reset ELSE public.user_usage.reset_at END,
      updated_at  = now();
  RETURN TRUE;
END;
$function$;

-- 5. get_all_usage — bonus reflects only non-expired credits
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
    'vocab_folders_created','notes_created','boards_created','crossword_create'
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
