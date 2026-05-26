
-- Fix promocodes: restrict reads to admins only (RPC handles activation)
DROP POLICY IF EXISTS "Users can read active promocodes" ON public.promocodes;

-- Fix user_badges: remove direct insert policy; only award_badge() SECURITY DEFINER can grant
DROP POLICY IF EXISTS "Users can only receive their own badges" ON public.user_badges;

-- Fix portfolio-media storage UPDATE: add WITH CHECK to prevent moving files to another user's folder
DROP POLICY IF EXISTS "Users can update their own portfolio media" ON storage.objects;
CREATE POLICY "Users can update their own portfolio media"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'portfolio-media' AND (auth.uid())::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'portfolio-media' AND (auth.uid())::text = (storage.foldername(name))[1]);
