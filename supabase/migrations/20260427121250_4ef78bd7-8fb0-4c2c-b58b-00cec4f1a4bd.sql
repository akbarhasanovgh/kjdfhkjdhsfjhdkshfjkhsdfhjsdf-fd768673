-- ============================================================
-- KRITIK & YUQORI tuzatishlar
-- ============================================================

-- 1) Storage bucket file_size_limit (2MB universal)
UPDATE storage.buckets SET file_size_limit = 2097152 WHERE id IN ('avatars','portfolio-media','flashcard-images','announcements','university-logos','scholarship-logos');
-- board-documents 10MB (PDF/lecture files larger)
UPDATE storage.buckets SET file_size_limit = 10485760 WHERE id = 'board-documents';

-- 2) board_cloud_data hajm cheklovi (2MB / board)
CREATE OR REPLACE FUNCTION public.enforce_board_data_size()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.data IS NOT NULL AND octet_length(NEW.data::text) > 2097152 THEN
    RAISE EXCEPTION 'Doska hajmi juda katta (max 2MB). Iltimos, ortiqcha kontentni o''chiring yoki yangi doska oching.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_board_data_size ON public.board_cloud_data;
CREATE TRIGGER trg_enforce_board_data_size
BEFORE INSERT OR UPDATE ON public.board_cloud_data
FOR EACH ROW EXECUTE FUNCTION public.enforce_board_data_size();

-- 3) SECURITY DEFINER funksiyalar — anon/public dan EXECUTE olib tashlash
DO $$
DECLARE
  fn record;
BEGIN
  FOR fn IN
    SELECT n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prosecdef = true
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%I(%s) FROM PUBLIC, anon;', fn.proname, fn.args);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%I(%s) TO authenticated, service_role;', fn.proname, fn.args);
  END LOOP;
END $$;

-- 4) Promocode brute-force himoyasi
CREATE TABLE IF NOT EXISTS public.promocode_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  attempted_code text NOT NULL,
  success boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_promocode_attempts_user_time
  ON public.promocode_attempts (user_id, created_at DESC);

ALTER TABLE public.promocode_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own attempts" ON public.promocode_attempts;
CREATE POLICY "Users view own attempts" ON public.promocode_attempts
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins view all attempts" ON public.promocode_attempts;
CREATE POLICY "Admins view all attempts" ON public.promocode_attempts
  FOR SELECT USING (is_admin());

-- activate_promocode'ni brute-force himoyasi bilan qayta yozamiz
CREATE OR REPLACE FUNCTION public.activate_promocode(promo_code character varying)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  promo_record RECORD;
  user_sub RECORD;
  new_expires_at TIMESTAMP WITH TIME ZONE;
  recent_failures INTEGER;
  caller uuid;
BEGIN
  caller := auth.uid();
  IF caller IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Authentication required');
  END IF;

  -- Brute-force check: > 5 noto'g'ri urinish 1 soat ichida → blok
  SELECT COUNT(*) INTO recent_failures
  FROM public.promocode_attempts
  WHERE user_id = caller
    AND success = false
    AND created_at > now() - interval '1 hour';

  IF recent_failures >= 5 THEN
    RETURN json_build_object('success', false, 'error', 'Juda ko''p noto''g''ri urinish. 1 soatdan so''ng qayta urinib ko''ring.');
  END IF;

  SELECT * INTO promo_record FROM promocodes
  WHERE code = UPPER(promo_code)
  AND is_active = true
  AND (expires_at IS NULL OR expires_at > now());

  IF promo_record IS NULL THEN
    INSERT INTO public.promocode_attempts (user_id, attempted_code, success) VALUES (caller, UPPER(promo_code), false);
    RETURN json_build_object('success', false, 'error', 'Invalid or expired promocode');
  END IF;

  IF promo_record.max_activations IS NOT NULL AND promo_record.current_activations >= promo_record.max_activations THEN
    INSERT INTO public.promocode_attempts (user_id, attempted_code, success) VALUES (caller, UPPER(promo_code), false);
    RETURN json_build_object('success', false, 'error', 'Promocode has reached maximum activations');
  END IF;

  IF EXISTS (SELECT 1 FROM promocode_activations WHERE promocode_id = promo_record.id AND user_id = caller) THEN
    INSERT INTO public.promocode_attempts (user_id, attempted_code, success) VALUES (caller, UPPER(promo_code), false);
    RETURN json_build_object('success', false, 'error', 'You have already used this promocode');
  END IF;

  IF COALESCE(promo_record.discount_percent, 0) > 0 THEN
    INSERT INTO promocode_activations (promocode_id, user_id) VALUES (promo_record.id, caller);
    UPDATE promocodes SET current_activations = current_activations + 1, updated_at = now() WHERE id = promo_record.id;
    INSERT INTO public.promocode_attempts (user_id, attempted_code, success) VALUES (caller, UPPER(promo_code), true);
    RETURN json_build_object('success', true, 'type', 'discount', 'discount_percent', promo_record.discount_percent);
  END IF;

  new_expires_at := now() + (promo_record.duration_days || ' days')::INTERVAL;
  SELECT * INTO user_sub FROM user_subscriptions WHERE user_id = caller;

  IF user_sub IS NULL THEN
    INSERT INTO user_subscriptions (user_id, tier, started_at, expires_at)
    VALUES (caller, promo_record.tier::subscription_tier, now(), new_expires_at);
  ELSE
    UPDATE user_subscriptions
    SET tier = promo_record.tier::subscription_tier, started_at = now(), expires_at = new_expires_at, updated_at = now()
    WHERE user_id = caller;
  END IF;

  INSERT INTO promocode_activations (promocode_id, user_id) VALUES (promo_record.id, caller);
  UPDATE promocodes SET current_activations = current_activations + 1, updated_at = now() WHERE id = promo_record.id;
  INSERT INTO public.promocode_attempts (user_id, attempted_code, success) VALUES (caller, UPPER(promo_code), true);

  RETURN json_build_object('success', true, 'type', 'subscription', 'tier', promo_record.tier, 'expires_at', new_expires_at);
END;
$function$;