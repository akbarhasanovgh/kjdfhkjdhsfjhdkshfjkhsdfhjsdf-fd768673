-- Add unique index on email in profiles table to prevent duplicates
CREATE UNIQUE INDEX idx_profiles_email_unique ON public.profiles (email) WHERE email IS NOT NULL;

-- Also add unique index on user_id for faster lookups (if not exists)
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_user_id_unique ON public.profiles (user_id);