
-- Add discount_percent column to promocodes
ALTER TABLE public.promocodes ADD COLUMN discount_percent integer DEFAULT 0;

-- Update EDU50 to be discount-only (50% off, no subscription grant)
UPDATE public.promocodes SET discount_percent = 50 WHERE code = 'EDU50';

-- Replace activate_promocode function to handle discount-only codes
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
BEGIN
  -- Get the promocode
  SELECT * INTO promo_record FROM promocodes 
  WHERE code = UPPER(promo_code) 
  AND is_active = true
  AND (expires_at IS NULL OR expires_at > now());
  
  IF promo_record IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Invalid or expired promocode');
  END IF;
  
  -- Check max activations
  IF promo_record.max_activations IS NOT NULL AND promo_record.current_activations >= promo_record.max_activations THEN
    RETURN json_build_object('success', false, 'error', 'Promocode has reached maximum activations');
  END IF;
  
  -- Check if user already used this code
  IF EXISTS (SELECT 1 FROM promocode_activations WHERE promocode_id = promo_record.id AND user_id = auth.uid()) THEN
    RETURN json_build_object('success', false, 'error', 'You have already used this promocode');
  END IF;
  
  -- If this is a discount-only code (discount_percent > 0), just record activation without granting subscription
  IF COALESCE(promo_record.discount_percent, 0) > 0 THEN
    -- Record the activation
    INSERT INTO promocode_activations (promocode_id, user_id)
    VALUES (promo_record.id, auth.uid());
    
    -- Increment activation count
    UPDATE promocodes 
    SET current_activations = current_activations + 1, updated_at = now()
    WHERE id = promo_record.id;
    
    RETURN json_build_object(
      'success', true, 
      'type', 'discount',
      'discount_percent', promo_record.discount_percent
    );
  END IF;
  
  -- Subscription-granting code logic
  new_expires_at := now() + (promo_record.duration_days || ' days')::INTERVAL;
  
  SELECT * INTO user_sub FROM user_subscriptions WHERE user_id = auth.uid();
  
  IF user_sub IS NULL THEN
    INSERT INTO user_subscriptions (user_id, tier, started_at, expires_at)
    VALUES (auth.uid(), promo_record.tier::subscription_tier, now(), new_expires_at);
  ELSE
    UPDATE user_subscriptions 
    SET tier = promo_record.tier::subscription_tier, 
        started_at = now(),
        expires_at = new_expires_at,
        updated_at = now()
    WHERE user_id = auth.uid();
  END IF;
  
  INSERT INTO promocode_activations (promocode_id, user_id)
  VALUES (promo_record.id, auth.uid());
  
  UPDATE promocodes 
  SET current_activations = current_activations + 1, updated_at = now()
  WHERE id = promo_record.id;
  
  RETURN json_build_object(
    'success', true, 
    'type', 'subscription',
    'tier', promo_record.tier,
    'expires_at', new_expires_at
  );
END;
$function$;
