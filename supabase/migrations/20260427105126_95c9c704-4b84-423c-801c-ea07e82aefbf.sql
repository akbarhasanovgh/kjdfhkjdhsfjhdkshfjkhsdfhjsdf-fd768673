
REVOKE EXECUTE ON FUNCTION public.get_my_monthly_feedback_count() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_monthly_feedback_count() TO authenticated;
