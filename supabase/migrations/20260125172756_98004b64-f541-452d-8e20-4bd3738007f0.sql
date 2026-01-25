-- Create subscription tier enum
CREATE TYPE public.subscription_tier AS ENUM ('free', 'premium', 'elite');

-- Create user_subscriptions table
CREATE TABLE public.user_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  tier subscription_tier NOT NULL DEFAULT 'free',
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create usage_limits table to track monthly usage
CREATE TABLE public.user_usage (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  usage_type TEXT NOT NULL, -- 'ai_requests', 'dictionary_lookups', 'notes_created', 'extracurricular_analysis'
  usage_count INTEGER NOT NULL DEFAULT 0,
  reset_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, usage_type)
);

-- Enable RLS
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_usage ENABLE ROW LEVEL SECURITY;

-- RLS policies for user_subscriptions
CREATE POLICY "Users can view own subscription"
ON public.user_subscriptions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all subscriptions"
ON public.user_subscriptions FOR SELECT
USING (public.is_admin());

CREATE POLICY "Admins can insert subscriptions"
ON public.user_subscriptions FOR INSERT
WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update subscriptions"
ON public.user_subscriptions FOR UPDATE
USING (public.is_admin());

CREATE POLICY "Admins can delete subscriptions"
ON public.user_subscriptions FOR DELETE
USING (public.is_admin());

-- RLS policies for user_usage
CREATE POLICY "Users can view own usage"
ON public.user_usage FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own usage"
ON public.user_usage FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own usage"
ON public.user_usage FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all usage"
ON public.user_usage FOR ALL
USING (public.is_admin());

-- Add tier column to blog_posts for content access control
ALTER TABLE public.blog_posts ADD COLUMN IF NOT EXISTS required_tier subscription_tier DEFAULT 'free';

-- Function to create subscription on new user
CREATE OR REPLACE FUNCTION public.handle_new_user_subscription()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_subscriptions (user_id, tier, started_at)
  VALUES (NEW.id, 'free', now());
  RETURN NEW;
END;
$$;

-- Trigger to create subscription for new users
CREATE TRIGGER on_auth_user_created_subscription
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_subscription();

-- Function to get user tier (security definer to avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.get_user_tier(target_user_id UUID)
RETURNS subscription_tier
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT tier FROM public.user_subscriptions 
     WHERE user_id = target_user_id 
     AND (expires_at IS NULL OR expires_at > now())),
    'free'::subscription_tier
  );
$$;

-- Function to check if user can perform action based on limits
CREATE OR REPLACE FUNCTION public.check_usage_limit(
  target_user_id UUID,
  limit_type TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_tier subscription_tier;
  current_usage INTEGER;
  max_limit INTEGER;
BEGIN
  -- Get user tier
  SELECT get_user_tier(target_user_id) INTO user_tier;
  
  -- Get current usage (create if not exists)
  SELECT usage_count INTO current_usage
  FROM public.user_usage
  WHERE user_id = target_user_id AND usage_type = limit_type;
  
  IF current_usage IS NULL THEN
    current_usage := 0;
  END IF;
  
  -- Define limits based on tier and type
  CASE limit_type
    WHEN 'ai_requests' THEN
      CASE user_tier
        WHEN 'free' THEN max_limit := 3;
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
    ELSE
      max_limit := 0;
  END CASE;
  
  RETURN current_usage < max_limit;
END;
$$;

-- Function to increment usage
CREATE OR REPLACE FUNCTION public.increment_usage(
  target_user_id UUID,
  limit_type TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sub_started_at TIMESTAMP WITH TIME ZONE;
  next_reset TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Get subscription start date
  SELECT started_at INTO sub_started_at
  FROM public.user_subscriptions
  WHERE user_id = target_user_id;
  
  IF sub_started_at IS NULL THEN
    sub_started_at := now();
  END IF;
  
  -- Calculate next reset date (30 days from subscription start, rolling)
  next_reset := sub_started_at + (FLOOR(EXTRACT(EPOCH FROM (now() - sub_started_at)) / (30 * 24 * 60 * 60)) + 1) * INTERVAL '30 days';
  
  -- Insert or update usage
  INSERT INTO public.user_usage (user_id, usage_type, usage_count, reset_at)
  VALUES (target_user_id, limit_type, 1, next_reset)
  ON CONFLICT (user_id, usage_type) DO UPDATE
  SET 
    usage_count = CASE 
      WHEN public.user_usage.reset_at <= now() THEN 1
      ELSE public.user_usage.usage_count + 1
    END,
    reset_at = CASE 
      WHEN public.user_usage.reset_at <= now() THEN next_reset
      ELSE public.user_usage.reset_at
    END,
    updated_at = now();
  
  RETURN TRUE;
END;
$$;

-- Update timestamps trigger
CREATE TRIGGER update_user_subscriptions_updated_at
  BEFORE UPDATE ON public.user_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_user_usage_updated_at
  BEFORE UPDATE ON public.user_usage
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();