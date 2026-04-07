
-- Fix 1: Remove INSERT and UPDATE policies on user_usage for regular users
DROP POLICY IF EXISTS "Users can insert own usage" ON public.user_usage;
DROP POLICY IF EXISTS "Users can update own usage" ON public.user_usage;

-- Ensure SELECT policy remains so users can read their own usage
-- (it should already exist, but let's make sure)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'user_usage' AND policyname = 'Users can view own usage'
  ) THEN
    EXECUTE 'CREATE POLICY "Users can view own usage" ON public.user_usage FOR SELECT USING (auth.uid() = user_id)';
  END IF;
END $$;

-- Fix 2: Fix board-documents storage SELECT policy to require ownership
DROP POLICY IF EXISTS "Anyone can read board documents" ON storage.objects;
CREATE POLICY "Users can read own board documents" ON storage.objects
FOR SELECT USING (
  bucket_id = 'board-documents' AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Make board-documents bucket private
UPDATE storage.buckets SET public = false WHERE id = 'board-documents';
