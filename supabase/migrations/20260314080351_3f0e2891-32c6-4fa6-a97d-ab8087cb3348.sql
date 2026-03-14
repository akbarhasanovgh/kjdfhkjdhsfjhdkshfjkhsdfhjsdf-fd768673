
-- Enable extensions for scheduled jobs
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Add DELETE policy for service role on user_activity (needed for cleanup)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'user_activity' AND policyname = 'Service can delete old activity logs'
  ) THEN
    CREATE POLICY "Service can delete old activity logs"
    ON public.user_activity
    FOR DELETE
    TO service_role
    USING (true);
  END IF;
END $$;
