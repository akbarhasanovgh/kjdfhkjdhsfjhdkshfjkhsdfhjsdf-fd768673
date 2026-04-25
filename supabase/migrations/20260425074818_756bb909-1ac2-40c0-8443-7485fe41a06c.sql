ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS goal_university_ids uuid[] NOT NULL DEFAULT '{}'::uuid[];