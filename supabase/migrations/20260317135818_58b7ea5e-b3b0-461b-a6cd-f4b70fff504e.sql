
-- Change default status from 'completed' to 'pending'
ALTER TABLE public.referrals ALTER COLUMN status SET DEFAULT 'pending';

-- Update process_referral to create pending referrals (no auto-reward)
CREATE OR REPLACE FUNCTION public.process_referral(referral_code_input text, new_user_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  referrer_profile RECORD;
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
  
  INSERT INTO public.referrals (referrer_id, referred_user_id, status) VALUES (referrer_profile.user_id, new_user_id, 'pending');
  
  RETURN json_build_object('success', true, 'referrer_id', referrer_profile.user_id, 'status', 'pending');
END;
$function$;
