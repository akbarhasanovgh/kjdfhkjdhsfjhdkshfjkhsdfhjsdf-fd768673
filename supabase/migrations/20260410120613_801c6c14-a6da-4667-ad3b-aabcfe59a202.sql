
-- 1. Fix board-documents storage INSERT policy to require folder ownership
DROP POLICY IF EXISTS "Authenticated users can upload board documents" ON storage.objects;
CREATE POLICY "Authenticated users can upload to own folder"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'board-documents' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- 2. Fix user_badges: remove user INSERT, add secure RPC for awarding
DROP POLICY IF EXISTS "Users can earn badges" ON public.user_badges;
DROP POLICY IF EXISTS "Users can insert own badges" ON public.user_badges;

-- Only service_role (server-side) can insert badges
CREATE POLICY "Only server can award badges"
ON public.user_badges FOR INSERT TO service_role
WITH CHECK (true);

-- Create secure RPC for awarding badges (called from client via useAutoAwardBadges)
CREATE OR REPLACE FUNCTION public.award_badge(_user_id uuid, _badge_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only allow awarding to the calling user
  IF _user_id != auth.uid() THEN
    RETURN FALSE;
  END IF;
  
  -- Check if already earned
  IF EXISTS (SELECT 1 FROM public.user_badges WHERE user_id = _user_id AND badge_id = _badge_id) THEN
    RETURN FALSE;
  END IF;
  
  -- Verify badge exists
  IF NOT EXISTS (SELECT 1 FROM public.badges WHERE id = _badge_id) THEN
    RETURN FALSE;
  END IF;
  
  INSERT INTO public.user_badges (user_id, badge_id) VALUES (_user_id, _badge_id);
  RETURN TRUE;
END;
$$;

-- 3. Fix user_usage: remove user INSERT and UPDATE policies
DROP POLICY IF EXISTS "Users can insert own usage" ON public.user_usage;
DROP POLICY IF EXISTS "Users can update own usage" ON public.user_usage;
DROP POLICY IF EXISTS "Users can create own usage" ON public.user_usage;
DROP POLICY IF EXISTS "Users can modify own usage" ON public.user_usage;

-- Ensure SELECT policy exists for users to read their own usage
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'user_usage' AND policyname = 'Users can view own usage'
  ) THEN
    EXECUTE 'CREATE POLICY "Users can view own usage" ON public.user_usage FOR SELECT USING (auth.uid() = user_id)';
  END IF;
END $$;
