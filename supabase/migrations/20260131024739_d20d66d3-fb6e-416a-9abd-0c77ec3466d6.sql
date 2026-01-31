-- Drop the get_visible_mates function as Mates feature is being removed
DROP FUNCTION IF EXISTS public.get_visible_mates(uuid);

-- Remove telegram_username column from profiles table
ALTER TABLE public.profiles DROP COLUMN IF EXISTS telegram_username;

-- Remove is_visible_in_mates column from profiles table (no longer needed)
ALTER TABLE public.profiles DROP COLUMN IF EXISTS is_visible_in_mates;