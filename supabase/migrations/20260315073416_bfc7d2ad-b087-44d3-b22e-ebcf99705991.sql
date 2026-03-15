
-- Create referrals table
CREATE TABLE public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid NOT NULL,
  referred_user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'completed',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(referred_user_id)
);

-- Add referral_code to profiles
ALTER TABLE public.profiles ADD COLUMN referral_code text UNIQUE;

-- Generate referral codes for existing profiles
UPDATE public.profiles SET referral_code = UPPER(SUBSTRING(MD5(user_id::text || id::text) FROM 1 FOR 8));

-- Enable RLS on referrals
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

-- RLS policies for referrals
CREATE POLICY "Users can view their own referrals" ON public.referrals
  FOR SELECT TO authenticated
  USING (auth.uid() = referrer_id);

CREATE POLICY "Service can insert referrals" ON public.referrals
  FOR INSERT TO service_role
  WITH CHECK (true);

CREATE POLICY "Admins can view all referrals" ON public.referrals
  FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can manage referrals" ON public.referrals
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- Function to get referral count for a user
CREATE OR REPLACE FUNCTION public.get_referral_count(target_user_id uuid)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT COUNT(*)::integer FROM public.referrals WHERE referrer_id = target_user_id AND status = 'completed';
$$;

-- Function to process referral on signup
CREATE OR REPLACE FUNCTION public.process_referral(referral_code_input text, new_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  referrer_profile RECORD;
  ref_count integer;
BEGIN
  SELECT * INTO referrer_profile FROM public.profiles WHERE referral_code = UPPER(referral_code_input);
  
  IF referrer_profile IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Invalid referral code');
  END IF;
  
  IF referrer_profile.user_id = new_user_id THEN
    RETURN json_build_object('success', false, 'error', 'Cannot refer yourself');
  END IF;
  
  IF EXISTS (SELECT 1 FROM public.referrals WHERE referred_user_id = new_user_id) THEN
    RETURN json_build_object('success', false, 'error', 'User already referred');
  END IF;
  
  INSERT INTO public.referrals (referrer_id, referred_user_id) VALUES (referrer_profile.user_id, new_user_id);
  
  SELECT COUNT(*)::integer INTO ref_count FROM public.referrals WHERE referrer_id = referrer_profile.user_id AND status = 'completed';
  
  IF ref_count = 100 THEN
    UPDATE public.user_subscriptions 
    SET tier = 'premium', started_at = now(), expires_at = now() + INTERVAL '30 days', updated_at = now()
    WHERE user_id = referrer_profile.user_id;
  END IF;
  
  RETURN json_build_object('success', true, 'referrer_id', referrer_profile.user_id, 'referral_count', ref_count);
END;
$$;

-- Update check_usage_limit to account for referral bonuses
CREATE OR REPLACE FUNCTION public.check_usage_limit(target_user_id uuid, limit_type text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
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
      max_limit := max_limit + (ref_count * 3);
    ELSE
      max_limit := 0;
  END CASE;
  
  RETURN current_usage < max_limit;
END;
$$;

-- Update handle_new_user to auto-generate referral code
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name, avatar_url, referral_code)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
    NEW.raw_user_meta_data ->> 'avatar_url',
    UPPER(SUBSTRING(MD5(NEW.id::text || random()::text) FROM 1 FOR 8))
  );
  RETURN NEW;
END;
$$;
