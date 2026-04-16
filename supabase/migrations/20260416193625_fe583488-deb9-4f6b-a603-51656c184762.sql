-- Unschedule the activity logs cleanup cron (table being dropped)
DO $$
BEGIN
  PERFORM cron.unschedule('cleanup-old-activity-logs');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- Drop the cleanup function for activity logs
DROP FUNCTION IF EXISTS public.cleanup_old_activity_logs(integer);

-- Drop the user_activity table fully (no longer tracked)
DROP TABLE IF EXISTS public.user_activity CASCADE;