-- Create promocodes table
CREATE TABLE public.promocodes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  tier VARCHAR(20) NOT NULL CHECK (tier IN ('premium', 'elite')),
  max_activations INT DEFAULT NULL,
  current_activations INT DEFAULT 0,
  duration_days INT DEFAULT 30,
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create promocode activations tracking table
CREATE TABLE public.promocode_activations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  promocode_id UUID NOT NULL REFERENCES public.promocodes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  activated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(promocode_id, user_id)
);

-- Enable RLS
ALTER TABLE public.promocodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promocode_activations ENABLE ROW LEVEL SECURITY;

-- Admin can do everything with promocodes
CREATE POLICY "Admins can manage promocodes"
ON public.promocodes
FOR ALL
USING (public.is_admin());

-- Users can only read active promocodes (for validation)
CREATE POLICY "Users can read active promocodes"
ON public.promocodes
FOR SELECT
USING (is_active = true);

-- Admin can manage activations
CREATE POLICY "Admins can manage activations"
ON public.promocode_activations
FOR ALL
USING (public.is_admin());

-- Users can see their own activations
CREATE POLICY "Users can see own activations"
ON public.promocode_activations
FOR SELECT
USING (auth.uid() = user_id);

-- Users can insert their own activations
CREATE POLICY "Users can activate promocodes"
ON public.promocode_activations
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Create function to activate promocode
CREATE OR REPLACE FUNCTION public.activate_promocode(promo_code VARCHAR)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  promo_record RECORD;
  user_sub RECORD;
  new_expires_at TIMESTAMP WITH TIME ZONE;
  result JSON;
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
  
  -- Calculate new expiration date
  new_expires_at := now() + (promo_record.duration_days || ' days')::INTERVAL;
  
  -- Check if user has existing subscription
  SELECT * INTO user_sub FROM user_subscriptions WHERE user_id = auth.uid();
  
  IF user_sub IS NULL THEN
    -- Create new subscription
    INSERT INTO user_subscriptions (user_id, tier, started_at, expires_at)
    VALUES (auth.uid(), promo_record.tier::subscription_tier, now(), new_expires_at);
  ELSE
    -- Update existing subscription
    UPDATE user_subscriptions 
    SET tier = promo_record.tier::subscription_tier, 
        started_at = now(),
        expires_at = new_expires_at,
        updated_at = now()
    WHERE user_id = auth.uid();
  END IF;
  
  -- Record the activation
  INSERT INTO promocode_activations (promocode_id, user_id)
  VALUES (promo_record.id, auth.uid());
  
  -- Increment activation count
  UPDATE promocodes 
  SET current_activations = current_activations + 1,
      updated_at = now()
  WHERE id = promo_record.id;
  
  RETURN json_build_object(
    'success', true, 
    'tier', promo_record.tier,
    'expires_at', new_expires_at
  );
END;
$$;

-- Create trigger for updated_at
CREATE TRIGGER update_promocodes_updated_at
BEFORE UPDATE ON public.promocodes
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();