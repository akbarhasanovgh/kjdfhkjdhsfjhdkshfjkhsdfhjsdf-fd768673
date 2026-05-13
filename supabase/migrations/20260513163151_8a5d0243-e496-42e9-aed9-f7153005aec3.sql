
-- ============================================================
-- 1. referral_credits: one-time bonus pool replacing recurring +ref_count
-- ============================================================
CREATE TABLE IF NOT EXISTS public.referral_credits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  capability text NOT NULL,
  credits_remaining integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, capability)
);

ALTER TABLE public.referral_credits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own referral credits"
  ON public.referral_credits FOR SELECT
  USING (auth.uid() = user_id);

-- Only triggers / SECURITY DEFINER functions write to this table.

-- ============================================================
-- 2. Backfill: grant one-time credits to existing completed referrers
-- ============================================================
INSERT INTO public.referral_credits (user_id, capability, credits_remaining)
SELECT
  referrer_id,
  'ai_requests'::text,
  COUNT(*)::int * 5
FROM public.referrals
WHERE status = 'completed'
GROUP BY referrer_id
ON CONFLICT (user_id, capability) DO UPDATE
  SET credits_remaining = EXCLUDED.credits_remaining,
      updated_at = now();

INSERT INTO public.referral_credits (user_id, capability, credits_remaining)
SELECT
  referrer_id,
  'boards_created'::text,
  COUNT(*)::int
FROM public.referrals
WHERE status = 'completed'
GROUP BY referrer_id
ON CONFLICT (user_id, capability) DO UPDATE
  SET credits_remaining = EXCLUDED.credits_remaining,
      updated_at = now();

-- ============================================================
-- 3. Trigger to grant credits when a referral becomes completed
-- ============================================================
CREATE OR REPLACE FUNCTION public.grant_referral_credits()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM 'completed') THEN
    INSERT INTO public.referral_credits (user_id, capability, credits_remaining)
    VALUES (NEW.referrer_id, 'ai_requests', 5)
    ON CONFLICT (user_id, capability) DO UPDATE
      SET credits_remaining = referral_credits.credits_remaining + 5,
          updated_at = now();

    INSERT INTO public.referral_credits (user_id, capability, credits_remaining)
    VALUES (NEW.referrer_id, 'boards_created', 1)
    ON CONFLICT (user_id, capability) DO UPDATE
      SET credits_remaining = referral_credits.credits_remaining + 1,
          updated_at = now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_grant_referral_credits ON public.referrals;
CREATE TRIGGER trg_grant_referral_credits
AFTER INSERT OR UPDATE OF status ON public.referrals
FOR EACH ROW EXECUTE FUNCTION public.grant_referral_credits();

-- ============================================================
-- 4. New check_usage_limit (no more +ref_count, new capabilities)
-- ============================================================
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
      IF is_user_admin THEN
        max_limit := 200;
      ELSE
        CASE user_tier
          WHEN 'free'    THEN max_limit := 0;
          WHEN 'premium' THEN max_limit := 50;
          WHEN 'elite'   THEN max_limit := 70;
        END CASE;
      END IF;
    WHEN 'ai_recommendations' THEN
      IF is_user_admin THEN max_limit := 50;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 0;
        WHEN 'premium' THEN max_limit := 1;
        WHEN 'elite'   THEN max_limit := 2;
      END CASE; END IF;
    WHEN 'translation' THEN
      IF is_user_admin THEN max_limit := 500;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 0;
        WHEN 'premium' THEN max_limit := 50;
        WHEN 'elite'   THEN max_limit := 100;
      END CASE; END IF;
    WHEN 'dictionary_lookups' THEN
      -- legacy alias; keep working for existing callers
      IF is_user_admin THEN max_limit := 500;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 10;
        WHEN 'premium' THEN max_limit := 999999;
        WHEN 'elite'   THEN max_limit := 999999;
      END CASE; END IF;
    WHEN 'vocab_word_save' THEN
      IF is_user_admin THEN max_limit := 1000;
      ELSE CASE user_tier
        WHEN 'free'    THEN max_limit := 10;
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
        WHEN 'free'    THEN max_limit := 0;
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

  -- One-time referral credits act as a buffer above the monthly cap
  SELECT COALESCE(credits_remaining, 0) INTO bonus_credits
  FROM public.referral_credits
  WHERE user_id = target_user_id AND capability = limit_type;
  IF bonus_credits IS NULL THEN bonus_credits := 0; END IF;

  RETURN current_usage < (max_limit + bonus_credits);
END;
$function$;

-- ============================================================
-- 5. increment_usage now consumes referral credits before counting
-- ============================================================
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
BEGIN
  -- Consume one referral credit if available; do NOT increment usage in that case
  SELECT credits_remaining INTO remaining
  FROM public.referral_credits
  WHERE user_id = target_user_id AND capability = limit_type
  FOR UPDATE;

  IF remaining IS NOT NULL AND remaining > 0 THEN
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

