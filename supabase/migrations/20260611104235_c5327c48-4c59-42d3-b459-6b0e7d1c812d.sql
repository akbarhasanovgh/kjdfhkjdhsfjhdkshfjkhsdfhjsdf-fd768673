
-- Consent timestamp on profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS tarmoq_consent_at TIMESTAMPTZ;

-- Status enum (reusable)
DO $$ BEGIN
  CREATE TYPE public.tarmoq_status AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============ tarmoq_profiles ============
CREATE TABLE public.tarmoq_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 60),
  telegram_username TEXT NOT NULL CHECK (telegram_username ~ '^[A-Za-z0-9_]{4,32}$'),
  grade TEXT,
  interests TEXT[] NOT NULL DEFAULT '{}',
  skills TEXT[] NOT NULL DEFAULT '{}',
  experience TEXT CHECK (experience IS NULL OR char_length(experience) <= 1000),
  goals TEXT CHECK (goals IS NULL OR char_length(goals) <= 1000),
  avatar_url TEXT,
  status public.tarmoq_status NOT NULL DEFAULT 'pending',
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.tarmoq_profiles TO authenticated;
GRANT ALL ON public.tarmoq_profiles TO service_role;

ALTER TABLE public.tarmoq_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authed can view approved tarmoq profiles"
  ON public.tarmoq_profiles FOR SELECT TO authenticated
  USING (status = 'approved' OR user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Users can submit own tarmoq profile"
  ON public.tarmoq_profiles FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pending');

CREATE POLICY "Admins can update tarmoq profiles"
  ON public.tarmoq_profiles FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete tarmoq profiles"
  ON public.tarmoq_profiles FOR DELETE TO authenticated
  USING (public.is_admin());

CREATE INDEX idx_tarmoq_profiles_status ON public.tarmoq_profiles(status) WHERE status = 'approved';

CREATE TRIGGER tarmoq_profiles_updated_at BEFORE UPDATE ON public.tarmoq_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============ tarmoq_projects ============
CREATE TABLE public.tarmoq_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submitter_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 120),
  description TEXT NOT NULL CHECK (char_length(description) BETWEEN 20 AND 2000),
  category TEXT,
  needed_roles TEXT[] NOT NULL DEFAULT '{}',
  contact_telegram TEXT NOT NULL CHECK (contact_telegram ~ '^[A-Za-z0-9_]{4,32}$'),
  cover_emoji TEXT DEFAULT '🚀',
  status public.tarmoq_status NOT NULL DEFAULT 'pending',
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.tarmoq_projects TO authenticated;
GRANT ALL ON public.tarmoq_projects TO service_role;

ALTER TABLE public.tarmoq_projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authed can view approved tarmoq projects"
  ON public.tarmoq_projects FOR SELECT TO authenticated
  USING (status = 'approved' OR submitter_user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Users can submit tarmoq projects"
  ON public.tarmoq_projects FOR INSERT TO authenticated
  WITH CHECK (submitter_user_id = auth.uid() AND status = 'pending');

CREATE POLICY "Admins can update tarmoq projects"
  ON public.tarmoq_projects FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete tarmoq projects"
  ON public.tarmoq_projects FOR DELETE TO authenticated
  USING (public.is_admin());

CREATE INDEX idx_tarmoq_projects_status ON public.tarmoq_projects(status, created_at DESC);

CREATE TRIGGER tarmoq_projects_updated_at BEFORE UPDATE ON public.tarmoq_projects
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