-- ============================================================
-- 6. Block free tier from notebooks/boards entirely
-- ============================================================
-- (functions already check via check_usage_limit which now returns false
--  for free tier on notes_created/boards_created — no change needed to triggers)

-- ============================================================
-- 7. New trigger: vocab folder monthly limit
-- ============================================================
CREATE OR REPLACE FUNCTION public.enforce_vocab_folder_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  can_create boolean;
BEGIN
  SELECT public.check_usage_limit(NEW.user_id, 'vocab_folders_created') INTO can_create;
  IF NOT can_create THEN
    RAISE EXCEPTION 'Jildlar limiti tugadi. Obunangizni yangilang yoki keyingi oyda urinib ko''ring.'
      USING ERRCODE = 'check_violation';
  END IF;
  PERFORM public.increment_usage(NEW.user_id, 'vocab_folders_created');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_vocab_folder_limit ON public.vocab_folders;
CREATE TRIGGER trg_enforce_vocab_folder_limit
BEFORE INSERT ON public.vocab_folders
FOR EACH ROW EXECUTE FUNCTION public.enforce_vocab_folder_limit();

-- ============================================================
-- 8. New trigger: AI parallel chat cap (Free 5, Scholar 10, Ivy 20)
-- ============================================================
CREATE OR REPLACE FUNCTION public.enforce_ai_chat_open_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_tier subscription_tier;
  is_user_admin boolean;
  current_count integer;
  max_chats integer;
BEGIN
  SELECT public.get_user_tier(NEW.user_id) INTO user_tier;
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = NEW.user_id AND role = 'admin') INTO is_user_admin;

  IF is_user_admin THEN
    max_chats := 100;
  ELSE
    CASE user_tier
      WHEN 'free'    THEN max_chats := 5;
      WHEN 'premium' THEN max_chats := 10;
      WHEN 'elite'   THEN max_chats := 20;
    END CASE;
  END IF;

  SELECT COUNT(*) INTO current_count
  FROM public.ai_conversations
  WHERE user_id = NEW.user_id;

  IF current_count >= max_chats THEN
    RAISE EXCEPTION 'Suhbatlar limitiga yetdingiz (% ta). Yangi suhbat ochish uchun eski suhbatni o''chiring.', max_chats
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_ai_chat_open_limit ON public.ai_conversations;
CREATE TRIGGER trg_enforce_ai_chat_open_limit
BEFORE INSERT ON public.ai_conversations
FOR EACH ROW EXECUTE FUNCTION public.enforce_ai_chat_open_limit();

-- ============================================================
-- 9. get_all_usage: one round-trip for the new usage dropdown
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_all_usage(target_user_id uuid)
RETURNS TABLE(
  capability text,
  used integer,
  max_limit integer,
  bonus integer,
  reset_at timestamptz
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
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
    -- Only the authed user can read their own usage
    RETURN;
  END IF;

  SELECT public.get_user_tier(target_user_id) INTO user_tier;
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = target_user_id AND role = 'admin') INTO is_user_admin;

  FOREACH cap IN ARRAY caps LOOP
    -- Compute max via the same logic as check_usage_limit
    CASE cap
      WHEN 'ai_requests' THEN
        ml := CASE WHEN is_user_admin THEN 200 WHEN user_tier='free' THEN 0 WHEN user_tier='premium' THEN 50 ELSE 70 END;
      WHEN 'ai_recommendations' THEN
        ml := CASE WHEN is_user_admin THEN 50 WHEN user_tier='free' THEN 0 WHEN user_tier='premium' THEN 1 ELSE 2 END;
      WHEN 'translation' THEN
        ml := CASE WHEN is_user_admin THEN 500 WHEN user_tier='free' THEN 0 WHEN user_tier='premium' THEN 50 ELSE 100 END;
      WHEN 'vocab_word_save' THEN
        ml := CASE WHEN is_user_admin THEN 1000 WHEN user_tier='free' THEN 10 WHEN user_tier='premium' THEN 150 ELSE 300 END;
      WHEN 'vocab_folders_created' THEN
        ml := CASE WHEN is_user_admin THEN 100 WHEN user_tier='free' THEN 1 WHEN user_tier='premium' THEN 5 ELSE 10 END;
      WHEN 'notes_created' THEN
        ml := CASE WHEN is_user_admin THEN 200 WHEN user_tier='free' THEN 0 WHEN user_tier='premium' THEN 30 ELSE 100 END;
      WHEN 'boards_created' THEN
        ml := CASE WHEN is_user_admin THEN 200 WHEN user_tier='free' THEN 0 WHEN user_tier='premium' THEN 10 ELSE 30 END;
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
    WHERE user_id = target_user_id AND capability = cap;
    IF bonus_v IS NULL THEN bonus_v := 0; END IF;

    capability := cap;
    used := used_v;
    max_limit := ml;
    bonus := bonus_v;
    reset_at := reset_v;
    RETURN NEXT;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.get_all_usage(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_all_usage(uuid) TO authenticated;
